/* ============================================================
   PflanzMich – Steckbrief einer einzelnen Pflanze
   ============================================================ */

window.PM = window.PM || {};

PM.seitePflanze = function (daten) {
  'use strict';

  var id = PM.param('id');
  var p = daten.nachId[id];
  var inhalt = document.querySelector('[data-inhalt]');

  if (!p) {
    inhalt.appendChild(PM.el('div', { class: 'wrap' }, [
      PM.leerKasten('🌾', 'Diese Pflanze kennen wir nicht',
        'Der Steckbrief zu „' + (id || '') + '" existiert nicht. Vielleicht hilft die Übersicht weiter.',
        [PM.el('a', { class: 'knopf knopf-primaer', href: 'index.html', text: 'Zur Pflanzenübersicht' })])
    ]));
    return;
  }

  document.title = p.name + ' – PflanzMich';

  var wrap = PM.el('div', { class: 'wrap' });
  inhalt.appendChild(wrap);

  wrap.appendChild(PM.el('a', { class: 'zurueck', href: 'index.html' }, ['← Alle Pflanzen']));

  /* ---------------- Kopfbereich ---------------- */

  var merk = PM.el('button', { class: 'knopf', type: 'button' });
  function merkKnopfSetzen() {
    var drin = PM.istAusgewaehlt(p.id);
    merk.className = 'knopf ' + (drin ? 'knopf-still' : 'knopf-primaer');
    merk.textContent = drin ? '✓ In meinem Garten' : '+ In meinen Garten';
    merk.setAttribute('aria-pressed', String(drin));
  }
  merkKnopfSetzen();
  merk.addEventListener('click', function () {
    if (!PM.istAngemeldet()) { PM.merkenBehandeln(p.id, null); return; }
    PM.auswahlUmschalten(p.id);
    merkKnopfSetzen();
    PM.toast(PM.istAusgewaehlt(p.id) ? 'Zu deinem Garten hinzugefügt.' : 'Aus deinem Garten entfernt.');
  });

  wrap.appendChild(PM.el('header', { class: 'steck-kopf' }, [
    PM.el('div', { class: 'steck-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
    PM.el('div', { class: 'steck-kopf-text' }, [
      PM.el('h1', { text: p.name }),
      PM.el('div', { class: 'botanisch', text: p.botanisch }),
      PM.el('p', { style: 'margin:12px 0 14px;max-width:56ch', text: p.kurz }),
      PM.el('div', { class: 'chip-reihe' }, [
        PM.el('span', { class: 'chip chip-gruen', text: p.kategorie }),
        PM.el('span', { class: 'chip', text: 'Familie: ' + p.familie }),
        PM.el('span', { class: 'chip', text: PM.schwierigkeitText(p.schwierigkeit) }),
        PM.el('span', { class: 'chip', text: p.mehrjaehrig ? 'mehrjährig' : 'einjährig' }),
        p.frosthart ? PM.el('span', { class: 'chip chip-erde', text: '❄️ frosthart' }) : null
      ])
    ]),
    PM.el('div', { class: 'steck-kopf-aktion' }, [
      merk,
      PM.el('button', {
        class: 'knopf knopf-still', type: 'button', text: '📅 In den Kalender',
        onclick: function () { document.getElementById('kalender-block').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      })
    ])
  ]));

  var spalten = PM.el('div', { class: 'spalten spalten-2-1' });
  wrap.appendChild(spalten);
  var links = PM.el('div');
  var rechts = PM.el('div');
  spalten.appendChild(links);
  spalten.appendChild(rechts);

  /* ---------------- Jahresverlauf ---------------- */

  var phasenListe = PM.el('div', { class: 'daten-liste', style: 'margin-top:16px' },
    PM.PHASEN.map(function (ph) {
      var liste = (p.zeiten && p.zeiten[ph.id]) || [];
      return PM.el('div', { class: 'daten-zeile' }, [
        PM.el('dt', {}, [
          PM.el('span', { class: 'legende-punkt', style: 'background:' + ph.farbe + ';display:inline-block;margin-right:8px;vertical-align:middle' }),
          ph.name
        ]),
        PM.el('dd', {
          text: liste.length ? PM.labelZeitraeume(liste) : '– entfällt bei dieser Pflanze',
          style: liste.length ? '' : 'color:var(--text-faint)'
        })
      ]);
    })
  );

  links.appendChild(PM.el('section', { class: 'karte block' }, [
    PM.el('div', { class: 'karte-innen' }, [
      PM.el('h2', { class: 'block-titel', text: 'Jahresverlauf' }),
      PM.zeitleiste(p, { groesse: 'voll' }),
      PM.zeitleisteLegende(),
      phasenListe
    ])
  ]));

  /* ---------------- Aussaat und Standort ---------------- */

  links.appendChild(PM.el('section', { class: 'karte block' }, [
    PM.el('div', { class: 'karte-innen' }, [
      PM.el('h2', { class: 'block-titel', text: 'Aussaat und Standort' }),
      PM.el('div', { class: 'merkmal-gitter', style: 'margin-bottom:18px' }, [
        merkmal('Wasserbedarf', PM.wasserText(p.wasser), PM.punkte(p.wasser)),
        merkmal('Nährstoffe', p.naehrstoffe),
        merkmal('Schwierigkeit', PM.schwierigkeitText(p.schwierigkeit), PM.punkte(p.schwierigkeit)),
        merkmal('Kulturdauer', p.kulturdauer)
      ]),
      PM.el('dl', { class: 'daten-liste' }, [
        zeile('Standort', p.standort),
        zeile('Boden', p.boden),
        zeile('Saattiefe', p.saattiefe),
        zeile('Keimdauer', p.keimdauer),
        zeile('Keimtemperatur', p.keimtemperatur),
        p.lichtkeimer ? zeile('Besonderheit', 'Lichtkeimer – Samen nur andrücken, nicht mit Erde bedecken') : null,
        zeile('Pflanzabstand', p.abstand),
        zeile('Erwarteter Ertrag', p.ertrag)
      ].filter(Boolean))
    ])
  ]));

  /* ---------------- Pflegeaufgaben ---------------- */

  if (p.aufgaben && p.aufgaben.length) {
    links.appendChild(PM.el('section', { class: 'karte block' }, [
      PM.el('div', { class: 'karte-innen' }, [
        PM.el('h2', { class: 'block-titel', text: 'Das steht im Jahr an' }),
        PM.el('div', {}, p.aufgaben.map(function (a) {
          return PM.el('div', { class: 'aufgabe' }, [
            PM.el('div', { class: 'aufgabe-zeit', text: PM.labelKurz([a]) }),
            PM.el('div', { class: 'aufgabe-inhalt' }, [
              PM.el('h4', { text: a.titel }),
              PM.el('p', { text: a.text })
            ])
          ]);
        }))
      ])
    ]));
  }

  /* ---------------- Ernte und Lagerung ---------------- */

  links.appendChild(PM.el('section', { class: 'karte block' }, [
    PM.el('div', { class: 'karte-innen' }, [
      PM.el('h2', { class: 'block-titel', text: 'Ernte und Lagerung' }),
      PM.el('dl', { class: 'daten-liste' }, [
        zeile('Erntezeit', PM.labelZeitraeume(p.zeiten.ernte)),
        zeile('Richtig ernten', p.ernteinfo),
        zeile('Lagerung', p.lagerung)
      ])
    ])
  ]));

  /* ---------------- Tipps ---------------- */

  if (p.tipps && p.tipps.length) {
    links.appendChild(PM.el('section', { class: 'karte block' }, [
      PM.el('div', { class: 'karte-innen' }, [
        PM.el('h2', { class: 'block-titel', text: 'Tipps aus der Praxis' }),
        PM.el('ul', { class: 'liste-haken' }, p.tipps.map(function (t) {
          return PM.el('li', {}, [PM.el('span', { text: t })]);
        }))
      ])
    ]));
  }

  /* ---------------- Seitenspalte: Kalender ---------------- */

  rechts.appendChild(kalenderBlock(p));

  /* ---------------- Seitenspalte: Nachbarn ---------------- */

  rechts.appendChild(PM.el('section', { class: 'karte block' }, [
    PM.el('div', { class: 'karte-innen' }, [
      PM.el('h2', { class: 'block-titel', text: 'Mischkultur' }),
      PM.el('div', { class: 'nachbarn' }, [
        PM.el('div', {}, [
          PM.el('div', { class: 'nachbar-titel nachbar-gut', text: '✓ Gute Nachbarn' }),
          PM.el('div', { class: 'chip-reihe' }, (p.nachbarn_gut || []).map(function (n) {
            return nachbarChip(n, daten, 'chip-gruen');
          }))
        ]),
        PM.el('div', {}, [
          PM.el('div', { class: 'nachbar-titel nachbar-schlecht', text: '✕ Lieber nicht daneben' }),
          (p.nachbarn_schlecht && p.nachbarn_schlecht.length)
            ? PM.el('div', { class: 'chip-reihe' }, p.nachbarn_schlecht.map(function (n) {
                return nachbarChip(n, daten, '');
              }))
            : PM.el('p', { style: 'font-size:.87rem;color:var(--text-faint);margin:0', text: 'Nichts bekannt – verträgt sich mit den meisten Nachbarn.' })
        ])
      ]),
      PM.el('p', {
        style: 'font-size:.82rem;color:var(--text-faint);margin:16px 0 0',
        text: 'Fruchtfolge: ' + p.familie + '. Auf derselben Fläche erst nach 3–4 Jahren wieder anbauen.'
      })
    ])
  ]));

  /* ---------------- Seitenspalte: verwandte Pflanzen ---------------- */

  var verwandte = daten.pflanzen.filter(function (x) {
    return x.familie === p.familie && x.id !== p.id;
  }).slice(0, 8);

  if (verwandte.length) {
    rechts.appendChild(PM.el('section', { class: 'karte block' }, [
      PM.el('div', { class: 'karte-innen' }, [
        PM.el('h2', { class: 'block-titel', text: 'Gleiche Pflanzenfamilie' }),
        PM.el('p', { style: 'font-size:.85rem;color:var(--text-muted)', text: 'Diese Pflanzen teilen sich Krankheiten und Schädlinge – nicht direkt nacheinander ins selbe Beet.' }),
        PM.el('div', { class: 'chip-reihe' }, verwandte.map(function (v) {
          return PM.el('a', {
            class: 'chip', href: 'pflanze.html?id=' + encodeURIComponent(v.id),
            style: 'text-decoration:none', text: (v.emoji || '') + ' ' + v.name
          });
        }))
      ])
    ]));
  }

  /* ---------------- Hilfsfunktionen ---------------- */

  function zeile(titel, wert) {
    return PM.el('div', { class: 'daten-zeile' }, [
      PM.el('dt', { text: titel }),
      PM.el('dd', { text: wert || '–' })
    ]);
  }

  function merkmal(label, wert, extra) {
    return PM.el('div', { class: 'merkmal' }, [
      PM.el('div', { class: 'merkmal-label', text: label }),
      PM.el('div', { class: 'merkmal-wert' }, [wert, extra || null].filter(Boolean))
    ]);
  }

  function nachbarChip(name, daten, klasse) {
    var treffer = daten.pflanzen.filter(function (x) {
      return x.name.toLowerCase().indexOf(name.toLowerCase()) === 0;
    })[0];
    if (treffer) {
      return PM.el('a', {
        class: 'chip ' + klasse, style: 'text-decoration:none',
        href: 'pflanze.html?id=' + encodeURIComponent(treffer.id), text: name
      });
    }
    return PM.el('span', { class: 'chip ' + klasse, text: name });
  }

  function kalenderBlock(p) {
    var jahr = PM.vorschlagJahr();

    var jahrWahl = PM.el('select', { class: 'eingabe', 'aria-label': 'Jahr' }, [jahr, jahr + 1].map(function (j) {
      return PM.el('option', { value: String(j), text: 'Gartenjahr ' + j });
    }));

    var erinnerung = PM.el('select', { class: 'eingabe', 'aria-label': 'Erinnerung' }, [
      { v: '0', t: 'Am Tag selbst erinnern' },
      { v: '2', t: '2 Tage vorher erinnern' },
      { v: '7', t: 'Eine Woche vorher erinnern' }
    ].map(function (o) {
      return PM.el('option', { value: o.v, text: o.t, selected: o.v === '2' ? 'selected' : null });
    }));

    var kaesten = PM.PHASEN.filter(function (ph) {
      return (p.zeiten[ph.id] || []).length > 0;
    }).map(function (ph) {
      var eingabe = PM.el('input', { type: 'checkbox', checked: 'checked', value: ph.id });
      return PM.el('label', { class: 'kal-option' }, [
        eingabe,
        PM.el('span', { class: 'kal-option-text' }, [
          PM.el('b', { text: ph.icon + ' ' + ph.name }),
          PM.el('span', { text: PM.labelZeitraeume(p.zeiten[ph.id]) })
        ])
      ]);
    });

    var aufgabenEingabe = PM.el('input', { type: 'checkbox', value: 'aufgaben' });
    if (p.aufgaben && p.aufgaben.length) {
      kaesten.push(PM.el('label', { class: 'kal-option' }, [
        aufgabenEingabe,
        PM.el('span', { class: 'kal-option-text' }, [
          PM.el('b', { text: '🌿 Pflegeaufgaben' }),
          PM.el('span', { text: p.aufgaben.map(function (a) { return a.titel; }).join(', ') })
        ])
      ]));
    }

    var vorschau = PM.el('div', { class: 'kal-vorschau' });

    function gewaehltePhasen() {
      return kaesten.map(function (k) {
        var e = k.querySelector('input');
        return e.checked && e.value !== 'aufgaben' ? e.value : null;
      }).filter(Boolean);
    }

    function vorschauZeichnen() {
      var termine = PM.termineSammeln([p], {
        jahr: Number(jahrWahl.value),
        phasen: gewaehltePhasen(),
        aufgaben: aufgabenEingabe.checked
      });
      vorschau.innerHTML = '';
      if (!termine.length) {
        vorschau.appendChild(PM.el('div', { class: 'kal-vorschau-zeile', style: 'color:var(--text-faint)' }, ['Nichts ausgewählt.']));
        return;
      }
      termine.forEach(function (t) {
        vorschau.appendChild(PM.el('div', { class: 'kal-vorschau-zeile' }, [
          PM.el('span', { class: 'kal-datum', text: t.datum.toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: '2-digit' }) }),
          PM.el('span', { text: t.titel })
        ]));
      });
    }

    kaesten.forEach(function (k) { k.querySelector('input').addEventListener('change', vorschauZeichnen); });
    jahrWahl.addEventListener('change', vorschauZeichnen);

    var block = PM.el('section', { class: 'karte block', id: 'kalender-block' }, [
      PM.el('div', { class: 'karte-innen' }, [
        PM.el('h2', { class: 'block-titel', text: 'In meinen Kalender' }),
        PM.el('p', { style: 'font-size:.88rem;color:var(--text-muted)', text: 'Lade die Termine als .ics-Datei herunter und importiere sie in Google Kalender, Outlook, Apple Kalender oder Thunderbird.' }),
        PM.el('div', { class: 'kal-optionen' }, kaesten),
        jahrWahl,
        PM.el('div', { style: 'height:10px' }),
        erinnerung,
        vorschau,
        PM.el('div', { style: 'height:14px' }),
        PM.el('button', {
          class: 'knopf knopf-primaer', type: 'button', style: 'width:100%',
          text: '📅 Termine herunterladen',
          onclick: function () {
            var anzahl = PM.kalenderHerunterladen([p], {
              jahr: Number(jahrWahl.value),
              phasen: gewaehltePhasen(),
              aufgaben: aufgabenEingabe.checked,
              erinnerungTage: Number(erinnerung.value),
              name: 'PflanzMich – ' + p.name + ' ' + jahrWahl.value,
              dateiname: 'pflanzmich-' + p.id + '-' + jahrWahl.value + '.ics'
            });
            if (anzahl) PM.toast(anzahl + ' Termine als Datei gespeichert.');
          }
        })
      ])
    ]);

    vorschauZeichnen();
    return block;
  }
};
