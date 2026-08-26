/* ============================================================
   PflanzMich – wiederverwendete Bausteine
   Die Karteikarte einer Pflanze sieht auf jeder Seite gleich aus,
   deshalb wird sie genau an dieser Stelle gebaut.
   ============================================================ */

window.PM = window.PM || {};

(function (PM) {
  'use strict';

  var SCHWIERIGKEIT = { 1: 'Einfach', 2: 'Etwas Übung', 3: 'Anspruchsvoll' };
  PM.schwierigkeitText = function (n) { return SCHWIERIGKEIT[n] || '–'; };

  var WASSER = { 1: 'Wenig', 2: 'Mittel', 3: 'Viel' };
  PM.wasserText = function (n) { return WASSER[n] || '–'; };

  /* Drei Punkte, gefüllt je nach Stufe. */
  PM.punkte = function (stufe, max) {
    max = max || 3;
    var kinder = [];
    for (var i = 1; i <= max; i++) {
      kinder.push(PM.el('span', { class: 'punkt' + (i <= stufe ? ' an' : '') }));
    }
    return PM.el('span', { class: 'punkte', 'aria-hidden': 'true' }, kinder);
  };

  /* Merken-Knopf – Verhalten steckt in PM.merkenBehandeln. */
  PM.merkKnopf = function (pflanze) {
    var drin = PM.istAusgewaehlt(pflanze.id);
    var k = PM.el('button', {
      class: 'merk-knopf', type: 'button',
      'aria-pressed': String(drin),
      'aria-label': (drin ? 'Aus meinem Garten entfernen: ' : 'Zu meinem Garten hinzufügen: ') + pflanze.name,
      title: drin ? 'Aus meinem Garten entfernen' : 'Zu meinem Garten hinzufügen',
      text: drin ? '✓' : '+'
    });
    k.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      PM.merkenBehandeln(pflanze.id, k);
    });
    return k;
  };

  /**
   * Karteikarte einer Pflanze für Rasteransichten.
   * Aufbau: Emoji, Name, botanischer Name, Kurzbeschreibung,
   * kompakte Zeitleiste, Kategorie und Merken-Knopf.
   */
  PM.pflanzenKarte = function (p, opt) {
    opt = opt || {};

    var karte = PM.el('article', { class: 'p-karte' }, [
      PM.el('a', { class: 'p-karte-link', href: 'pflanze.html?id=' + encodeURIComponent(p.id) }, [
        PM.el('span', { text: p.name + ' – Steckbrief öffnen' })
      ]),
      PM.el('div', { class: 'p-karte-kopf' }, [
        PM.el('div', { class: 'p-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
        PM.el('div', { class: 'p-karte-titel' }, [
          PM.el('h3', { text: p.name }),
          PM.el('span', { class: 'botanisch', text: p.botanisch })
        ])
      ]),
      PM.el('p', { class: 'p-karte-text', text: p.kurz }),
      PM.el('div', { class: 'p-karte-leiste' }, [PM.zeitleiste(p, { groesse: 'kompakt' })]),
      PM.el('div', { class: 'p-karte-fuss' }, [
        PM.el('span', { class: 'chip', text: p.kategorie }),
        p.mehrjaehrig ? PM.el('span', { class: 'chip chip-gruen', text: 'mehrjährig' }) : null,
        opt.zusatzChip || null,
        PM.merkKnopf(p)
      ])
    ]);

    return karte;
  };

  /* Zeile für Listen ("Mein Garten"). */
  PM.pflanzenZeile = function (p, aufEntfernen) {
    var zeile = PM.el('div', { class: 'auswahl-zeile' }, [
      PM.el('div', { class: 'p-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
      PM.el('div', { class: 'auswahl-info' }, [
        PM.el('a', { href: 'pflanze.html?id=' + encodeURIComponent(p.id), text: p.name }),
        PM.el('div', { text: p.kategorie + ' · ' + p.naehrstoffe })
      ]),
      PM.el('div', { class: 'auswahl-leiste' }, [PM.zeitleiste(p, { groesse: 'kompakt' })]),
      PM.el('button', {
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
  PM.phasenKalender = function (pflanzen, phaseId) {
    var istAufgaben = phaseId === 'aufgaben';
    var farbe = istAufgaben ? 'var(--erde)' : PM.phase(phaseId).farbe;
    var heute = PM.heutigerMonat();

    var raster = PM.el('div', { class: 'pkal' });

    for (var m = 1; m <= 12; m++) {
      var eintraege = eintraegeFuerMonat(pflanzen, phaseId, m);

      var feld = PM.el('div', {
        class: 'pkal-monat' + (eintraege.length ? '' : ' leer') + (m === heute ? ' jetzt' : '')
      }, [
        PM.el('div', { class: 'pkal-monat-name', text: PM.MONATE_KURZ[m - 1] })
      ]);

      eintraege.forEach(function (e) {
        feld.appendChild(PM.el('a', {
          class: 'pkal-eintrag ' + (e.startet ? 'start' : 'laeuft'),
          href: 'pflanze.html?id=' + encodeURIComponent(e.pflanze.id),
          title: e.pflanze.name + ' – ' + e.text
        }, [
          PM.el('em', { 'aria-hidden': 'true', text: e.pflanze.emoji || '🌿' }),
          PM.el('b', { text: e.kurzName || e.pflanze.name })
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
          if (!PM.imMonat(a, m)) return;
          raus.push({
            pflanze: p,
            startet: PM.beginntImMonat(a, m),
            kurzName: a.titel,
            text: a.titel + ' (' + PM.labelZeitraum(a) + ')'
          });
        });
        return;
      }

      ((p.zeiten && p.zeiten[phaseId]) || []).forEach(function (r) {
        if (!PM.imMonat(r, m)) return;
        raus.push({
          pflanze: p,
          startet: PM.beginntImMonat(r, m) && !PM.istFortsetzung(p, phaseId, r),
          text: PM.labelZeitraum(r)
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

  PM.phasenKalenderLegende = function (farbe) {
    return PM.el('div', { class: 'pkal-legende' }, [
      PM.el('span', { class: 'legende-eintrag' }, [
        PM.el('span', { class: 'legende-punkt', style: 'background:' + farbe }),
        'Hier beginnt das Zeitfenster'
      ]),
      PM.el('span', { class: 'legende-eintrag' }, [
        PM.el('span', { class: 'legende-punkt', style: 'background:transparent;border:1.5px solid var(--border-strong)' }),
        'Zeitfenster läuft noch'
      ]),
      PM.el('span', { class: 'legende-eintrag' }, [
        PM.el('span', { class: 'legende-punkt', style: 'background:transparent;border:1.5px solid var(--erde)' }),
        'aktueller Monat'
      ])
    ]);
  };

  /* Hinweiskasten, wenn nichts da ist. */
  PM.leerKasten = function (emoji, titel, text, knoepfe) {
    return PM.el('div', { class: 'leer' }, [
      PM.el('span', { class: 'leer-emoji', 'aria-hidden': 'true', text: emoji }),
      PM.el('h3', { text: titel }),
      PM.el('p', { text: text }),
      knoepfe ? PM.el('div', { class: 'knopf-reihe', style: 'justify-content:center' }, knoepfe) : null
    ]);
  };

})(window.PM);
