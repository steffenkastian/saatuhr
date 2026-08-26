/* ============================================================
   SaatUhr – Mein Garten
   Die persönliche Pflanzenauswahl und der Kalenderexport.
   ============================================================ */

window.SU = window.SU || {};

SU.seiteGarten = function (daten) {
  'use strict';

  var inhalt = document.querySelector('[data-inhalt]');
  var wrap = SU.el('div', { class: 'wrap' });
  inhalt.appendChild(wrap);

  var benutzer = SU.aktuellerBenutzer();

  if (!benutzer) {
    wrap.appendChild(SU.el('div', { style: 'padding:40px 0' }, [
      SU.leerKasten('🔑', 'Dafür brauchst du ein Gartenkonto',
        'Melde dich an, um Pflanzen auszuwählen, deinen persönlichen Monatsplan zu sehen und Termine in deinen Kalender zu übernehmen. Das Konto liegt nur in diesem Browser – es werden keine Daten übertragen.',
        [
          SU.el('a', { class: 'knopf knopf-primaer', href: 'anmelden.html?weiter=garten.html', text: 'Anmelden oder Konto anlegen' }),
          SU.el('a', { class: 'knopf knopf-still', href: 'index.html', text: 'Erst einmal stöbern' })
        ])
    ]));
    return;
  }

  var koerper = SU.el('div');
  wrap.appendChild(koerper);

  function meinePflanzen() {
    return SU.auswahlIds()
      .map(function (id) { return daten.nachId[id]; })
      .filter(Boolean)
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
  }

  function allesZeichnen() {
    var pflanzen = meinePflanzen();
    koerper.innerHTML = '';

    /* ---------------- Kopf ---------------- */
    koerper.appendChild(SU.el('header', { class: 'garten-kopf', style: 'margin-top:30px' }, [
      SU.el('div', {}, [
        SU.el('h1', { text: 'Hallo ' + benutzer.name + '!' }),
        SU.el('p', {
          text: pflanzen.length
            ? 'In deinem Garten stehen ' + pflanzen.length + (pflanzen.length === 1 ? ' Pflanze' : ' Pflanzen') + '.'
            : 'Dein Garten wartet noch auf die erste Pflanze.'
        })
      ]),
      SU.el('div', { class: 'garten-kopf-aktion' }, [
        SU.el('a', { class: 'knopf knopf-primaer', href: 'index.html', text: '+ Pflanzen hinzufügen' }),
        SU.el('a', { class: 'knopf knopf-still', href: 'monat.html', text: '📅 Mein Monatsplan' })
      ])
    ]));

    if (!pflanzen.length) {
      koerper.appendChild(SU.leerKasten('🌱', 'Noch nichts ausgewählt',
        'Stöbere durch das Verzeichnis und tippe bei jeder Pflanze, die du anbauen möchtest, auf das Plus. Danach bekommst du hier deinen Jahresplan und die Kalendertermine.',
        [SU.el('a', { class: 'knopf knopf-primaer', href: 'index.html', text: 'Zur Pflanzenübersicht' })]));
      return;
    }

    /* ---------------- Nächste Termine ---------------- */
    koerper.appendChild(naechsteTermine(pflanzen));

    /* ---------------- Jahresübersicht ---------------- */
    koerper.appendChild(SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Mein Gartenjahr auf einen Blick' }),
        SU.el('div', { style: 'overflow-x:auto' }, [SU.beetLeiste(pflanzen)]),
        SU.zeitleisteLegende()
      ])
    ]));

    /* ---------------- Die einzelnen Kalender ---------------- */
    kalenderBereich(pflanzen).forEach(function (k) { koerper.appendChild(k); });

    /* ---------------- Pflanzenliste ---------------- */
    koerper.appendChild(SU.el('section', { class: 'block' }, [
      SU.el('h2', { class: 'block-titel', text: 'Meine Pflanzen (' + pflanzen.length + ')' }),
      SU.el('div', {}, pflanzen.map(function (p) {
        return SU.pflanzenZeile(p, function () {
          SU.auswahlEntfernen(p.id);
          SU.toast(p.name + ' aus deinem Garten entfernt.');
          allesZeichnen();
        });
      }))
    ]));

    /* ---------------- Fruchtfolge-Hinweis ---------------- */
    koerper.appendChild(fruchtfolge(pflanzen));
  }

  /* ---------------- Nächste Termine ---------------- */

  function naechsteTermine(pflanzen) {
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    var jahr = heute.getFullYear();

    var termine = SU.termineSammeln(pflanzen, { jahr: jahr, aufgaben: true })
      .concat(SU.termineSammeln(pflanzen, { jahr: jahr + 1, aufgaben: true }))
      .filter(function (t) { return t.datum >= heute; })
      .slice(0, 6);

    if (!termine.length) return SU.el('div');

    return SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Als Nächstes' }),
        SU.el('div', {}, termine.map(function (t) {
          var tage = Math.round((t.datum - heute) / 86400000);
          var wann = tage === 0 ? 'heute' : tage === 1 ? 'morgen' : 'in ' + tage + ' Tagen';
          return SU.el('div', { class: 'kal-vorschau-zeile', style: 'padding:10px 0' }, [
            SU.el('span', { class: 'kal-datum', style: 'width:104px', text: t.datum.toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' }) }),
            SU.el('span', { style: 'flex:1' }, [
              SU.el('a', {
                href: 'pflanze.html?id=' + encodeURIComponent(t.pflanzeId),
                style: 'text-decoration:none;color:inherit;font-weight:580', text: t.titel
              })
            ]),
            SU.el('span', { style: 'color:var(--text-faint);font-size:.82rem;white-space:nowrap', text: wann })
          ]);
        }))
      ])
    ]);
  }

  /* ---------------- Die einzelnen Kalender ----------------
     Statt einer Sammelliste bekommt jede Tätigkeit ihren eigenen
     Jahreskalender und ihre eigene .ics-Datei. In der Kalender-App
     lassen sich die vier so als getrennte Kalender führen und
     einzeln ein- und ausblenden. */

  var KALENDER = [
    {
      id: 'vorziehen',
      titel: 'Vorsaat',
      unter: 'Anzucht auf der Fensterbank, im Frühbeet oder Gewächshaus',
      dateiname: 'vorsaat'
    },
    {
      id: 'direktsaat',
      titel: 'Draußen aussäen',
      unter: 'Direktsaat ins Beet',
      dateiname: 'aussaat'
    },
    {
      id: 'pflanzen',
      titel: 'Pflanzen und setzen',
      unter: 'Jungpflanzen ins Beet, Knollen legen, Gehölze setzen',
      dateiname: 'pflanzung'
    },
    {
      id: 'ernte',
      titel: 'Ernte',
      unter: 'Wann die Ernte üblicherweise beginnt',
      dateiname: 'ernte'
    },
    {
      id: 'aufgaben',
      titel: 'Pflegeaufgaben',
      unter: 'Ausgeizen, Anhäufeln, Auslichten und Ähnliches',
      dateiname: 'pflege',
      zusatz: true
    }
  ];

  function kalenderBereich(pflanzen) {
    var bloecke = [];
    var jahr = SU.vorschlagJahr();

    /* --- Gemeinsame Einstellungen für alle Kalender --- */

    var jahrWahl = SU.el('select', { class: 'eingabe', 'aria-label': 'Gartenjahr' }, [jahr, jahr + 1].map(function (j) {
      return SU.el('option', { value: String(j), text: 'Gartenjahr ' + j });
    }));

    var erinnerung = SU.el('select', { class: 'eingabe', 'aria-label': 'Erinnerung' }, [
      { v: '0', t: 'Am Tag selbst erinnern' },
      { v: '2', t: '2 Tage vorher erinnern' },
      { v: '7', t: 'Eine Woche vorher erinnern' },
      { v: '-1', t: 'Keine Erinnerung' }
    ].map(function (o) {
      return SU.el('option', { value: o.v, text: o.t, selected: o.v === '2' ? 'selected' : null });
    }));

    function optionen(kalender) {
      var e = Number(erinnerung.value);
      return {
        jahr: Number(jahrWahl.value),
        phasen: kalender.id === 'aufgaben' ? [] : [kalender.id],
        aufgaben: kalender.id === 'aufgaben',
        erinnerungTage: e < 0 ? null : e,
        name: 'SaatUhr – ' + kalender.titel + ' ' + jahrWahl.value,
        dateiname: 'saatuhr-' + kalender.dateiname + '-' + jahrWahl.value + '.ics'
      };
    }

    function anzahlTermine(kalender) {
      return SU.termineSammeln(pflanzen, {
        jahr: Number(jahrWahl.value),
        phasen: kalender.id === 'aufgaben' ? [] : [kalender.id],
        aufgaben: kalender.id === 'aufgaben'
      }).length;
    }

    bloecke.push(SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Meine Kalender' }),
        SU.el('p', { style: 'font-size:.9rem;color:var(--text-muted)' }, [
          'Für jede Tätigkeit gibt es einen eigenen Kalender – einen fürs Vorziehen, einen fürs Aussäen, einen fürs Pflanzen und einen für die Ernte. ',
          'Lade sie einzeln herunter und lege sie in deiner Kalender-App als getrennte Kalender an. Dann kannst du jederzeit nur das einblenden, was dich gerade interessiert.'
        ]),
        SU.el('div', { class: 'pkal-einstellungen' }, [
          SU.el('label', { class: 'feld', style: 'margin:0' }, [SU.el('span', { text: 'Jahr' }), jahrWahl]),
          SU.el('label', { class: 'feld', style: 'margin:0' }, [SU.el('span', { text: 'Erinnerung' }), erinnerung]),
          SU.el('button', {
            class: 'knopf knopf-still', type: 'button', text: '⬇ Alle Kalender auf einmal',
            title: 'Lädt alle Kalender nacheinander als getrennte Dateien herunter',
            onclick: function () {
              var geladen = 0;
              KALENDER.forEach(function (k, i) {
                // kleiner Versatz, damit der Browser alle Downloads zulässt
                setTimeout(function () {
                  var n = SU.kalenderHerunterladen(pflanzen, optionen(k));
                  geladen += n;
                  if (i === KALENDER.length - 1) {
                    SU.toast(KALENDER.length + ' Kalenderdateien gespeichert.');
                  }
                }, i * 500);
              });
            }
          })
        ])
      ])
    ]));

    /* --- Ein Block je Kalender --- */

    KALENDER.forEach(function (k) {
      var farbe = k.id === 'aufgaben' ? 'var(--erde)' : SU.phase(k.id).farbe;
      var hintergrund = k.id === 'aufgaben' ? 'var(--erde-hell)' : SU.phase(k.id).bg;
      var icon = k.id === 'aufgaben' ? '🌿' : SU.phase(k.id).icon;

      var zahlText = SU.el('span');
      var ladeKnopf = SU.el('button', {
        class: 'knopf knopf-primaer', type: 'button',
        text: '📅 Diesen Kalender laden',
        onclick: function () {
          var n = SU.kalenderHerunterladen(pflanzen, optionen(k));
          if (n) SU.toast('Kalender „' + k.titel + '" mit ' + n + ' Terminen gespeichert.');
        }
      });

      var rasterHuelle = SU.el('div');

      function zeichnen() {
        var n = anzahlTermine(k);
        zahlText.textContent = n
          ? n + (n === 1 ? ' Termin' : ' Termine') + ' · ' + k.unter
          : k.unter;
        ladeKnopf.disabled = n === 0;

        rasterHuelle.innerHTML = '';
        if (!n) {
          rasterHuelle.appendChild(SU.el('p', {
            class: 'pkal-leer-hinweis',
            text: 'Keine deiner Pflanzen hat hierfür einen Eintrag.'
          }));
          return;
        }
        rasterHuelle.appendChild(SU.phasenKalender(pflanzen, k.id));
        rasterHuelle.appendChild(SU.phasenKalenderLegende(farbe));
      }

      jahrWahl.addEventListener('change', zeichnen);

      var block = SU.el('section', {
        class: 'karte block pkal-karte',
        style: '--pk-farbe:' + farbe + ';--pk-bg:' + hintergrund
      }, [
        SU.el('div', { class: 'karte-innen' }, [
          SU.el('div', { class: 'pkal-kopf' }, [
            SU.el('div', { class: 'pkal-icon', 'aria-hidden': 'true', text: icon }),
            SU.el('div', { class: 'pkal-titel' }, [
              SU.el('h3', { text: k.titel + (k.zusatz ? ' (Zusatz)' : '') }),
              zahlText
            ]),
            ladeKnopf
          ]),
          rasterHuelle
        ])
      ]);

      zeichnen();
      bloecke.push(block);
    });

    return bloecke;
  }

  /* ---------------- Fruchtfolge ---------------- */

  function fruchtfolge(pflanzen) {
    var familien = {};
    pflanzen.forEach(function (p) {
      (familien[p.familie] = familien[p.familie] || []).push(p);
    });

    var kritisch = Object.keys(familien)
      .filter(function (f) { return familien[f].length >= 2; })
      .sort(function (a, b) { return familien[b].length - familien[a].length; });

    var zehrer = { Starkzehrer: [], Mittelzehrer: [], Schwachzehrer: [] };
    pflanzen.forEach(function (p) { if (zehrer[p.naehrstoffe]) zehrer[p.naehrstoffe].push(p.name); });

    return SU.el('section', { class: 'karte block' }, [
      SU.el('div', { class: 'karte-innen' }, [
        SU.el('h2', { class: 'block-titel', text: 'Fruchtfolge planen' }),
        SU.el('p', { style: 'font-size:.9rem;color:var(--text-muted)' }, [
          'Pflanzen derselben Familie teilen sich Krankheiten und Schädlinge. Baue sie erst nach 3–4 Jahren wieder auf derselben Fläche an – und verteile sie in einem Jahr auf verschiedene Beete.'
        ]),
        kritisch.length
          ? SU.el('div', {}, kritisch.map(function (f) {
              return SU.el('div', { class: 'daten-zeile' }, [
                SU.el('dt', { text: f }),
                SU.el('dd', { text: familien[f].map(function (p) { return p.name; }).join(', ') })
              ]);
            }))
          : SU.el('p', { style: 'font-size:.9rem;color:var(--text-faint)', text: 'Deine Auswahl verteilt sich gut über verschiedene Pflanzenfamilien.' }),
        SU.el('h3', { style: 'font-size:.95rem;margin:20px 0 8px', text: 'Nährstoffbedarf' }),
        SU.el('div', { class: 'merkmal-gitter' }, ['Starkzehrer', 'Mittelzehrer', 'Schwachzehrer'].map(function (z) {
          return SU.el('div', { class: 'merkmal' }, [
            SU.el('div', { class: 'merkmal-label', text: z }),
            SU.el('div', { class: 'merkmal-wert', text: String(zehrer[z].length) }),
            SU.el('div', { style: 'font-size:.79rem;color:var(--text-faint);margin-top:4px', text: zehrer[z].join(', ') || '–' })
          ]);
        })),
        SU.el('p', { style: 'font-size:.83rem;color:var(--text-faint);margin:14px 0 0', text: 'Bewährte Reihenfolge über die Jahre: Starkzehrer → Mittelzehrer → Schwachzehrer → Gründüngung.' })
      ])
    ]);
  }

  allesZeichnen();
};
