/* ============================================================
   PflanzMich – Zeitleiste
   Eine einzige Funktion zeichnet den Jahresverlauf jeder Pflanze.
   Dadurch sieht die Darstellung auf der Übersicht, der Steckbrief-
   seite, im Monatsplan und in "Mein Garten" immer gleich aus:
   dieselben vier Zeilen, dieselbe Reihenfolge, dieselben Farben.
   ============================================================ */

window.PM = window.PM || {};

(function (PM) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function sv(tag, attr) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attr || {}).forEach(function (k) { e.setAttribute(k, attr[k]); });
    return e;
  }

  /* Die viewBox-Breite bestimmt, wie stark die Grafik im Container
     skaliert wird – und damit, wie groß die Schrift am Ende wirkt.
     Kleine Container bekommen deshalb eine schmalere viewBox. */
  var MASSE = {
    voll:    { breite: 640, links: 92, rechts: 10, oben: 22, zeile: 27, balken: 17, radius: 5,   monatText: 11,   zeilenText: 11, buchstaben: false },
    mittel:  { breite: 460, links: 62, rechts: 8,  oben: 19, zeile: 20, balken: 13, radius: 4,   monatText: 10.5, zeilenText: 10, buchstaben: false },
    kompakt: { breite: 320, links: 0,  rechts: 0,  oben: 15, zeile: 10, balken: 7,  radius: 2.5, monatText: 10.5, zeilenText: 0,  buchstaben: true }
  };

  /* Baut die Textbeschreibung, die Screenreader vorlesen. */
  function beschreibung(pflanze) {
    var teile = [pflanze.name + ' – Jahresverlauf.'];
    PM.PHASEN.forEach(function (ph) {
      var liste = (pflanze.zeiten && pflanze.zeiten[ph.id]) || [];
      if (liste.length) teile.push(ph.name + ': ' + PM.labelZeitraeume(liste) + '.');
    });
    return teile.join(' ');
  }

  /**
   * Zeichnet die Zeitleiste einer Pflanze.
   * @param {Object} pflanze  Datensatz aus pflanzen.json
   * @param {Object} opt      { groesse: 'voll'|'mittel'|'kompakt', heute: bool, phasen: [ids] }
   * @returns {SVGElement}
   */
  PM.zeitleiste = function (pflanze, opt) {
    opt = opt || {};
    var m = MASSE[opt.groesse || 'voll'] || MASSE.voll;
    var phasen = PM.PHASEN.filter(function (p) {
      return !opt.phasen || opt.phasen.indexOf(p.id) !== -1;
    });

    var innen = m.breite - m.links - m.rechts;
    var spalte = innen / 12;
    var hoehe = m.oben + phasen.length * m.zeile + 4;

    var svg = sv('svg', {
      class: 'zeitleiste',
      viewBox: '0 0 ' + m.breite + ' ' + hoehe,
      role: 'img',
      'aria-label': beschreibung(pflanze),
      preserveAspectRatio: 'xMidYMid meet'
    });
    svg.style.height = 'auto';

    function x(pos) { return m.links + pos * spalte; }

    /* --- Hintergrundspuren je Zeile --- */
    phasen.forEach(function (ph, i) {
      var y = m.oben + i * m.zeile + (m.zeile - m.balken) / 2;
      svg.appendChild(sv('rect', {
        class: 'zl-spur', x: m.links, y: y, width: innen, height: m.balken, rx: m.radius
      }));
    });

    /* --- Monatsraster --- */
    for (var i = 0; i <= 12; i++) {
      svg.appendChild(sv('line', {
        class: i % 3 === 0 ? 'zl-monat-linie-quartal' : 'zl-monat-linie',
        x1: x(i), x2: x(i),
        y1: m.oben - 4, y2: hoehe - 4
      }));
    }

    /* --- Monatsbeschriftung --- */
    for (var mo = 0; mo < 12; mo++) {
      var t = sv('text', {
        class: 'zl-monat-text',
        x: x(mo + 0.5), y: m.oben - 8,
        style: 'font-size:' + m.monatText + 'px'
      });
      t.textContent = m.buchstaben ? PM.MONATE_BUCHSTABE[mo] : PM.MONATE_KURZ[mo];
      svg.appendChild(t);
    }

    /* --- Zeilentitel --- */
    if (m.zeilenText) {
      phasen.forEach(function (ph, i) {
        var y = m.oben + i * m.zeile + m.zeile / 2 + 3.5;
        var t = sv('text', {
          class: 'zl-zeilen-text', x: 0, y: y,
          style: 'font-size:' + m.zeilenText + 'px'
        });
        t.textContent = (m.links >= 90 ? ph.icon + '  ' : '') + ph.kurz;
        svg.appendChild(t);
      });
    }

    /* --- Balken --- */
    phasen.forEach(function (ph, i) {
      var y = m.oben + i * m.zeile + (m.zeile - m.balken) / 2;
      var liste = (pflanze.zeiten && pflanze.zeiten[ph.id]) || [];
      liste.forEach(function (r) {
        PM.abschnitte(r).forEach(function (ab) {
          var rect = sv('rect', {
            class: 'zl-balken',
            x: x(ab[0]), y: y,
            width: Math.max((ab[1] - ab[0]) * spalte, 4),
            height: m.balken, rx: m.radius,
            fill: ph.farbe
          });
          var titel = sv('title');
          titel.textContent = ph.name + ': ' + PM.labelZeitraum(r);
          rect.appendChild(titel);
          svg.appendChild(rect);
        });
      });
    });

    /* --- Heute-Markierung --- */
    if (opt.heute !== false) {
      var hp = PM.heutePos();
      svg.appendChild(sv('line', {
        class: 'zl-heute', x1: x(hp), x2: x(hp), y1: m.oben - 6, y2: hoehe - 3
      }));
      svg.appendChild(sv('circle', {
        class: 'zl-heute-punkt', cx: x(hp), cy: m.oben - 7, r: 2.6
      }));
    }

    return svg;
  };

  /**
   * Legende zur Zeitleiste. Wird überall dort gesetzt, wo Platz ist.
   * @param {Object} opt { heute: bool }
   */
  PM.zeitleisteLegende = function (opt) {
    opt = opt || {};
    var kinder = PM.PHASEN.map(function (ph) {
      return PM.el('span', { class: 'legende-eintrag' }, [
        PM.el('span', { class: 'legende-punkt', style: 'background:' + ph.farbe }),
        ph.name
      ]);
    });
    if (opt.heute !== false) {
      kinder.push(PM.el('span', { class: 'legende-eintrag' }, [
        PM.el('span', {
          class: 'legende-punkt',
          style: 'background:transparent;border-left:2.5px dashed var(--erde);border-radius:0;width:3px'
        }),
        'heute'
      ]));
    }
    return PM.el('div', { class: 'legende' }, kinder);
  };

  /**
   * Zeitleiste eines ganzen Beets: eine Zeile je Pflanze, in der
   * jede Phase als Balken übereinanderliegt. Für "Mein Garten".
   */
  PM.beetLeiste = function (pflanzen, opt) {
    opt = opt || {};
    var links = 132, rechts = 10, oben = 22, zeile = 22, balken = 5, luecke = 1;
    var breite = 760;
    var innen = breite - links - rechts;
    var spalte = innen / 12;
    var hoehe = oben + pflanzen.length * zeile + 6;

    var svg = sv('svg', {
      class: 'zeitleiste',
      viewBox: '0 0 ' + breite + ' ' + hoehe,
      role: 'img',
      'aria-label': 'Jahresverlauf aller ausgewählten Pflanzen',
      preserveAspectRatio: 'xMidYMid meet'
    });

    function x(pos) { return links + pos * spalte; }

    for (var i = 0; i <= 12; i++) {
      svg.appendChild(sv('line', {
        class: i % 3 === 0 ? 'zl-monat-linie-quartal' : 'zl-monat-linie',
        x1: x(i), x2: x(i), y1: oben - 4, y2: hoehe - 4
      }));
    }
    for (var mo = 0; mo < 12; mo++) {
      var t = sv('text', { class: 'zl-monat-text', x: x(mo + 0.5), y: oben - 8 });
      t.textContent = PM.MONATE_KURZ[mo];
      svg.appendChild(t);
    }

    pflanzen.forEach(function (p, zi) {
      var yBasis = oben + zi * zeile + 3;

      svg.appendChild(sv('rect', {
        class: 'zl-spur', x: links, y: yBasis, width: innen,
        height: PM.PHASEN.length * (balken + luecke) - luecke, rx: 3
      }));

      var name = sv('text', { class: 'zl-zeilen-text', x: 0, y: yBasis + 12 });
      name.textContent = (p.emoji ? p.emoji + ' ' : '') + p.name;
      svg.appendChild(name);

      PM.PHASEN.forEach(function (ph, pi) {
        var y = yBasis + pi * (balken + luecke);
        ((p.zeiten && p.zeiten[ph.id]) || []).forEach(function (r) {
          PM.abschnitte(r).forEach(function (ab) {
            var rect = sv('rect', {
              class: 'zl-balken', x: x(ab[0]), y: y,
              width: Math.max((ab[1] - ab[0]) * spalte, 3), height: balken, rx: 2,
              fill: ph.farbe
            });
            var titel = sv('title');
            titel.textContent = p.name + ' – ' + ph.name + ': ' + PM.labelZeitraum(r);
            rect.appendChild(titel);
            svg.appendChild(rect);
          });
        });
      });
    });

    var hp = PM.heutePos();
    svg.appendChild(sv('line', { class: 'zl-heute', x1: x(hp), x2: x(hp), y1: oben - 6, y2: hoehe - 4 }));
    svg.appendChild(sv('circle', { class: 'zl-heute-punkt', cx: x(hp), cy: oben - 7, r: 2.6 }));

    return svg;
  };

})(window.PM);
