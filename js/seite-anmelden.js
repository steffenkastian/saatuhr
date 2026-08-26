/* ============================================================
   SaatUhr – Anmeldung
   Konten liegen ausschließlich im localStorage dieses Browsers.
   Das ist kein Schutz vor fremdem Zugriff auf das Gerät, sondern
   trennt mehrere Nutzer am selben Rechner voneinander.
   ============================================================ */

window.SU = window.SU || {};

SU.seiteAnmelden = function () {
  'use strict';

  var inhalt = document.querySelector('[data-inhalt]');
  var wrap = SU.el('div', { class: 'wrap-schmal' });
  inhalt.appendChild(wrap);

  var weiter = SU.param('weiter') || 'garten.html';
  // Nur Ziele innerhalb der eigenen Seite zulassen
  if (/^[a-zA-Z]+:|^\/\//.test(weiter)) weiter = 'garten.html';

  if (SU.istAngemeldet()) {
    var b = SU.aktuellerBenutzer();
    wrap.appendChild(SU.el('div', { style: 'padding:44px 0' }, [
      SU.leerKasten('🌻', 'Du bist bereits angemeldet',
        'Angemeldet als ' + b.name + '.',
        [
          SU.el('a', { class: 'knopf knopf-primaer', href: 'garten.html', text: 'Zu meinem Garten' }),
          SU.el('button', {
            class: 'knopf knopf-still', type: 'button', text: 'Abmelden',
            onclick: function () { SU.abmelden(); location.reload(); }
          })
        ])
    ]));
    return;
  }

  var modus = Object.keys(SU.benutzerListe()).length ? 'anmelden' : 'neu';

  var meldung = SU.el('div', { class: 'meldung', role: 'alert' });
  var nameFeld = SU.el('input', { class: 'eingabe', type: 'text', autocomplete: 'username', placeholder: 'z. B. Steffen', required: 'required' });
  var passFeld = SU.el('input', { class: 'eingabe', type: 'password', autocomplete: 'current-password', placeholder: '••••••••', required: 'required' });
  var passFeld2 = SU.el('input', { class: 'eingabe', type: 'password', autocomplete: 'new-password', placeholder: 'Passwort wiederholen' });
  var wiederholFeld = SU.el('label', { class: 'feld', hidden: 'hidden' }, [
    SU.el('span', { text: 'Passwort wiederholen' }), passFeld2
  ]);
  var absenden = SU.el('button', { class: 'knopf knopf-primaer', type: 'submit', style: 'width:100%' });

  var reiterAn = SU.el('button', { type: 'button', role: 'tab', text: 'Anmelden' });
  var reiterNeu = SU.el('button', { type: 'button', role: 'tab', text: 'Konto anlegen' });
  var untertitel = SU.el('p', { style: 'color:var(--text-muted);margin-top:-6px' });

  function modusSetzen(m) {
    modus = m;
    reiterAn.setAttribute('aria-selected', String(m === 'anmelden'));
    reiterNeu.setAttribute('aria-selected', String(m === 'neu'));
    wiederholFeld.hidden = m !== 'neu';
    passFeld.setAttribute('autocomplete', m === 'neu' ? 'new-password' : 'current-password');
    absenden.textContent = m === 'neu' ? 'Gartenkonto anlegen' : 'Anmelden';
    untertitel.textContent = m === 'neu'
      ? 'Lege ein Konto an, um deine Wunschpflanzen zu speichern und Termine in deinen Kalender zu übernehmen.'
      : 'Melde dich an, um zu deinem Garten und deinem persönlichen Monatsplan zurückzukehren.';
    meldung.textContent = '';
    meldung.className = 'meldung';
  }
  reiterAn.addEventListener('click', function () { modusSetzen('anmelden'); });
  reiterNeu.addEventListener('click', function () { modusSetzen('neu'); });

  var formular = SU.el('form', { novalidate: 'novalidate' }, [
    meldung,
    SU.el('label', { class: 'feld' }, [SU.el('span', { text: 'Name' }), nameFeld]),
    SU.el('label', { class: 'feld' }, [SU.el('span', { text: 'Passwort' }), passFeld]),
    wiederholFeld,
    absenden
  ]);

  formular.addEventListener('submit', function (e) {
    e.preventDefault();
    meldung.textContent = '';
    meldung.className = 'meldung';
    absenden.disabled = true;

    var name = nameFeld.value.trim();
    var pass = passFeld.value;

    var arbeit;
    if (modus === 'neu') {
      if (pass !== passFeld2.value) {
        fehler('Die beiden Passwörter stimmen nicht überein.');
        return;
      }
      arbeit = SU.registrieren(name, pass);
    } else {
      arbeit = SU.anmelden(name, pass);
    }

    arbeit.then(function (b) {
      meldung.className = 'meldung meldung-ok';
      meldung.textContent = 'Willkommen, ' + b.name + '! Es geht gleich weiter …';
      setTimeout(function () { location.href = weiter; }, 700);
    }).catch(function (err) {
      fehler(err.message || 'Das hat nicht geklappt.');
    });

    function fehler(text) {
      meldung.className = 'meldung meldung-fehler';
      meldung.textContent = text;
      absenden.disabled = false;
    }
  });

  wrap.appendChild(SU.el('div', { class: 'karte anmelde-karte' }, [
    SU.el('div', { class: 'karte-innen', style: 'padding:28px' }, [
      SU.el('div', { style: 'text-align:center;margin-bottom:20px' }, [
        SU.el('div', { style: 'font-size:38px;line-height:1', 'aria-hidden': 'true', text: '🌱' }),
        SU.el('h1', { style: 'font-size:1.5rem;margin:10px 0 6px', text: 'Dein Gartenkonto' })
      ]),
      SU.el('div', { class: 'reiter', role: 'tablist' }, [reiterAn, reiterNeu]),
      untertitel,
      formular,
      SU.el('p', {
        class: 'hinweis-text',
        style: 'margin-top:18px;text-align:center',
        text: 'Konto und Auswahl werden nur in diesem Browser gespeichert. Es werden keine Daten an einen Server übertragen – dafür sind sie auf einem anderen Gerät auch nicht verfügbar.'
      })
    ])
  ]));

  modusSetzen(modus);
  nameFeld.focus();
};
