/* ============================================================
   PflanzMich – Startseite: alle Pflanzen mit Suche und Filter
   ============================================================ */

window.PM = window.PM || {};

PM.seiteIndex = function (daten) {
  'use strict';

  var zustand = {
    suche: '',
    kategorie: 'alle',
    phase: 'alle',
    monat: PM.heutigerMonat(),
    nurMeine: false,
    sortierung: 'name'
  };

  var raster = document.getElementById('raster');
  var trefferZahl = document.getElementById('treffer-zahl');

  /* ---------- Hero-Zahlen ---------- */
  (function () {
    var m = PM.heutigerMonat();
    var saatJetzt = daten.pflanzen.filter(function (p) {
      return PM.phaseImMonat(p, 'direktsaat', m) || PM.phaseImMonat(p, 'vorziehen', m);
    }).length;
    var ernteJetzt = daten.pflanzen.filter(function (p) { return PM.phaseImMonat(p, 'ernte', m); }).length;

    var ziel = document.getElementById('hero-zahlen');
    if (!ziel) return;
    [
      [daten.pflanzen.length, 'Pflanzen im Verzeichnis'],
      [saatJetzt, 'kannst du im ' + PM.MONATE[m - 1] + ' säen'],
      [ernteJetzt, 'stehen jetzt zur Ernte']
    ].forEach(function (z) {
      ziel.appendChild(PM.el('div', { class: 'hero-zahl' }, [
        PM.el('b', { text: String(z[0]) }),
        PM.el('span', { text: z[1] })
      ]));
    });
  })();

  /* ---------- Filterleiste ---------- */
  var filterInner = document.getElementById('filter-inner');

  var suchFeld = PM.el('input', {
    class: 'eingabe filter-such', type: 'search',
    placeholder: 'Pflanze suchen – Name oder Stichwort …',
    'aria-label': 'Pflanze suchen'
  });
  suchFeld.addEventListener('input', function () {
    zustand.suche = suchFeld.value.trim().toLowerCase();
    zeichnen();
  });
  filterInner.appendChild(suchFeld);

  var kategoriePillen = PM.el('div', { class: 'pillen' },
    [{ id: 'alle', text: 'Alle' }].concat(daten.kategorien.map(function (k) { return { id: k, text: k }; }))
      .map(function (k) {
        var b = PM.el('button', {
          class: 'pille', type: 'button', 'aria-pressed': String(zustand.kategorie === k.id), text: k.text
        });
        b.addEventListener('click', function () {
          zustand.kategorie = k.id;
          kategoriePillen.querySelectorAll('.pille').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          zeichnen();
        });
        return b;
      })
  );
  filterInner.appendChild(kategoriePillen);

  var phaseWahl = PM.el('select', { class: 'eingabe', 'aria-label': 'Nach Tätigkeit im Monat filtern' }, [
    PM.el('option', { value: 'alle', text: 'Ganzes Jahr' })
  ].concat(PM.PHASEN.map(function (ph) {
    return PM.el('option', { value: ph.id, text: ph.icon + ' ' + ph.name });
  })));
  phaseWahl.style.maxWidth = '215px';
  phaseWahl.addEventListener('change', function () { zustand.phase = phaseWahl.value; monatWahl.disabled = zustand.phase === 'alle'; zeichnen(); });

  var monatWahl = PM.el('select', { class: 'eingabe', 'aria-label': 'Monat wählen', disabled: 'disabled' },
    PM.MONATE.map(function (m, i) {
      return PM.el('option', { value: String(i + 1), text: 'im ' + m, selected: (i + 1) === zustand.monat ? 'selected' : null });
    })
  );
  monatWahl.style.maxWidth = '150px';
  monatWahl.addEventListener('change', function () { zustand.monat = Number(monatWahl.value); zeichnen(); });

  filterInner.appendChild(phaseWahl);
  filterInner.appendChild(monatWahl);

  if (PM.istAngemeldet()) {
    var meinePille = PM.el('button', { class: 'pille', type: 'button', 'aria-pressed': 'false', text: '🌱 Nur meine Pflanzen' });
    meinePille.addEventListener('click', function () {
      zustand.nurMeine = !zustand.nurMeine;
      meinePille.setAttribute('aria-pressed', String(zustand.nurMeine));
      zeichnen();
    });
    filterInner.appendChild(meinePille);
  }

  trefferZahl = PM.el('span', { class: 'treffer-zahl', id: 'treffer-zahl', 'aria-live': 'polite' });
  filterInner.appendChild(trefferZahl);

  /* ---------- Filtern und zeichnen ---------- */

  function passt(p) {
    if (zustand.kategorie !== 'alle' && p.kategorie !== zustand.kategorie) return false;
    if (zustand.nurMeine && !PM.istAusgewaehlt(p.id)) return false;

    if (zustand.phase !== 'alle' && !PM.phaseImMonat(p, zustand.phase, zustand.monat)) return false;

    if (zustand.suche) {
      var heuhaufen = [
        p.name, p.botanisch, p.kategorie, p.familie, p.kurz,
        p.standort, p.naehrstoffe, (p.tipps || []).join(' '),
        (p.nachbarn_gut || []).join(' ')
      ].join(' ').toLowerCase();
      if (heuhaufen.indexOf(zustand.suche) === -1) return false;
    }
    return true;
  }

  function zeichnen() {
    var liste = daten.pflanzen.filter(passt);

    if (zustand.sortierung === 'name') {
      liste.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
    }

    raster.innerHTML = '';

    if (!liste.length) {
      raster.appendChild(PM.leerKasten('🔍', 'Nichts gefunden',
        'Für diese Kombination aus Suche und Filtern gibt es keine Pflanze. Setze die Filter zurück oder versuche einen anderen Begriff.',
        [PM.el('button', {
          class: 'knopf knopf-primaer', type: 'button', text: 'Filter zurücksetzen',
          onclick: function () {
            zustand.suche = ''; zustand.kategorie = 'alle'; zustand.phase = 'alle'; zustand.nurMeine = false;
            suchFeld.value = ''; phaseWahl.value = 'alle'; monatWahl.disabled = true;
            kategoriePillen.querySelectorAll('.pille').forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === 0)); });
            filterInner.querySelectorAll('.pille[aria-pressed]').forEach(function (x) {
              if (x.textContent.indexOf('Nur meine') === 0 || x.textContent.indexOf('🌱 Nur meine') === 0) x.setAttribute('aria-pressed', 'false');
            });
            zeichnen();
          }
        })]
      ));
      raster.style.display = 'block';
    } else {
      raster.style.display = '';
      var teil = document.createDocumentFragment();
      liste.forEach(function (p) {
        var zusatz = null;
        if (zustand.phase !== 'alle') {
          var ph = PM.phase(zustand.phase);
          var zeitraum = (p.zeiten[zustand.phase] || []).filter(function (r) { return PM.imMonat(r, zustand.monat); })[0];
          if (zeitraum) {
            zusatz = PM.el('span', {
              class: 'chip chip-' + ph.id,
              text: ph.icon + ' ' + PM.labelZeitraum(zeitraum)
            });
          }
        }
        teil.appendChild(PM.pflanzenKarte(p, { zusatzChip: zusatz }));
      });
      raster.appendChild(teil);
    }

    var text = liste.length + (liste.length === 1 ? ' Pflanze' : ' Pflanzen');
    if (zustand.phase !== 'alle') {
      text += ' · ' + PM.phase(zustand.phase).kurz + ' im ' + PM.MONATE[zustand.monat - 1];
    }
    trefferZahl.textContent = text;
  }

  /* Legende einmal unter die Filterleiste */
  var legendeZiel = document.getElementById('legende');
  if (legendeZiel) legendeZiel.appendChild(PM.zeitleisteLegende());

  zeichnen();

  /* Nach Änderungen an der Auswahl die Merken-Knöpfe neu setzen */
  PM.horchen('auswahl-geaendert', function () {
    if (zustand.nurMeine) zeichnen();
  });
};
