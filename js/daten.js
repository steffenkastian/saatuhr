/* ============================================================
   PflanzMich – Datenzugriff
   Quelle ist immer data/pflanzen.json. Wird die Seite direkt
   von der Festplatte geöffnet (file://), blockiert der Browser
   fetch() auf lokale Dateien – dann greift data/pflanzen-fallback.js,
   das aus derselben JSON erzeugt wird (tools/fallback-bauen.js).
   ============================================================ */

window.PM = window.PM || {};

(function (PM) {
  'use strict';

  var speicher = null;
  var laufend = null;

  function aufbereiten(roh) {
    var daten = {
      version: roh.version,
      stand: roh.stand,
      region: roh.region,
      monatsaufgaben: roh.monatsaufgaben || {},
      pflanzen: roh.pflanzen || []
    };

    daten.pflanzen.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });

    daten.nachId = {};
    daten.pflanzen.forEach(function (p) { daten.nachId[p.id] = p; });

    daten.kategorien = [];
    daten.pflanzen.forEach(function (p) {
      if (daten.kategorien.indexOf(p.kategorie) === -1) daten.kategorien.push(p.kategorie);
    });
    daten.kategorien.sort(function (a, b) { return a.localeCompare(b, 'de'); });

    return daten;
  }

  /* Lädt die Pflanzendaten. Gibt ein Promise auf das aufbereitete Objekt zurück. */
  PM.datenLaden = function () {
    if (speicher) return Promise.resolve(speicher);
    if (laufend) return laufend;

    laufend = fetch('data/pflanzen.json', { cache: 'no-cache' })
      .then(function (a) {
        if (!a.ok) throw new Error('HTTP ' + a.status);
        return a.json();
      })
      .catch(function () {
        // Rückfallebene für den Aufruf per Doppelklick (file://):
        // Ein <script>-Tag unterliegt nicht der CORS-Sperre von fetch().
        if (window.PFLANZEN_DATEN) return window.PFLANZEN_DATEN;
        return new Promise(function (fertig, daneben) {
          var s = document.createElement('script');
          s.src = 'data/pflanzen-fallback.js';
          s.onload = function () {
            if (window.PFLANZEN_DATEN) fertig(window.PFLANZEN_DATEN);
            else daneben(new Error('Die Rückfalldatei enthält keine Daten.'));
          };
          s.onerror = function () { daneben(new Error('Die Pflanzendaten konnten nicht geladen werden.')); };
          document.head.appendChild(s);
        });
      })
      .then(function (roh) {
        speicher = aufbereiten(roh);
        return speicher;
      });

    return laufend;
  };

  /* Bequemer Einstieg für die Seitenskripte: lädt die Daten, baut
     Kopf- und Fußzeile und ruft dann die Seitenfunktion auf. */
  PM.seiteStarten = function (seitenId, fn) {
    function los() {
      PM.kopfAufbauen(seitenId);
      PM.fussAufbauen();
      PM.datenLaden().then(function (daten) {
        try { fn(daten); }
        catch (e) {
          console.error(e);
          fehlerZeigen('Beim Aufbau der Seite ist etwas schiefgelaufen: ' + e.message);
        }
      }).catch(function (e) {
        console.error(e);
        fehlerZeigen(
          'Die Pflanzendaten konnten nicht geladen werden. ' +
          'Öffne die Seite über einen lokalen Server (siehe start-server.bat) ' +
          'oder erzeuge die Rückfalldatei mit "node tools/fallback-bauen.js".'
        );
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los);
    else los();
  };

  function fehlerZeigen(text) {
    var ziel = document.querySelector('[data-inhalt]') || document.body;
    var box = PM.el('div', { class: 'wrap' }, [
      PM.el('div', { class: 'leer' }, [
        PM.el('span', { class: 'leer-emoji', text: '🥀' }),
        PM.el('h3', { text: 'Da fehlt etwas' }),
        PM.el('p', { text: text })
      ])
    ]);
    ziel.innerHTML = '';
    ziel.appendChild(box);
  }

  /* ---------------- Auswertungen ---------------- */

  /* Alles, was in einem Monat für eine Pflanzenliste ansteht.
     Ergebnis: { phasen: {vorziehen:[…], …}, aufgaben:[…] } */
  PM.monatsplan = function (pflanzen, monat) {
    var plan = { monat: monat, phasen: {}, aufgaben: [], laufend: {} };

    PM.PHASEN.forEach(function (ph) {
      plan.phasen[ph.id] = [];
      plan.laufend[ph.id] = [];
    });

    pflanzen.forEach(function (p) {
      PM.PHASEN.forEach(function (ph) {
        var liste = (p.zeiten && p.zeiten[ph.id]) || [];
        var beginnt = liste.filter(function (r) {
          return PM.beginntImMonat(r, monat) && !PM.istFortsetzung(p, ph.id, r);
        });
        var laeuft = liste.filter(function (r) { return PM.imMonat(r, monat); });

        if (beginnt.length) {
          plan.phasen[ph.id].push({ pflanze: p, zeitraum: beginnt[0], startet: true });
        } else if (laeuft.length) {
          plan.laufend[ph.id].push({ pflanze: p, zeitraum: laeuft[0], startet: false });
        }
      });

      (p.aufgaben || []).forEach(function (a) {
        if (PM.imMonat(a, monat)) plan.aufgaben.push({ pflanze: p, aufgabe: a });
      });
    });

    // Innerhalb einer Phase nach Startzeitpunkt sortieren, dann alphabetisch
    Object.keys(plan.phasen).forEach(function (k) {
      plan.phasen[k].sort(function (a, b) {
        var d = PM.posVon(a.zeitraum.von) - PM.posVon(b.zeitraum.von);
        return d !== 0 ? d : a.pflanze.name.localeCompare(b.pflanze.name, 'de');
      });
      plan.laufend[k].sort(function (a, b) { return a.pflanze.name.localeCompare(b.pflanze.name, 'de'); });
    });
    plan.aufgaben.sort(function (a, b) {
      var d = PM.posVon(a.aufgabe.von) - PM.posVon(b.aufgabe.von);
      return d !== 0 ? d : a.pflanze.name.localeCompare(b.pflanze.name, 'de');
    });

    return plan;
  };

  /* Wie viele Einträge hat ein Monat? Für die Punkte in der Monatsnavigation. */
  PM.monatsGewicht = function (pflanzen, monat) {
    var plan = PM.monatsplan(pflanzen, monat);
    var n = plan.aufgaben.length;
    PM.PHASEN.forEach(function (ph) { n += plan.phasen[ph.id].length; });
    return n;
  };

})(window.PM);
