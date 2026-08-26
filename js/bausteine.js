/* ============================================================
   SaatUhr – wiederverwendete Bausteine
   Die Karteikarte einer Pflanze sieht auf jeder Seite gleich aus,
   deshalb wird sie genau an dieser Stelle gebaut.
   ============================================================ */

window.SU = window.SU || {};

(function (SU) {
  'use strict';

  var SCHWIERIGKEIT = { 1: 'Einfach', 2: 'Etwas Übung', 3: 'Anspruchsvoll' };
  SU.schwierigkeitText = function (n) { return SCHWIERIGKEIT[n] || '–'; };

  var WASSER = { 1: 'Wenig', 2: 'Mittel', 3: 'Viel' };
  SU.wasserText = function (n) { return WASSER[n] || '–'; };

  /* Drei Punkte, gefüllt je nach Stufe. */
  SU.punkte = function (stufe, max) {
    max = max || 3;
    var kinder = [];
    for (var i = 1; i <= max; i++) {
      kinder.push(SU.el('span', { class: 'punkt' + (i <= stufe ? ' an' : '') }));
    }
    return SU.el('span', { class: 'punkte', 'aria-hidden': 'true' }, kinder);
  };

  /* Merken-Knopf – Verhalten steckt in SU.merkenBehandeln. */
  SU.merkKnopf = function (pflanze) {
    var drin = SU.istAusgewaehlt(pflanze.id);
    var k = SU.el('button', {
      class: 'merk-knopf', type: 'button',
      'aria-pressed': String(drin),
      'aria-label': (drin ? 'Aus meinem Garten entfernen: ' : 'Zu meinem Garten hinzufügen: ') + pflanze.name,
      title: drin ? 'Aus meinem Garten entfernen' : 'Zu meinem Garten hinzufügen',
      text: drin ? '✓' : '+'
    });
    k.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      SU.merkenBehandeln(pflanze.id, k);
    });
    return k;
  };

  /**
   * Karteikarte einer Pflanze für Rasteransichten.
   * Aufbau: Emoji, Name, botanischer Name, Kurzbeschreibung,
   * kompakte Zeitleiste, Kategorie und Merken-Knopf.
   */
  SU.pflanzenKarte = function (p, opt) {
    opt = opt || {};

    var karte = SU.el('article', { class: 'p-karte' }, [
      SU.el('a', { class: 'p-karte-link', href: 'pflanze.html?id=' + encodeURIComponent(p.id) }, [
        SU.el('span', { text: p.name + ' – Steckbrief öffnen' })
      ]),
      SU.el('div', { class: 'p-karte-kopf' }, [
        SU.el('div', { class: 'p-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
        SU.el('div', { class: 'p-karte-titel' }, [
          SU.el('h3', { text: p.name }),
          SU.el('span', { class: 'botanisch', text: p.botanisch })
        ])
      ]),
      SU.el('p', { class: 'p-karte-text', text: p.kurz }),
      SU.el('div', { class: 'p-karte-leiste' }, [SU.zeitleiste(p, { groesse: 'kompakt' })]),
      SU.el('div', { class: 'p-karte-fuss' }, [
        SU.el('span', { class: 'chip', text: p.kategorie }),
        p.mehrjaehrig ? SU.el('span', { class: 'chip chip-gruen', text: 'mehrjährig' }) : null,
        opt.zusatzChip || null,
        SU.merkKnopf(p)
      ])
    ]);

    return karte;
  };

  /* Zeile für Listen ("Mein Garten"). */
  SU.pflanzenZeile = function (p, aufEntfernen) {
    var zeile = SU.el('div', { class: 'auswahl-zeile' }, [
      SU.el('div', { class: 'p-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
      SU.el('div', { class: 'auswahl-info' }, [
        SU.el('a', { href: 'pflanze.html?id=' + encodeURIComponent(p.id), text: p.name }),
        SU.el('div', { text: p.kategorie + ' · ' + p.naehrstoffe })
      ]),
      SU.el('div', { class: 'auswahl-leiste' }, [SU.zeitleiste(p, { groesse: 'kompakt' })]),
      SU.el('button', {
        class: 'auswahl-weg', type: 'button', title: 'Aus meinem Garten entfernen',
        'aria-label': p.name + ' aus meinem Garten entfernen', text: '✕',
        onclick: function () { aufEntfernen(p); }
      })
    ]);
    return zeile;
  };

  /**
   * Grafischer Jahreskalender für genau eine Phase.
   * Zwölf Monatsfelder, darin die Pflanzen, die in diesem Monat
   * an der Reihe sind. Der Monat, in dem das Zeitfenster beginnt,
   * ist kräftig markiert – die Folgemonate blasser, denn dort ist
   * die Aussaat noch möglich, aber nicht mehr der beste Zeitpunkt.
   *
   * @param {Array}  pflanzen  die eigene Auswahl
   * @param {String} phaseId   'vorziehen' | 'direktsaat' | 'pflanzen' | 'ernte' | 'aufgaben'
   */
  SU.phasenKalender = function (pflanzen, phaseId) {
    var istAufgaben = phaseId === 'aufgaben';
    var farbe = istAufgaben ? 'var(--erde)' : SU.phase(phaseId).farbe;
    var heute = SU.heutigerMonat();

    var raster = SU.el('div', { class: 'pkal' });

    for (var m = 1; m <= 12; m++) {
      var eintraege = eintraegeFuerMonat(pflanzen, phaseId, m);

      var feld = SU.el('div', {
        class: 'pkal-monat' + (eintraege.length ? '' : ' leer') + (m === heute ? ' jetzt' : '')
      }, [
        SU.el('div', { class: 'pkal-monat-name', text: SU.MONATE_KURZ[m - 1] })
      ]);

      eintraege.forEach(function (e) {
        feld.appendChild(SU.el('a', {
          class: 'pkal-eintrag ' + (e.startet ? 'start' : 'laeuft'),
          href: 'pflanze.html?id=' + encodeURIComponent(e.pflanze.id),
          title: e.pflanze.name + ' – ' + e.text
        }, [
          SU.el('em', { 'aria-hidden': 'true', text: e.pflanze.emoji || '🌿' }),
          SU.el('b', { text: e.kurzName || e.pflanze.name })
        ]));
      });

      raster.appendChild(feld);
    }

    return raster;
  };

  /* Was steht in diesem Monat für diese Phase an? */
  function eintraegeFuerMonat(pflanzen, phaseId, m) {
    var raus = [];

    pflanzen.forEach(function (p) {
      if (phaseId === 'aufgaben') {
        (p.aufgaben || []).forEach(function (a) {
          if (!SU.imMonat(a, m)) return;
          raus.push({
            pflanze: p,
            startet: SU.beginntImMonat(a, m),
            kurzName: a.titel,
            text: a.titel + ' (' + SU.labelZeitraum(a) + ')'
          });
        });
        return;
      }

      ((p.zeiten && p.zeiten[phaseId]) || []).forEach(function (r) {
        if (!SU.imMonat(r, m)) return;
        raus.push({
          pflanze: p,
          startet: SU.beginntImMonat(r, m) && !SU.istFortsetzung(p, phaseId, r),
          text: SU.labelZeitraum(r)
        });
      });
    });

    // Was jetzt beginnt, steht oben
    raus.sort(function (a, b) {
      if (a.startet !== b.startet) return a.startet ? -1 : 1;
      return (a.kurzName || a.pflanze.name).localeCompare(b.kurzName || b.pflanze.name, 'de');
    });
    return raus;
  }

  SU.phasenKalenderLegende = function (farbe) {
    return SU.el('div', { class: 'pkal-legende' }, [
      SU.el('span', { class: 'legende-eintrag' }, [
        SU.el('span', { class: 'legende-punkt', style: 'background:' + farbe }),
        'Hier beginnt das Zeitfenster'
      ]),
      SU.el('span', { class: 'legende-eintrag' }, [
        SU.el('span', { class: 'legende-punkt', style: 'background:transparent;border:1.5px solid var(--border-strong)' }),
        'Zeitfenster läuft noch'
      ]),
      SU.el('span', { class: 'legende-eintrag' }, [
        SU.el('span', { class: 'legende-punkt', style: 'background:transparent;border:1.5px solid var(--erde)' }),
        'aktueller Monat'
      ])
    ]);
  };

  /* Hinweiskasten, wenn nichts da ist. */
  SU.leerKasten = function (emoji, titel, text, knoepfe) {
    return SU.el('div', { class: 'leer' }, [
      SU.el('span', { class: 'leer-emoji', 'aria-hidden': 'true', text: emoji }),
      SU.el('h3', { text: titel }),
      SU.el('p', { text: text }),
      knoepfe ? SU.el('div', { class: 'knopf-reihe', style: 'justify-content:center' }, knoepfe) : null
    ]);
  };

})(window.SU);
