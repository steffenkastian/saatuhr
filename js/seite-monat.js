/* ============================================================
   PflanzMich – Monatsübersicht
   Zeigt standardmäßig nur die Pflanzen, die der angemeldete
   Nutzer für seinen Garten ausgewählt hat. Über den Umschalter
   lässt sich auf das gesamte Verzeichnis wechseln.
   ============================================================ */

window.PM = window.PM || {};

PM.seiteMonat = function (daten) {
  'use strict';

  var inhalt = document.querySelector('[data-inhalt]');
  var wrap = PM.el('div', { class: 'wrap' });
  inhalt.appendChild(wrap);

  var meineIds = PM.auswahlIds();
  var habeAuswahl = PM.istAngemeldet() && meineIds.length > 0;

  var zustand = {
    monat: Number(PM.param('m')) || PM.heutigerMonat(),
    umfang: (PM.param('umfang') === 'alle' || !habeAuswahl) ? 'alle' : 'meine'
  };
  if (zustand.monat < 1 || zustand.monat > 12) zustand.monat = PM.heutigerMonat();

  function meinePflanzen() {
    var ids = PM.auswahlIds();
    return ids.map(function (id) { return daten.nachId[id]; })
      .filter(Boolean)
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
  }

  function aktuelleListe() {
    return zustand.umfang === 'meine' ? meinePflanzen() : daten.pflanzen;
  }

  /* ---------------- Kopfbereich ---------------- */

  var kopfBereich = PM.el('div', { style: 'padding:30px 0 6px' });
  wrap.appendChild(kopfBereich);

  var monatNavi = PM.el('div', { class: 'monat-navi', role: 'tablist', 'aria-label': 'Monat wählen' });
  var titelZeile = PM.el('div', { class: 'monat-titel-zeile' });
  var umfangZeile = PM.el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 4px' });

  kopfBereich.appendChild(titelZeile);
  kopfBereich.appendChild(monatNavi);
  kopfBereich.appendChild(umfangZeile);

  var koerper = PM.el('div', { style: 'margin-top:26px' });
  wrap.appendChild(koerper);

  /* ---------------- Monatsnavigation ---------------- */

  function naviZeichnen() {
    monatNavi.innerHTML = '';
    var liste = aktuelleListe();
    PM.MONATE.forEach(function (name, i) {
      var m = i + 1;
      var gewicht = PM.monatsGewicht(liste, m);
      var b = PM.el('button', {
        class: 'monat-pille' + (m === PM.heutigerMonat() ? ' ist-heute' : ''),
        type: 'button', role: 'tab',
        'aria-current': String(m === zustand.monat),
        'aria-selected': String(m === zustand.monat),
        title: gewicht + (gewicht === 1 ? ' Eintrag' : ' Einträge') + ' im ' + name,
        text: PM.MONATE_KURZ[i]
      });
      b.addEventListener('click', function () {
        zustand.monat = m;
        adresseSetzen();
        allesZeichnen();
        koerper.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      monatNavi.appendChild(b);
    });
  }

  function adresseSetzen() {
    var u = new URL(location.href);
    u.searchParams.set('m', String(zustand.monat));
    u.searchParams.set('umfang', zustand.umfang);
    history.replaceState(null, '', u);
  }

  /* ---------------- Umschalter meine / alle ---------------- */

  function umfangZeichnen() {
    umfangZeile.innerHTML = '';

    if (!PM.istAngemeldet()) {
      umfangZeile.appendChild(PM.el('div', { class: 'meldung meldung-info', style: 'margin:0' }, [
        'Dieser Plan zeigt gerade alle ' + daten.pflanzen.length + ' Pflanzen. ',
        PM.el('a', { href: 'anmelden.html?weiter=' + encodeURIComponent('monat.html?m=' + zustand.monat), text: 'Melde dich an' }),
        ', wähle deine Wunschpflanzen aus – dann siehst du hier nur noch, was dein Garten wirklich braucht.'
      ]));
      return;
    }

    var anzahlMeine = PM.auswahlIds().length;

    var schalter = PM.el('div', { class: 'pillen' }, [
      pille('🌱 Meine Auswahl (' + anzahlMeine + ')', 'meine', anzahlMeine === 0),
      pille('📖 Alle Pflanzen (' + daten.pflanzen.length + ')', 'alle', false)
    ]);
    umfangZeile.appendChild(schalter);

    if (anzahlMeine === 0) {
      umfangZeile.appendChild(PM.el('span', {
        style: 'font-size:.87rem;color:var(--text-muted)',
        text: 'Noch keine Pflanzen gewählt – deshalb siehst du alle.'
      }));
    }

    function pille(text, wert, deaktiviert) {
      var b = PM.el('button', {
        class: 'pille', type: 'button',
        'aria-pressed': String(zustand.umfang === wert),
        disabled: deaktiviert ? 'disabled' : null,
        text: text
      });
      b.addEventListener('click', function () {
        zustand.umfang = wert;
        adresseSetzen();
        allesZeichnen();
      });
      return b;
    }
  }

  /* ---------------- Titel ---------------- */

  function titelZeichnen() {
    titelZeile.innerHTML = '';
    var name = PM.MONATE[zustand.monat - 1];
    var istJetzt = zustand.monat === PM.heutigerMonat();
    titelZeile.appendChild(PM.el('h1', { text: name }));
    titelZeile.appendChild(PM.el('span', {
      class: 'monat-untertitel',
      text: istJetzt ? 'dein Gartenmonat – heute ist der ' + new Date().toLocaleDateString('de-DE') : 'Vorschau'
    }));
  }

  /* ---------------- Hauptteil ---------------- */

  function allesZeichnen() {
    titelZeichnen();
    naviZeichnen();
    umfangZeichnen();

    var liste = aktuelleListe();
    var plan = PM.monatsplan(liste, zustand.monat);
    var monatName = PM.MONATE[zustand.monat - 1];

    koerper.innerHTML = '';

    /* Leerer eigener Garten */
    if (zustand.umfang === 'meine' && !liste.length) {
      koerper.appendChild(PM.leerKasten('🌱', 'Dein Garten ist noch leer',
        'Wähle in der Pflanzenübersicht aus, was du anbauen möchtest. Dieser Monatsplan zeigt dir danach nur noch deine Pflanzen.',
        [PM.el('a', { class: 'knopf knopf-primaer', href: 'index.html', text: 'Pflanzen auswählen' })]));
      return;
    }

    /* --- Zusammenfassung --- */
    var summeStart = 0;
    PM.PHASEN.forEach(function (ph) { summeStart += plan.phasen[ph.id].length; });

    var quelle = zustand.umfang === 'meine'
      ? 'aus deinen ' + liste.length + ' Pflanzen'
      : 'aus allen ' + liste.length + ' Pflanzen';

    if (summeStart === 0 && plan.aufgaben.length === 0) {
      koerper.appendChild(PM.el('div', { class: 'karte', style: 'margin-bottom:26px' }, [
        PM.el('div', { class: 'karte-innen' }, [
          PM.el('p', {
            style: 'margin:0;color:var(--text-muted)',
            text: 'Im ' + monatName + ' beginnt ' + quelle + ' nichts Neues. Ein guter Monat, um zu planen, Werkzeug zu pflegen und die allgemeinen Aufgaben unten abzuarbeiten.'
          })
        ])
      ]));
    } else {
      koerper.appendChild(PM.el('div', { class: 'karte', style: 'margin-bottom:26px' }, [
        PM.el('div', { class: 'karte-innen' }, [
          PM.el('p', {
            style: 'margin:0 0 4px;color:var(--text-muted);font-size:.9rem',
            text: 'Im ' + monatName + ' ' + quelle + ':'
          }),
          PM.el('div', { class: 'hero-zahlen', style: 'margin-top:10px' }, [
            zahl(plan.phasen.vorziehen.length, 'vorziehen', 'var(--ph-vorziehen)'),
            zahl(plan.phasen.direktsaat.length, 'aussäen', 'var(--ph-direktsaat)'),
            zahl(plan.phasen.pflanzen.length, 'pflanzen', 'var(--ph-pflanzen)'),
            zahl(plan.phasen.ernte.length, 'Erntebeginn', 'var(--ph-ernte)'),
            zahl(plan.aufgaben.length, 'Pflegeaufgaben', 'var(--erde)')
          ])
        ])
      ]));
    }

    /* --- Phasen-Gruppen --- */
    PM.PHASEN.forEach(function (ph) {
      var eintraege = plan.phasen[ph.id];
      if (!eintraege.length) return;

      var titel = {
        vorziehen: 'Jetzt im Haus vorziehen',
        direktsaat: 'Jetzt ins Freiland säen',
        pflanzen: 'Jetzt pflanzen und setzen',
        ernte: 'Die Ernte beginnt'
      }[ph.id];

      koerper.appendChild(PM.el('section', { class: 'aufgaben-gruppe' }, [
        PM.el('div', { class: 'gruppe-kopf' }, [
          PM.el('span', { class: 'gruppe-marke', style: 'background:' + ph.farbe }),
          PM.el('h2', { text: ph.icon + ' ' + titel }),
          PM.el('span', { class: 'zahl', text: eintraege.length + (eintraege.length === 1 ? ' Pflanze' : ' Pflanzen') })
        ]),
        PM.el('div', { class: 'tat-liste' }, eintraege.map(function (e) {
          return PM.el('a', { class: 'tat', href: 'pflanze.html?id=' + encodeURIComponent(e.pflanze.id) }, [
            PM.el('span', { class: 'tat-emoji', 'aria-hidden': 'true', text: e.pflanze.emoji || '🌿' }),
            PM.el('span', {}, [
              PM.el('div', { class: 'tat-name', text: e.pflanze.name }),
              PM.el('div', { class: 'tat-detail', text: PM.labelZeitraum(e.zeitraum) }),
              detailHinweis(e.pflanze, ph.id)
            ])
          ]);
        }))
      ]));
    });

    /* --- Läuft weiter --- */
    var laufend = [];
    PM.PHASEN.forEach(function (ph) {
      plan.laufend[ph.id].forEach(function (e) { laufend.push({ phase: ph, eintrag: e }); });
    });
    if (laufend.length) {
      koerper.appendChild(PM.el('section', { class: 'aufgaben-gruppe' }, [
        PM.el('div', { class: 'gruppe-kopf' }, [
          PM.el('span', { class: 'gruppe-marke', style: 'background:var(--border-strong)' }),
          PM.el('h2', { text: '⏳ Läuft weiter' }),
          PM.el('span', { class: 'zahl', text: 'hat schon früher begonnen' })
        ]),
        PM.el('div', { class: 'chip-reihe' }, laufend.map(function (l) {
          return PM.el('a', {
            class: 'chip chip-' + l.phase.id, style: 'text-decoration:none',
            href: 'pflanze.html?id=' + encodeURIComponent(l.eintrag.pflanze.id),
            title: l.phase.name + ': ' + PM.labelZeitraum(l.eintrag.zeitraum),
            text: l.phase.icon + ' ' + l.eintrag.pflanze.name
          });
        }))
      ]));
    }

    /* --- Pflegeaufgaben --- */
    if (plan.aufgaben.length) {
      koerper.appendChild(PM.el('section', { class: 'aufgaben-gruppe' }, [
        PM.el('div', { class: 'gruppe-kopf' }, [
          PM.el('span', { class: 'gruppe-marke', style: 'background:var(--erde)' }),
          PM.el('h2', { text: '🌿 Das ist zu tun' }),
          PM.el('span', { class: 'zahl', text: plan.aufgaben.length + (plan.aufgaben.length === 1 ? ' Aufgabe' : ' Aufgaben') })
        ]),
        PM.el('div', { class: 'karte' }, [
          PM.el('div', { class: 'karte-innen', style: 'padding-top:6px;padding-bottom:6px' },
            plan.aufgaben.map(function (a) {
              return PM.el('div', { class: 'aufgabe' }, [
                PM.el('div', { class: 'aufgabe-zeit', text: PM.labelKurz([a.aufgabe]) }),
                PM.el('div', { class: 'aufgabe-inhalt' }, [
                  PM.el('h4', {}, [
                    PM.el('a', {
                      href: 'pflanze.html?id=' + encodeURIComponent(a.pflanze.id),
                      style: 'text-decoration:none;color:inherit',
                      text: (a.pflanze.emoji || '') + ' ' + a.pflanze.name + ': ' + a.aufgabe.titel
                    })
                  ]),
                  PM.el('p', { text: a.aufgabe.text })
                ])
              ]);
            })
          )
        ])
      ]));
    }

    /* --- Allgemeine Monatsaufgaben --- */
    var allgemein = daten.monatsaufgaben[String(zustand.monat)] || [];
    if (allgemein.length) {
      koerper.appendChild(PM.el('section', { class: 'aufgaben-gruppe' }, [
        PM.el('div', { class: 'gruppe-kopf' }, [
          PM.el('span', { class: 'gruppe-marke', style: 'background:var(--sonne)' }),
          PM.el('h2', { text: '📋 Allgemein im ' + monatName }),
          PM.el('span', { class: 'zahl', text: 'gilt für jeden Garten' })
        ]),
        PM.el('ul', { class: 'merk-liste' }, allgemein.map(function (t) {
          return PM.el('li', {}, [PM.el('span', { text: t })]);
        }))
      ]));
    }

    /* --- Fußaktionen --- */
    koerper.appendChild(PM.el('div', { class: 'knopf-reihe', style: 'margin-top:30px' }, [
      PM.el('button', {
        class: 'knopf knopf-still', type: 'button', text: '🖨️ Monatsplan drucken',
        onclick: function () { window.print(); }
      }),
      zustand.umfang === 'meine'
        ? PM.el('a', { class: 'knopf knopf-still', href: 'garten.html', text: '📅 Alle Termine in den Kalender' })
        : PM.el('a', { class: 'knopf knopf-still', href: 'index.html', text: '🌱 Pflanzen für meinen Garten wählen' })
    ]));

    function zahl(n, text, farbe) {
      return PM.el('div', { class: 'hero-zahl' }, [
        PM.el('b', { text: String(n), style: 'color:' + farbe }),
        PM.el('span', { text: text })
      ]);
    }
  }

  /* Kurzer, praktischer Zusatz je nach Phase */
  function detailHinweis(p, phaseId) {
    var text = '';
    if (phaseId === 'vorziehen') text = p.keimtemperatur && p.keimtemperatur !== '–' ? 'Keimt bei ' + p.keimtemperatur : '';
    else if (phaseId === 'direktsaat') text = p.saattiefe ? 'Saattiefe ' + p.saattiefe : '';
    else if (phaseId === 'pflanzen') text = p.abstand ? 'Abstand ' + p.abstand : '';
    else if (phaseId === 'ernte') text = p.ertrag ? 'Etwa ' + p.ertrag : '';
    if (!text) return null;
    return PM.el('div', { class: 'tat-detail', style: 'color:var(--text-faint);font-size:.79rem', text: text });
  }

  adresseSetzen();   // Monat und Umfang stehen ab jetzt in der Adresszeile
  allesZeichnen();

  PM.horchen('auswahl-geaendert', function () { allesZeichnen(); });
};
