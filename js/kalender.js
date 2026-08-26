/* ============================================================
   PflanzMich – Kalenderexport
   Erzeugt eine .ics-Datei nach RFC 5545. Die Datei lässt sich in
   Google Kalender, Outlook, Apple Kalender, Thunderbird und
   jede andere Kalender-App importieren.

   Jeder Termin bekommt eine feste UID. Importiert man die Datei
   ein zweites Mal, aktualisiert der Kalender die Termine, statt
   sie doppelt anzulegen.
   ============================================================ */

window.PM = window.PM || {};

(function (PM) {
  'use strict';

  /* ---------------- Formatierung ---------------- */

  function zwei(n) { return String(n).padStart(2, '0'); }

  function alsDatum(d) {
    return d.getFullYear() + zwei(d.getMonth() + 1) + zwei(d.getDate());
  }
  function alsZeitstempel(d) {
    return d.getUTCFullYear() + zwei(d.getUTCMonth() + 1) + zwei(d.getUTCDate()) + 'T' +
      zwei(d.getUTCHours()) + zwei(d.getUTCMinutes()) + zwei(d.getUTCSeconds()) + 'Z';
  }
  function maskieren(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  /* Zeilen auf 75 Oktetts umbrechen, Fortsetzung mit führendem Leerzeichen. */
  function falten(zeile) {
    var kodierer = window.TextEncoder ? new TextEncoder() : null;
    if (!kodierer) {
      // grobe Näherung ohne TextEncoder
      var teile = [];
      while (zeile.length > 74) { teile.push(zeile.slice(0, 74)); zeile = ' ' + zeile.slice(74); }
      teile.push(zeile);
      return teile.join('\r\n');
    }
    var raus = [], puffer = '', laenge = 0, grenze = 73;
    for (var i = 0; i < zeile.length; i++) {
      var z = zeile[i];
      // Ersatzzeichenpaare (z. B. Emoji) nicht auseinanderreißen
      if (/[\uD800-\uDBFF]/.test(z) && i + 1 < zeile.length) { z += zeile[++i]; }
      var n = kodierer.encode(z).length;
      if (laenge + n > grenze) { raus.push(puffer); puffer = ' '; laenge = 1; grenze = 74; }
      puffer += z; laenge += n;
    }
    raus.push(puffer);
    return raus.join('\r\n');
  }

  /* ---------------- Termine sammeln ---------------- */

  /* Welcher Phase entspricht welcher Terminwortlaut? */
  var VORLAGEN = {
    vorziehen: {
      titel: function (p) { return '🏠 ' + p.name + ' im Haus vorziehen'; },
      kategorie: 'Anzucht',
      einleitung: function (p, r) {
        return 'Zeit, ' + p.name + ' auf der Fensterbank oder im Frühbeet vorzuziehen.\n' +
          'Anzuchtfenster: ' + PM.labelZeitraum(r) + '.';
      }
    },
    direktsaat: {
      titel: function (p) { return '🌱 ' + p.name + ' ins Freiland säen'; },
      kategorie: 'Aussaat',
      einleitung: function (p, r) {
        return 'Direktsaat von ' + p.name + ' ins Beet.\n' +
          'Saatfenster: ' + PM.labelZeitraum(r) + '.';
      }
    },
    pflanzen: {
      titel: function (p) { return '🪴 ' + p.name + ' pflanzen'; },
      kategorie: 'Pflanzung',
      einleitung: function (p, r) {
        return (p.mehrjaehrig ? 'Pflanzzeit für ' : 'Jungpflanzen von ') + p.name +
          (p.mehrjaehrig ? '.' : ' ins Beet setzen.') + '\n' +
          'Pflanzfenster: ' + PM.labelZeitraum(r) + '.';
      }
    },
    ernte: {
      titel: function (p) { return '🧺 ' + p.name + ': Ernte beginnt'; },
      kategorie: 'Ernte',
      einleitung: function (p, r) {
        return 'Ab jetzt ist bei ' + p.name + ' mit der Ernte zu rechnen.\n' +
          'Erntezeit: ' + PM.labelZeitraum(r) + '.\n' + (p.ernteinfo || '');
      }
    }
  };

  function steckbriefZeilen(p) {
    var z = [];
    if (p.saattiefe) z.push('Saattiefe: ' + p.saattiefe);
    if (p.abstand) z.push('Abstand: ' + p.abstand);
    if (p.keimtemperatur && p.keimtemperatur !== '–') z.push('Keimtemperatur: ' + p.keimtemperatur);
    if (p.keimdauer) z.push('Keimdauer: ' + p.keimdauer);
    if (p.naehrstoffe) z.push('Nährstoffbedarf: ' + p.naehrstoffe);
    if (p.standort) z.push('Standort: ' + p.standort);
    return z;
  }

  /**
   * Sammelt alle Termine für eine Pflanzenliste.
   * @param {Array} pflanzen
   * @param {Object} opt { jahr, phasen: ['vorziehen',…], aufgaben: bool }
   */
  PM.termineSammeln = function (pflanzen, opt) {
    opt = opt || {};
    var jahr = opt.jahr || new Date().getFullYear();
    var phasen = opt.phasen || ['vorziehen', 'direktsaat', 'pflanzen', 'ernte'];
    var termine = [];

    pflanzen.forEach(function (p) {
      phasen.forEach(function (phaseId) {
        var vorlage = VORLAGEN[phaseId];
        if (!vorlage) return;
        var liste = (p.zeiten && p.zeiten[phaseId]) || [];

        liste.forEach(function (r, i) {
          // Abschnitte, die nur die Fortsetzung aus dem Vorjahr sind,
          // ergeben keinen sinnvollen Termin am 1. Januar.
          if (PM.istFortsetzung(p, phaseId, r)) return;

          var start = PM.datumVon(r.von, jahr);
          var text = [vorlage.einleitung(p, r)];

          if (phaseId !== 'ernte') {
            var s = steckbriefZeilen(p);
            if (s.length) text.push('\n' + s.join('\n'));
          }
          if (p.tipps && p.tipps.length) text.push('\nTipp: ' + p.tipps[0]);
          text.push('\n— PflanzMich');

          termine.push({
            uid: 'pflanzmich-' + p.id + '-' + phaseId + '-' + i + '-' + jahr,
            datum: start,
            titel: vorlage.titel(p),
            beschreibung: text.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
            kategorie: vorlage.kategorie,
            pflanzeId: p.id,
            pflanzeName: p.name,
            phase: phaseId
          });
        });
      });

      if (opt.aufgaben) {
        (p.aufgaben || []).forEach(function (a, i) {
          termine.push({
            uid: 'pflanzmich-' + p.id + '-aufgabe' + i + '-' + jahr,
            datum: PM.datumVon(a.von, jahr),
            titel: '🌿 ' + p.name + ': ' + a.titel,
            beschreibung: a.text + '\n\nZeitraum: ' + PM.labelZeitraum(a) + '\n— PflanzMich',
            kategorie: 'Pflege',
            pflanzeId: p.id,
            pflanzeName: p.name,
            phase: 'aufgabe'
          });
        });
      }
    });

    termine.sort(function (a, b) {
      return a.datum - b.datum || a.titel.localeCompare(b.titel, 'de');
    });
    return termine;
  };

  /* ---------------- ICS bauen ---------------- */

  /**
   * @param {Array} termine  aus PM.termineSammeln
   * @param {Object} opt     { name, erinnerungTage }
   */
  PM.icsBauen = function (termine, opt) {
    opt = opt || {};
    var jetzt = alsZeitstempel(new Date());
    var vorlauf = opt.erinnerungTage === undefined ? 2 : opt.erinnerungTage;

    var z = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//PflanzMich//Anbaukalender//DE',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:' + maskieren(opt.name || 'PflanzMich – Mein Gartenjahr'),
      'X-WR-TIMEZONE:Europe/Berlin',
      'X-WR-CALDESC:' + maskieren('Aussaat-, Pflanz- und Erntetermine aus PflanzMich')
    ];

    termine.forEach(function (t) {
      var ende = new Date(t.datum.getTime());
      ende.setDate(ende.getDate() + 1); // ganztägig: DTEND ist der Folgetag

      z.push('BEGIN:VEVENT');
      z.push('UID:' + t.uid + '@pflanzmich.local');
      z.push('DTSTAMP:' + jetzt);
      z.push('DTSTART;VALUE=DATE:' + alsDatum(t.datum));
      z.push('DTEND;VALUE=DATE:' + alsDatum(ende));
      z.push('SUMMARY:' + maskieren(t.titel));
      z.push('DESCRIPTION:' + maskieren(t.beschreibung));
      z.push('CATEGORIES:' + maskieren('PflanzMich,' + t.kategorie));
      z.push('TRANSP:TRANSPARENT');
      z.push('X-PFLANZMICH-ID:' + t.pflanzeId);

      if (vorlauf !== null && vorlauf >= 0) {
        z.push('BEGIN:VALARM');
        z.push('ACTION:DISPLAY');
        z.push('TRIGGER:' + (vorlauf === 0 ? '-PT9H' : '-P' + vorlauf + 'D'));
        z.push('DESCRIPTION:' + maskieren(t.titel));
        z.push('END:VALARM');
      }
      z.push('END:VEVENT');
    });

    z.push('END:VCALENDAR');
    return z.map(falten).join('\r\n') + '\r\n';
  };

  /**
   * Baut die Datei und startet den Download.
   */
  PM.kalenderHerunterladen = function (pflanzen, opt) {
    opt = opt || {};
    var termine = PM.termineSammeln(pflanzen, opt);
    if (!termine.length) {
      PM.toast('Für diese Auswahl gibt es keine Termine.');
      return 0;
    }
    var jahr = opt.jahr || new Date().getFullYear();
    var ics = PM.icsBauen(termine, {
      name: opt.name || ('PflanzMich – Gartenjahr ' + jahr),
      erinnerungTage: opt.erinnerungTage
    });
    PM.dateiSpeichern(opt.dateiname || ('pflanzmich-gartenjahr-' + jahr + '.ics'), ics, 'text/calendar');
    return termine.length;
  };

  /**
   * Einzelne Pflanze in den Kalender – von der Steckbriefseite aus.
   */
  PM.pflanzeInKalender = function (pflanze, opt) {
    opt = opt || {};
    var jahr = opt.jahr || new Date().getFullYear();
    return PM.kalenderHerunterladen([pflanze], {
      jahr: jahr,
      phasen: opt.phasen,
      aufgaben: opt.aufgaben !== false,
      name: 'PflanzMich – ' + pflanze.name + ' ' + jahr,
      dateiname: 'pflanzmich-' + pflanze.id + '-' + jahr + '.ics'
    });
  };

  /* Vorschlag für das Kalenderjahr: solange noch etwas vom Jahr übrig
     ist, das laufende – ab November das kommende. */
  PM.vorschlagJahr = function () {
    var d = new Date();
    return d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear();
  };

})(window.PM);
