/* ============================================================
   Erzeugt data/pflanzen-fallback.js aus data/pflanzen.json.

   Hintergrund: Wird index.html per Doppelklick geöffnet (file://),
   verweigern Browser aus Sicherheitsgründen fetch() auf lokale
   Dateien. Ein <script>-Tag dürfen sie dagegen laden. Die
   Rückfalldatei enthält dieselben Daten, nur als Zuweisung an
   window.PFLANZEN_DATEN.

   Aufruf:  node tools/fallback-bauen.js
   Immer ausführen, nachdem pflanzen.json geändert wurde.
   ============================================================ */

const fs = require('fs');
const path = require('path');

const wurzel = path.join(__dirname, '..');
const quelle = path.join(wurzel, 'data', 'pflanzen.json');
const ziel = path.join(wurzel, 'data', 'pflanzen-fallback.js');

function main() {
  if (!fs.existsSync(quelle)) {
    console.error('Fehlt: ' + quelle);
    process.exit(1);
  }

  const roh = fs.readFileSync(quelle, 'utf8');

  let daten;
  try {
    daten = JSON.parse(roh);
  } catch (e) {
    console.error('pflanzen.json ist kein gültiges JSON: ' + e.message);
    process.exit(1);
  }

  pruefen(daten);

  const inhalt =
    '/* Automatisch erzeugt von tools/fallback-bauen.js – nicht von Hand bearbeiten.\n' +
    '   Quelle: data/pflanzen.json (Stand ' + (daten.stand || '?') + ')\n' +
    '   Wird nur geladen, wenn die Seite ohne Webserver geöffnet wird. */\n' +
    'window.PFLANZEN_DATEN = ' + JSON.stringify(daten) + ';\n';

  fs.writeFileSync(ziel, inhalt, 'utf8');

  const kb = (Buffer.byteLength(inhalt, 'utf8') / 1024).toFixed(1);
  console.log('Geschrieben: data/pflanzen-fallback.js (' + kb + ' KB, ' + daten.pflanzen.length + ' Pflanzen)');
}

/* Prüft die Datensätze auf Vollständigkeit und plausible Zeiträume. */
function pruefen(daten) {
  const pflicht = ['id', 'name', 'botanisch', 'emoji', 'kategorie', 'familie', 'schwierigkeit',
    'kurz', 'zeiten', 'standort', 'boden', 'wasser', 'naehrstoffe', 'saattiefe', 'abstand',
    'kulturdauer', 'ertrag', 'lagerung', 'ernteinfo', 'nachbarn_gut', 'nachbarn_schlecht',
    'aufgaben', 'tipps'];
  const phasen = ['vorziehen', 'direktsaat', 'pflanzen', 'ernte'];

  let fehler = 0;
  const idsGesehen = new Set();

  for (const p of daten.pflanzen) {
    const wo = p.id || '(ohne id)';

    if (idsGesehen.has(p.id)) { melde(wo, 'doppelte id'); }
    idsGesehen.add(p.id);

    for (const f of pflicht) {
      if (!(f in p)) melde(wo, 'Feld fehlt: ' + f);
    }
    for (const ph of phasen) {
      const liste = p.zeiten && p.zeiten[ph];
      if (!Array.isArray(liste)) { melde(wo, 'Phase fehlt: ' + ph); continue; }
      for (const r of liste) {
        if (typeof r.von !== 'number' || typeof r.bis !== 'number') melde(wo, ph + ': von/bis sind keine Zahlen');
        else if (r.von < 1 || r.von > 12.5 || r.bis < 1 || r.bis > 12.5) melde(wo, ph + ': Monat außerhalb 1–12');
        else if (r.bis < r.von) melde(wo, ph + ': bis liegt vor von (Jahreswechsel bitte als zwei Einträge)');
      }
    }
    for (const a of p.aufgaben || []) {
      if (!a.titel || !a.text) melde(wo, 'Aufgabe ohne Titel oder Text');
      if (typeof a.von !== 'number' || typeof a.bis !== 'number') melde(wo, 'Aufgabe "' + a.titel + '" ohne gültigen Zeitraum');
    }
  }

  for (let m = 1; m <= 12; m++) {
    if (!daten.monatsaufgaben || !Array.isArray(daten.monatsaufgaben[String(m)])) {
      melde('monatsaufgaben', 'Monat ' + m + ' fehlt');
    }
  }

  function melde(wo, was) { console.warn('  ! ' + wo + ': ' + was); fehler++; }

  if (fehler) {
    console.warn(fehler + ' Auffälligkeit(en) gefunden – Datei wird trotzdem geschrieben.');
  } else {
    console.log('Prüfung: ' + daten.pflanzen.length + ' Datensätze, keine Auffälligkeiten.');
  }
}

main();
