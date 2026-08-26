/* ============================================================
   PflanzMich – Kernmodul
   Speicher, Anmeldung, Zeitrechnung, Kopfzeile, Kleinkram.
   Alles hängt am globalen Objekt PM.
   ============================================================ */

window.PM = window.PM || {};

(function (PM) {
  'use strict';

  /* ---------------- Konstanten ---------------- */

  PM.MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  PM.MONATE_KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun',
    'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  PM.MONATE_BUCHSTABE = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  /* Die vier Phasen. Reihenfolge, Farben und Namen sind auf allen
     Seiten identisch – hier ist die einzige Definition. */
  PM.PHASEN = [
    { id: 'vorziehen',  name: 'Vorziehen im Haus', kurz: 'Vorziehen',  icon: '🏠', farbe: 'var(--ph-vorziehen)',  bg: 'var(--ph-vorziehen-bg)' },
    { id: 'direktsaat', name: 'Aussaat ins Freiland', kurz: 'Aussaat',  icon: '🌱', farbe: 'var(--ph-direktsaat)', bg: 'var(--ph-direktsaat-bg)' },
    { id: 'pflanzen',   name: 'Pflanzen / Setzen', kurz: 'Pflanzen',    icon: '🪴', farbe: 'var(--ph-pflanzen)',   bg: 'var(--ph-pflanzen-bg)' },
    { id: 'ernte',      name: 'Ernte',             kurz: 'Ernte',       icon: '🧺', farbe: 'var(--ph-ernte)',      bg: 'var(--ph-ernte-bg)' }
  ];
  PM.phase = function (id) { return PM.PHASEN.find(function (p) { return p.id === id; }); };

  /* ---------------- Zeitrechnung ----------------
     Datenformat: Monatszahl. Bei "von" ist eine ganze Zahl der
     Monatsanfang, x.5 die Monatsmitte. Bei "bis" ist eine ganze
     Zahl das Monatsende, x.5 die Monatsmitte.
     Intern wird in "Position" gerechnet: 0 = 1. Januar, 12 = 31. Dezember.
  ------------------------------------------------- */

  PM.posVon = function (von) {
    var m = Math.floor(von);
    return (m - 1) + (von % 1 ? 0.5 : 0);
  };
  PM.posBis = function (bis) {
    var m = Math.floor(bis);
    return (bis % 1) ? (m - 0.5) : bis;
  };

  PM.labelVon = function (von) {
    var m = Math.floor(von);
    return (von % 1 ? 'Mitte ' : 'Anfang ') + PM.MONATE[m - 1];
  };
  PM.labelBis = function (bis) {
    var m = Math.floor(bis);
    return (bis % 1 ? 'Mitte ' : 'Ende ') + PM.MONATE[m - 1];
  };
  PM.labelZeitraum = function (r) {
    if (!r) return '';
    if (PM.labelVon(r.von) === PM.labelBis(r.bis)) return PM.labelVon(r.von);
    return PM.labelVon(r.von) + ' – ' + PM.labelBis(r.bis);
  };
  PM.labelZeitraeume = function (liste) {
    if (!liste || !liste.length) return '–';
    return liste.map(PM.labelZeitraum).join(' · ');
  };
  /* Kompakte Fassung für enge Stellen: "Mär – Apr" */
  PM.labelKurz = function (liste) {
    if (!liste || !liste.length) return '–';
    return liste.map(function (r) {
      var a = PM.MONATE_KURZ[Math.floor(r.von) - 1];
      var b = PM.MONATE_KURZ[Math.floor(r.bis) - 1];
      return a === b ? a : a + '–' + b;
    }).join(', ');
  };

  /* Liegt ein Zeitraum (ganz oder teilweise) im Monat m (1–12)?
     Läuft der Zeitraum über den Jahreswechsel (bis liegt vor von,
     z. B. November bis Februar), wird er in zwei Abschnitte zerlegt. */
  PM.imMonat = function (r, m) {
    var a = PM.posVon(r.von), b = PM.posBis(r.bis);
    if (b <= a) return (a < m && 12 > (m - 1)) || (0 < m && b > (m - 1));
    return a < m && b > (m - 1);
  };
  PM.phaseImMonat = function (pflanze, phaseId, m) {
    var liste = (pflanze.zeiten && pflanze.zeiten[phaseId]) || [];
    return liste.some(function (r) { return PM.imMonat(r, m); });
  };

  /* Ein Zeitraum, der am 1. Januar anfängt, ist in aller Regel keine
     neue Handlung, sondern die Fortsetzung aus dem Vorjahr – etwa
     Feldsalat, der ab Oktober gesät und bis Mai geerntet wird.
     Solche Abschnitte lösen weder einen Kalendertermin noch einen
     Eintrag unter "beginnt jetzt" aus. */
  PM.istFortsetzung = function (pflanze, phaseId, r) {
    if (r.von !== 1) return false;
    if (r.bis === 12) return true; // ganzjährig, z. B. immergrüne Kräuter
    var liste = (pflanze.zeiten && pflanze.zeiten[phaseId]) || [];
    return liste.some(function (x) { return x !== r && x.bis === 12; });
  };

  /* Beginnt ein Zeitraum in Monat m? Das ist die eigentliche Handlungsaufforderung. */
  PM.beginntImMonat = function (r, m) {
    var p = PM.posVon(r.von);
    return p >= (m - 1) && p < m;
  };
  PM.phaseBeginntImMonat = function (pflanze, phaseId, m) {
    var liste = (pflanze.zeiten && pflanze.zeiten[phaseId]) || [];
    return liste.some(function (r) {
      return PM.beginntImMonat(r, m) && !PM.istFortsetzung(pflanze, phaseId, r);
    });
  };

  /* Zerlegt einen Zeitraum in zeichenbare Abschnitte auf der Jahresachse.
     Normalfall: ein Abschnitt. Über den Jahreswechsel: zwei. */
  PM.abschnitte = function (r) {
    var a = PM.posVon(r.von), b = PM.posBis(r.bis);
    if (b > a) return [[a, b]];
    return [[a, 12], [0, b]].filter(function (x) { return x[1] > x[0]; });
  };

  /* Datum aus einer Monatszahl – für Kalendereinträge. */
  PM.datumVon = function (von, jahr) {
    var m = Math.floor(von);
    return new Date(jahr, m - 1, von % 1 ? 15 : 1);
  };
  PM.datumBis = function (bis, jahr) {
    var m = Math.floor(bis);
    if (bis % 1) return new Date(jahr, m - 1, 15);
    return new Date(jahr, m, 0); // letzter Tag des Monats
  };

  /* Heutige Position auf der Zeitachse (0–12) */
  PM.heutePos = function () {
    var d = new Date();
    var tage = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getMonth() + (d.getDate() - 1) / tage;
  };
  PM.heutigerMonat = function () { return new Date().getMonth() + 1; };

  /* ---------------- Speicher ---------------- */

  var SCHLUESSEL = {
    benutzer: 'pflanzmich.benutzer',
    sitzung: 'pflanzmich.sitzung',
    thema: 'pflanzmich.thema',
    auswahl: function (name) { return 'pflanzmich.auswahl.' + name; }
  };

  function lesen(k, ersatz) {
    try {
      var s = localStorage.getItem(k);
      return s ? JSON.parse(s) : ersatz;
    } catch (e) { return ersatz; }
  }
  function schreiben(k, wert) {
    try { localStorage.setItem(k, JSON.stringify(wert)); return true; }
    catch (e) { console.warn('Speichern nicht möglich:', e); return false; }
  }

  /* ---------------- Anmeldung ----------------
     Rein lokal im Browser. Kein Server, keine Übertragung.
     Das Passwort wird gehasht abgelegt, ist aber kein echter
     Zugriffsschutz – es trennt nur mehrere Nutzer am selben Gerät.
  ------------------------------------------------- */

  function zufallsSalz() {
    var a = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function einfacherHash(text) {
    // Rückfallebene, falls crypto.subtle nicht verfügbar ist (z. B. altes file://)
    var h1 = 0x811c9dc5, h2 = 0x1000193;
    for (var i = 0; i < text.length; i++) {
      h1 ^= text.charCodeAt(i); h1 = (h1 * 0x01000193) >>> 0;
      h2 = ((h2 << 5) - h2 + text.charCodeAt(i)) >>> 0;
    }
    return 'e' + h1.toString(16) + h2.toString(16);
  }

  PM.hashen = function (passwort, salz) {
    var text = salz + '::' + passwort;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
        .then(function (buf) {
          return Array.from(new Uint8Array(buf))
            .map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
        })
        .catch(function () { return einfacherHash(text); });
    }
    return Promise.resolve(einfacherHash(text));
  };

  PM.benutzerListe = function () { return lesen(SCHLUESSEL.benutzer, {}); };

  PM.registrieren = function (name, passwort) {
    name = (name || '').trim();
    if (name.length < 2) return Promise.reject(new Error('Bitte einen Namen mit mindestens 2 Zeichen wählen.'));
    if (name.length > 40) return Promise.reject(new Error('Der Name ist zu lang (höchstens 40 Zeichen).'));
    if ((passwort || '').length < 4) return Promise.reject(new Error('Das Passwort braucht mindestens 4 Zeichen.'));
    var alle = PM.benutzerListe();
    var schluessel = name.toLowerCase();
    if (alle[schluessel]) return Promise.reject(new Error('Diesen Namen gibt es auf diesem Gerät schon. Bitte anmelden oder einen anderen Namen wählen.'));
    var salz = zufallsSalz();
    return PM.hashen(passwort, salz).then(function (hash) {
      alle[schluessel] = { name: name, salz: salz, hash: hash, erstellt: new Date().toISOString() };
      schreiben(SCHLUESSEL.benutzer, alle);
      schreiben(SCHLUESSEL.sitzung, schluessel);
      return alle[schluessel];
    });
  };

  PM.anmelden = function (name, passwort) {
    var schluessel = (name || '').trim().toLowerCase();
    var alle = PM.benutzerListe();
    var b = alle[schluessel];
    if (!b) return Promise.reject(new Error('Diesen Namen gibt es auf diesem Gerät nicht. Lege zuerst ein Gartenkonto an.'));
    return PM.hashen(passwort, b.salz).then(function (hash) {
      if (hash !== b.hash) throw new Error('Das Passwort stimmt nicht.');
      schreiben(SCHLUESSEL.sitzung, schluessel);
      return b;
    });
  };

  PM.abmelden = function () {
    try { localStorage.removeItem(SCHLUESSEL.sitzung); } catch (e) {}
  };

  PM.aktuellerBenutzer = function () {
    var s = lesen(SCHLUESSEL.sitzung, null);
    if (!s) return null;
    return PM.benutzerListe()[s] || null;
  };
  PM.istAngemeldet = function () { return !!PM.aktuellerBenutzer(); };

  /* ---------------- Pflanzenauswahl ----------------
     Struktur: { pflanzenId: { menge: 3, notiz: '', seit: '2026-08-26' } }
  ------------------------------------------------- */

  function sitzungsSchluessel() {
    return lesen(SCHLUESSEL.sitzung, null);
  }

  PM.auswahl = function () {
    var s = sitzungsSchluessel();
    if (!s) return {};
    return lesen(SCHLUESSEL.auswahl(s), {});
  };

  PM.auswahlIds = function () { return Object.keys(PM.auswahl()); };

  PM.istAusgewaehlt = function (id) {
    return Object.prototype.hasOwnProperty.call(PM.auswahl(), id);
  };

  PM.auswahlSetzen = function (id, eintrag) {
    var s = sitzungsSchluessel();
    if (!s) return false;
    var a = PM.auswahl();
    a[id] = Object.assign({ menge: 1, notiz: '', seit: new Date().toISOString().slice(0, 10) }, a[id] || {}, eintrag || {});
    schreiben(SCHLUESSEL.auswahl(s), a);
    PM.melden('auswahl-geaendert');
    return true;
  };

  PM.auswahlEntfernen = function (id) {
    var s = sitzungsSchluessel();
    if (!s) return false;
    var a = PM.auswahl();
    delete a[id];
    schreiben(SCHLUESSEL.auswahl(s), a);
    PM.melden('auswahl-geaendert');
    return true;
  };

  /* Gibt zurück, ob die Pflanze danach ausgewählt ist. */
  PM.auswahlUmschalten = function (id) {
    if (!PM.istAngemeldet()) return null;
    if (PM.istAusgewaehlt(id)) { PM.auswahlEntfernen(id); return false; }
    PM.auswahlSetzen(id, {});
    return true;
  };

  /* ---------------- Ereignisse ---------------- */

  var horcher = {};
  PM.horchen = function (name, fn) { (horcher[name] = horcher[name] || []).push(fn); };
  PM.melden = function (name, daten) {
    (horcher[name] || []).forEach(function (fn) { try { fn(daten); } catch (e) { console.error(e); } });
  };

  /* ---------------- Darstellung ---------------- */

  PM.thema = {
    lesen: function () {
      var t = lesen(SCHLUESSEL.thema, null);
      if (t) return t;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell';
    },
    setzen: function (t) {
      schreiben(SCHLUESSEL.thema, t);
      document.documentElement.setAttribute('data-theme', t === 'dunkel' ? 'dark' : 'light');
      var k = document.querySelector('[data-thema-knopf]');
      if (k) {
        k.textContent = t === 'dunkel' ? '☀️' : '🌙';
        k.setAttribute('aria-label', t === 'dunkel' ? 'Zur hellen Ansicht wechseln' : 'Zur dunklen Ansicht wechseln');
      }
    },
    umschalten: function () {
      PM.thema.setzen(PM.thema.lesen() === 'dunkel' ? 'hell' : 'dunkel');
    }
  };
  // Thema so früh wie möglich setzen, damit es nicht flackert
  document.documentElement.setAttribute('data-theme', PM.thema.lesen() === 'dunkel' ? 'dark' : 'light');

  /* ---------------- Hilfsmittel ---------------- */

  PM.el = function (tag, attr, kinder) {
    var e = document.createElement(tag);
    if (attr) Object.keys(attr).forEach(function (k) {
      if (k === 'class') e.className = attr[k];
      else if (k === 'text') e.textContent = attr[k];
      else if (k === 'html') e.innerHTML = attr[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attr[k]);
      else if (attr[k] !== null && attr[k] !== undefined && attr[k] !== false) e.setAttribute(k, attr[k]);
    });
    (kinder || []).forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
    });
    return e;
  };

  PM.escape = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  PM.param = function (name) {
    return new URLSearchParams(location.search).get(name);
  };

  var toastZeit;
  PM.toast = function (text, dauer) {
    var t = document.querySelector('.toast');
    if (!t) { t = PM.el('div', { class: 'toast', role: 'status' }); document.body.appendChild(t); }
    t.textContent = text;
    t.classList.add('sichtbar');
    clearTimeout(toastZeit);
    toastZeit = setTimeout(function () { t.classList.remove('sichtbar'); }, dauer || 2600);
  };

  PM.dateiSpeichern = function (dateiname, inhalt, typ) {
    var blob = new Blob(['﻿' + inhalt], { type: (typ || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = PM.el('a', { href: url, download: dateiname });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
  };

  /* ---------------- Kopfzeile ---------------- */

  PM.kopfAufbauen = function (aktiveSeite) {
    var kopf = document.querySelector('[data-kopf]');
    if (!kopf) return;
    var benutzer = PM.aktuellerBenutzer();
    var anzahl = PM.auswahlIds().length;

    var seiten = [
      { id: 'index', href: 'index.html', text: 'Pflanzen' },
      { id: 'monat', href: 'monat.html', text: 'Monatsplan' },
      { id: 'garten', href: 'garten.html', text: 'Mein Garten' }
    ];

    var nav = PM.el('nav', { class: 'nav', id: 'hauptnavi', 'aria-label': 'Hauptnavigation' },
      seiten.map(function (s) {
        var a = PM.el('a', { href: s.href, class: s.id === aktiveSeite ? 'aktiv' : '' }, [s.text]);
        if (s.id === 'garten' && anzahl > 0) {
          a.appendChild(PM.el('span', { class: 'nav-zahl', text: String(anzahl) }));
        }
        return a;
      }).concat([
        benutzer
          ? PM.el('a', {
              href: '#', onclick: function (e) {
                e.preventDefault();
                PM.abmelden();
                PM.toast('Abgemeldet. Bis bald im Beet!');
                setTimeout(function () { location.href = 'index.html'; }, 700);
              }
            }, ['Abmelden'])
          : PM.el('a', { href: 'anmelden.html', class: aktiveSeite === 'anmelden' ? 'aktiv' : '' }, ['Anmelden'])
      ])
    );

    var werkzeuge = PM.el('div', { class: 'kopf-werkzeuge' }, [
      PM.el('button', {
        class: 'knopf knopf-still knopf-icon', 'data-thema-knopf': '', type: 'button',
        title: 'Helle oder dunkle Ansicht', onclick: PM.thema.umschalten
      }, [PM.thema.lesen() === 'dunkel' ? '☀️' : '🌙'])
    ]);

    var menue = PM.el('button', {
      class: 'knopf knopf-still knopf-icon menue-knopf', type: 'button',
      'aria-label': 'Menü', 'aria-expanded': 'false', 'aria-controls': 'hauptnavi',
      onclick: function () {
        var offen = !nav.hidden;
        nav.hidden = offen;
        menue.setAttribute('aria-expanded', String(!offen));
      }
    }, ['☰']);

    kopf.innerHTML = '';
    kopf.appendChild(PM.el('div', { class: 'kopf-inner' }, [
      PM.el('a', { class: 'marke', href: 'index.html' }, [
        PM.el('span', { class: 'marke-logo', 'aria-hidden': 'true', text: '🌱' }),
        PM.el('span', { html: 'Pflanz<em>Mich</em>' })
      ]),
      menue, nav, werkzeuge
    ]));

    // Auf schmalen Fenstern beginnt das Menü geschlossen
    function anpassen() {
      if (window.matchMedia('(max-width: 780px)').matches) { nav.hidden = true; menue.setAttribute('aria-expanded', 'false'); }
      else nav.hidden = false;
    }
    anpassen();
    window.addEventListener('resize', anpassen);
  };

  PM.fussAufbauen = function () {
    var f = document.querySelector('[data-fuss]');
    if (!f) return;
    f.innerHTML = '';
    f.appendChild(PM.el('div', { class: 'fuss-inner' }, [
      PM.el('span', { html: '<strong>PflanzMich</strong> · Anbaukalender für Selbstversorger' }),
      PM.el('span', { class: 'fuss-rechts', text: 'Zeitangaben für Deutschland, Klimazone 7–8. Alle Daten bleiben in diesem Browser.' })
    ]));
  };

  /* Klick auf ein Merken-Symbol – überall gleiches Verhalten. */
  PM.merkenBehandeln = function (id, knopf) {
    if (!PM.istAngemeldet()) {
      PM.toast('Dafür brauchst du ein Gartenkonto – wird gleich geöffnet.');
      setTimeout(function () {
        location.href = 'anmelden.html?weiter=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
      }, 1100);
      return;
    }
    var jetztDrin = PM.auswahlUmschalten(id);
    if (knopf) {
      knopf.setAttribute('aria-pressed', String(jetztDrin));
      knopf.textContent = jetztDrin ? '✓' : '+';
      knopf.title = jetztDrin ? 'Aus meinem Garten entfernen' : 'Zu meinem Garten hinzufügen';
    }
    PM.toast(jetztDrin ? 'Zu deinem Garten hinzugefügt.' : 'Aus deinem Garten entfernt.');
  };

  /* Zahl der Merkliste in der Kopfzeile aktuell halten */
  PM.horchen('auswahl-geaendert', function () {
    var a = document.querySelector('.nav a[href="garten.html"]');
    if (!a) return;
    var anzahl = PM.auswahlIds().length;
    var z = a.querySelector('.nav-zahl');
    if (anzahl > 0) {
      if (!z) { z = PM.el('span', { class: 'nav-zahl' }); a.appendChild(z); }
      z.textContent = String(anzahl);
    } else if (z) { z.remove(); }
  });

})(window.PM);
