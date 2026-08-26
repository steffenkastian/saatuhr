/* ============================================================
   SaatUhr – Steckbrief einer einzelnen Pflanze
   ============================================================ */

window.SU = window.SU || {};

SU.seitePflanze = function (daten) {
  'use strict';

  var id = SU.param('id');
  var p = daten.nachId[id];
  var inhalt = document.querySelector('[data-inhalt]');

  if (!p) {
    inhalt.appendChild(SU.el('div', { class: 'wrap' }, [
      SU.leerKasten('🌾', 'Diese Pflanze kennen wir nicht',
        'Der Steckbrief zu „' + (id || '') + '" existiert nicht. Vielleicht hilft die Übersicht weiter.',
        [SU.el('a', { class: 'knopf knopf-primaer', href: 'index.html', text: 'Zur Pflanzenübersicht' })])
    ]));
    return;
  }

  document.title = p.name + ' – SaatUhr';

  var wrap = SU.el('div', { class: 'wrap' });
  inhalt.appendChild(wrap);

  wrap.appendChild(SU.el('a', { class: 'zurueck', href: 'index.html' }, ['← Alle Pflanzen']));

  /* ---------------- Kopfbereich ---------------- */

  var merk = SU.el('button', { class: 'knopf', type: 'button' });
  function merkKnopfSetzen() {
    var drin = SU.istAusgewaehlt(p.id);
    merk.className = 'knopf ' + (drin ? 'knopf-still' : 'knopf-primaer');
    merk.textContent = drin ? '✓ In meinem Garten' : '+ In meinen Garten';
    merk.setAttribute('aria-pressed', String(drin));
  }
  merkKnopfSetzen();
  merk.addEventListener('click', function () {
    if (!SU.istAngemeldet()) { SU.merkenBehandeln(p.id, null); return; }
    SU.auswahlUmschalten(p.id);
    merkKnopfSetzen();
    SU.toast(SU.istAusgewaehlt(p.id) ? 'Zu deinem Garten hinzugefügt.' : 'Aus deinem Garten entfernt.');
  });

  wrap.appendChild(SU.el('header', { class: 'steck-kopf' }, [
    SU.el('div', { class: 'steck-emoji', 'aria-hidden': 'true', text: p.emoji || '🌿' }),
    SU.el('div', { class: 'steck-kopf-text' }, [
      SU.el('h1', { text: p.name }),
      SU.el('div', { class: 'botanisch', text: p.botanisch }),
      SU.el('p', { style: 'margin:12px 0 14px;max-width:56ch', text: p.kurz }),
      SU.el('div', { class: 'chip-reihe' }, [
        SU.el('span', { class: 'chip chip-gruen', text: p.kategorie }),
        SU.el('span', { class: 'chip', text: 'Familie: ' + p.familie }),
        SU.el('span', { class: 'chip', text: SU.schwierigkeitText(p.schwierigkeit) }),
        SU.el('span', { class: 'chip', text: p.mehrjaehrig ? 'mehrjährig' : 'einjährig' }),
        p.frosthart ? SU.el('span', { class: 'chip chip-erde', text: '❄️ frosthart' }) : null
      ])
    ]),
    SU.el('div', { class: 'steck-kopf-aktion' }, [
      merk,
      SU.el('button', {
        class: 'knopf knopf-still', type: 'button', text: '📅 In den Kalender',
        onclick: function () { document.getElementById('kalender-block').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      })
    ])
  ]));

  var spalten = SU.el('div', { class: 'spalten spalten-2-1' });
  wrap.appendChild(spalten);
  var links = SU.el('div');
  var rechts = SU.el('div');
  spalten.appendChild(links);
  spalten.appendChild(rechts);

  /* ---------------- Jahresverlauf ---------------- */

  var phasenListe = SU.el('div', { class: 'daten-liste', style: 'margin-top:16px' },
    SU.PHASEN.map(function (ph) {
      var liste = (p.zeiten && p.zeiten[ph.id]) || [];
      return SU.el('div', { class: 'daten-zeile' }, [
        SU.el('dt', {}, [
          SU.el('span', { class: 'legende-punkt', style: 'background:' + ph.farbe + ';display:inline-block;margin-right:8px;vertical-align:middle' }),
          ph.name
        ]),
        SU.el('dd', {
          text: liste.length ? SU.labelZeitraeume(liste) : '– entfällt bei dieser Pflanze',
          style: liste.length ? '' : 'color:var(--text-faint)'
        })
      ]);
    })
  );

  links.appendChild(SU.el('section', { class: 'karte block' }, [
    SU.el('div', { class: 'karte-innen' }, [
      SU.el('h2', { class: 'block-titel', text: 'Jahresverlauf' }),
      SU.zeitleiste(p, { groesse: 'voll' }),
      SU.zeitleisteLegende(),
      phasenListe
    ])
  ]));

  /* ---------------- Aussaat und Standort ---------------- */

  links.appendChild(SU.el('section', { class: 'karte block' }, [
    SU.el('div', { class: 'karte-innen' }, [
      SU.el('h2', { class: 'block-titel', text: 'Aussaat und Standort' }),
      SU.el('div', { class: 'merkmal-gitter', style: 'margin-bottom:18px' }, [
        merkmal('Wasserbedarf', SU.wasserText(p.wasser), SU.punkte(p.wasser)),
        merkmal('Nährstoffe', p.naehrstoffe),
        merkmal('Schwierigkeit', SU.schwierigkeitText(p.schwierigkeit), SU.punkte(p.schwierigkeit)),
        merkmal('Kulturdauer', p.kulturdauer)
      ]),
      SU.el('dl', { class: 'daten-liste' }, [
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
    links.appendChild(SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Das steht im Jahr an' }),
        SU.el('div', {}, p.aufgaben.map(function (a) {
          return SU.el('div', { class: 'aufgabe' }, [
            SU.el('div', { class: 'aufgabe-zeit', text: SU.labelKurz([a]) }),
            SU.el('div', { class: 'aufgabe-inhalt' }, [
              SU.el('h4', { text: a.titel }),
              SU.el('p', { text: a.text })
            ])
          ]);
        }))
      ])
    ]));
  }

  /* ---------------- Ernte und Lagerung ---------------- */

  links.appendChild(SU.el('section', { class: 'karte block' }, [
    SU.el('div', { class: 'karte-innen' }, [
      SU.el('h2', { class: 'block-titel', text: 'Ernte und Lagerung' }),
      SU.el('dl', { class: 'daten-liste' }, [
        zeile('Erntezeit', SU.labelZeitraeume(p.zeiten.ernte)),
        zeile('Richtig ernten', p.ernteinfo),
        zeile('Lagerung', p.lagerung)
      ])
    ])
  ]));

  /* ---------------- Tipps ---------------- */

  if (p.tipps && p.tipps.length) {
    links.appendChild(SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Tipps aus der Praxis' }),
        SU.el('ul', { class: 'liste-haken' }, p.tipps.map(function (t) {
          return SU.el('li', {}, [SU.el('span', { text: t })]);
        }))
      ])
    ]));
  }

  /* ---------------- Seitenspalte: Kalender ---------------- */

  rechts.appendChild(kalenderBlock(p));

  /* ---------------- Seitenspalte: Nachbarn ---------------- */

  rechts.appendChild(SU.el('section', { class: 'karte block' }, [
    SU.el('div', { class: 'karte-innen' }, [
      SU.el('h2', { class: 'block-titel', text: 'Mischkultur' }),
      SU.el('div', { class: 'nachbarn' }, [
        SU.el('div', {}, [
          SU.el('div', { class: 'nachbar-titel nachbar-gut', text: '✓ Gute Nachbarn' }),
          SU.el('div', { class: 'chip-reihe' }, (p.nachbarn_gut || []).map(function (n) {
            return nachbarChip(n, daten, 'chip-gruen');
          }))
        ]),
        SU.el('div', {}, [
          SU.el('div', { class: 'nachbar-titel nachbar-schlecht', text: '✕ Lieber nicht daneben' }),
          (p.nachbarn_schlecht && p.nachbarn_schlecht.length)
            ? SU.el('div', { class: 'chip-reihe' }, p.nachbarn_schlecht.map(function (n) {
                return nachbarChip(n, daten, '');
              }))
            : SU.el('p', { style: 'font-size:.87rem;color:var(--text-faint);margin:0', text: 'Nichts bekannt – verträgt sich mit den meisten Nachbarn.' })
        ])
      ]),
      SU.el('p', {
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
    rechts.appendChild(SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Gleiche Pflanzenfamilie' }),
        SU.el('p', { style: 'font-size:.85rem;color:var(--text-muted)', text: 'Diese Pflanzen teilen sich Krankheiten und Schädlinge – nicht direkt nacheinander ins selbe Beet.' }),
        SU.el('div', { class: 'chip-reihe' }, verwandte.map(function (v) {
          return SU.el('a', {
            class: 'chip', href: 'pflanze.html?id=' + encodeURIComponent(v.id),
            style: 'text-decoration:none', text: (v.emoji || '') + ' ' + v.name
          });
        }))
      ])
    ]));
  }

  /* ---------------- Hilfsfunktionen ---------------- */

  function zeile(titel, wert) {
    return SU.el('div', { class: 'daten-zeile' }, [
      SU.el('dt', { text: titel }),
      SU.el('dd', { text: wert || '–' })
    ]);
  }

  function merkmal(label, wert, extra) {
    return SU.el('div', { class: 'merkmal' }, [
      SU.el('div', { class: 'merkmal-label', text: label }),
      SU.el('div', { class: 'merkmal-wert' }, [wert, extra || null].filter(Boolean))
    ]);
  }

  function nachbarChip(name, daten, klasse) {
    var treffer = daten.pflanzen.filter(function (x) {
      return x.name.toLowerCase().indexOf(name.toLowerCase()) === 0;
    })[0];
    if (treffer) {
      return SU.el('a', {
        class: 'chip ' + klasse, style: 'text-decoration:none',
        href: 'pflanze.html?id=' + encodeURIComponent(treffer.id), text: name
      });
    }
    return SU.el('span', { class: 'chip ' + klasse, text: name });
  }

  function kalenderBlock(p) {
    var jahr = SU.vorschlagJahr();

    var jahrWahl = SU.el('select', { class: 'eingabe', 'aria-label': 'Jahr' }, [jahr, jahr + 1].map(function (j) {
      return SU.el('option', { value: String(j), text: 'Gartenjahr ' + j });
    }));

    var erinnerung = SU.el('select', { class: 'eingabe', 'aria-label': 'Erinnerung' }, [
      { v: '0', t: 'Am Tag selbst erinnern' },
      { v: '2', t: '2 Tage vorher erinnern' },
      { v: '7', t: 'Eine Woche vorher erinnern' }
    ].map(function (o) {
      return SU.el('option', { value: o.v, text: o.t, selected: o.v === '2' ? 'selected' : null });
    }));

    var kaesten = SU.PHASEN.filter(function (ph) {
      return (p.zeiten[ph.id] || []).length > 0;
    }).map(function (ph) {
      var eingabe = SU.el('input', { type: 'checkbox', checked: 'checked', value: ph.id });
      return SU.el('label', { class: 'kal-option' }, [
        eingabe,
        SU.el('span', { class: 'kal-option-text' }, [
          SU.el('b', { text: ph.icon + ' ' + ph.name }),
          SU.el('span', { text: SU.labelZeitraeume(p.zeiten[ph.id]) })
        ])
      ]);
    });

    var aufgabenEingabe = SU.el('input', { type: 'checkbox', value: 'aufgaben' });
    if (p.aufgaben && p.aufgaben.length) {
      kaesten.push(SU.el('label', { class: 'kal-option' }, [
        aufgabenEingabe,
        SU.el('span', { class: 'kal-option-text' }, [
          SU.el('b', { text: '🌿 Pflegeaufgaben' }),
          SU.el('span', { text: p.aufgaben.map(function (a) { return a.titel; }).join(', ') })
        ])
      ]));
    }

    var vorschau = SU.el('div', { class: 'kal-vorschau' });

    function gewaehltePhasen() {
      return kaesten.map(function (k) {
        var e = k.querySelector('input');
        return e.checked && e.value !== 'aufgaben' ? e.value : null;
      }).filter(Boolean);
    }

    function vorschauZeichnen() {
      var termine = SU.termineSammeln([p], {
        jahr: Number(jahrWahl.value),
        phasen: gewaehltePhasen(),
        aufgaben: aufgabenEingabe.checked
      });
      vorschau.innerHTML = '';
      if (!termine.length) {
        vorschau.appendChild(SU.el('div', { class: 'kal-vorschau-zeile', style: 'color:var(--text-faint)' }, ['Nichts ausgewählt.']));
        return;
      }
      termine.forEach(function (t) {
        vorschau.appendChild(SU.el('div', { class: 'kal-vorschau-zeile' }, [
          SU.el('span', { class: 'kal-datum', text: t.datum.toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: '2-digit' }) }),
          SU.el('span', { text: t.titel })
        ]));
      });
    }

    kaesten.forEach(function (k) { k.querySelector('input').addEventListener('change', vorschauZeichnen); });
    jahrWahl.addEventListener('change', vorschauZeichnen);

    var block = SU.el('section', { class: 'karte block', id: 'kalender-block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'In meinen Kalender' }),
        SU.el('p', { style: 'font-size:.88rem;color:var(--text-muted)', text: 'Lade die Termine als .ics-Datei herunter und importiere sie in Google Kalender, Outlook, Apple Kalender oder Thunderbird.' }),
        SU.el('div', { class: 'kal-optionen' }, kaesten),
        jahrWahl,
        SU.el('div', { style: 'height:10px' }),
        erinnerung,
        vorschau,
        SU.el('div', { style: 'height:14px' }),
        SU.el('button', {
          class: 'knopf knopf-primaer', type: 'button', style: 'width:100%',
          text: '📅 Termine herunterladen',
          onclick: function () {
            var anzahl = SU.kalenderHerunterladen([p], {
              jahr: Number(jahrWahl.value),
              phasen: gewaehltePhasen(),
              aufgaben: aufgabenEingabe.checked,
              erinnerungTage: Number(erinnerung.value),
              name: 'SaatUhr – ' + p.name + ' ' + jahrWahl.value,
              dateiname: 'saatuhr-' + p.id + '-' + jahrWahl.value + '.ics'
            });
            if (anzahl) SU.toast(anzahl + ' Termine als Datei gespeichert.');
          }
        })
      ])
    ]);

    vorschauZeichnen();
    return block;
  }
};
