# PflanzMich

Ein Anbaukalender für Selbstversorger. 67 klassische Garten- und Küchenpflanzen mit
je einer Karteikarte, einer immer gleich aufgebauten Jahresgrafik, persönlicher
Pflanzenauswahl, individuellem Monatsplan und Kalenderexport.

Die Seite läuft vollständig im Browser. Kein Server, keine Datenbank, kein Konto
bei irgendjemandem.

---

## Starten

**Am einfachsten:** Doppelklick auf `Seite starten.bat`. Das Skript sucht Python
oder Node.js, startet einen lokalen Server auf Port 8123 und öffnet den Browser.

**Von Hand:**

```bash
python -m http.server 8123
```

Danach http://localhost:8123 aufrufen.

**Ohne alles:** `index.html` doppelklicken. Browser verweigern in diesem Fall den
Zugriff auf `data/pflanzen.json`, deshalb greift automatisch die Rückfalldatei
`data/pflanzen-fallback.js` mit denselben Daten.

---

## Die vier Seiten

| Seite | Datei | Inhalt |
|---|---|---|
| Pflanzen | `index.html` | Alle Pflanzen als Karteikarten, mit Suche und Filtern |
| Steckbrief | `pflanze.html?id=tomate` | Eine Pflanze im Detail |
| Monatsplan | `monat.html?m=8` | Was in diesem Monat ansteht – zugeschnitten auf die eigene Auswahl |
| Mein Garten | `garten.html` | Eigene Pflanzen, Jahresübersicht, Kalenderexport |
| Anmeldung | `anmelden.html` | Gartenkonto anlegen oder anmelden |

---

## Die Jahresgrafik

Jede Pflanze bekommt dieselbe Darstellung: vier Zeilen über zwölf Monate, immer in
derselben Reihenfolge und denselben Farben.

| Zeile | Farbe | Bedeutung |
|---|---|---|
| 🏠 Vorziehen | Violett | Anzucht im Haus oder Frühbeet |
| 🌱 Aussaat | Petrol | Direktsaat ins Freiland |
| 🪴 Pflanzen | Bernstein | Jungpflanzen setzen, Knollen legen, Gehölze pflanzen |
| 🧺 Ernte | Rot | Erntezeit |

Die gestrichelte Linie markiert den heutigen Tag. Gezeichnet wird alles von einer
einzigen Funktion in `js/zeitleiste.js` – in drei Größen (`voll`, `mittel`,
`kompakt`), aber immer mit identischem Aufbau.

---

## Anmeldung – was sie ist und was nicht

Konten liegen ausschließlich im `localStorage` des jeweiligen Browsers. Das
Passwort wird mit SHA-256 und einem zufälligen Salz gehasht abgelegt.

Das trennt mehrere Nutzer auf demselben Rechner voneinander. Es ist **kein Schutz
vor jemandem mit Zugriff auf das Gerät** – wer die Entwicklerkonsole öffnet, kommt
an die gespeicherten Daten. Für einen Gartenplaner ist das angemessen; für alles
Vertrauliche wäre es das nicht.

Praktische Folge: Die Auswahl steht nur in dem Browser zur Verfügung, in dem sie
angelegt wurde. Ein Wechsel auf ein anderes Gerät bräuchte einen echten Server.

---

## Die vier Kalender

Unter **Mein Garten** bekommt jede Tätigkeit ihren **eigenen** Kalender – als
grafischen Jahresüberblick auf der Seite und als eigene `.ics`-Datei:

| Kalender | Inhalt | Datei |
|---|---|---|
| 🏠 **Vorsaat** | Anzucht auf der Fensterbank oder im Frühbeet | `pflanzmich-vorsaat-JAHR.ics` |
| 🌱 **Draußen aussäen** | Direktsaat ins Beet | `pflanzmich-aussaat-JAHR.ics` |
| 🪴 **Pflanzen und setzen** | Jungpflanzen, Knollen, Gehölze | `pflanzmich-pflanzung-JAHR.ics` |
| 🧺 **Ernte** | Wann die Ernte üblicherweise beginnt | `pflanzmich-ernte-JAHR.ics` |
| 🌿 **Pflegeaufgaben** | Ausgeizen, Anhäufeln, Auslichten (Zusatz) | `pflanzmich-pflege-JAHR.ics` |

In der Kalender-App lassen sie sich als getrennte Kalender anlegen und einzeln
ein- und ausblenden – im Februar nur die Vorsaat, im Juli nur die Ernte.

**Der grafische Kalender:** Zwölf Monatsfelder in zwei Reihen. Der Monat, in dem
ein Zeitfenster **beginnt**, ist kräftig eingefärbt; die Folgemonate stehen blass
daneben, denn dort ist die Tätigkeit noch möglich, aber nicht mehr der beste
Zeitpunkt. Der aktuelle Monat hat einen farbigen Rahmen.

Jeder Termin ist ganztägig, trägt die wichtigsten Kulturdaten in der Beschreibung
und wahlweise eine Erinnerung (am Tag selbst, 2 Tage oder 1 Woche vorher).

Die Termin-UIDs sind stabil und über die Kalender hinweg eindeutig. Importiert man
dieselbe Datei ein zweites Mal, aktualisiert der Kalender die vorhandenen Termine,
statt sie zu verdoppeln.

Auf der Steckbriefseite einer einzelnen Pflanze gibt es weiterhin einen
gesammelten Export – dort geht es nur um wenige Termine.

---

## Aufbau

```
PflanzMich/
├── index.html, pflanze.html, monat.html, garten.html, anmelden.html
├── Seite starten.bat
├── css/
│   └── style.css              Designsystem, Farben als CSS-Variablen, Hell/Dunkel
├── data/
│   ├── pflanzen.json          Die Datenquelle – hier wird gepflegt
│   └── pflanzen-fallback.js   Automatisch erzeugt, nur für den file://-Fall
├── js/
│   ├── kern.js                Speicher, Anmeldung, Zeitrechnung, Kopfzeile
│   ├── daten.js               Laden der JSON, Monatsauswertung
│   ├── zeitleiste.js          Die SVG-Jahresgrafik
│   ├── bausteine.js           Karteikarte, Merken-Knopf, Hinweiskästen
│   ├── kalender.js            ICS-Erzeugung
│   └── seite-*.js             Je ein Skript pro Seite
└── tools/
    └── fallback-bauen.js      Prüft die Daten und erzeugt die Rückfalldatei
```

---

## Pflanzen ergänzen oder ändern

Alles steht in `data/pflanzen.json`. Ein Datensatz sieht so aus:

```json
{
  "id": "tomate",
  "name": "Tomate",
  "botanisch": "Solanum lycopersicum",
  "emoji": "🍅",
  "kategorie": "Fruchtgemüse",
  "familie": "Nachtschattengewächse",
  "schwierigkeit": 2,
  "mehrjaehrig": false,
  "frosthart": false,
  "kurz": "Ein Satz, der die Pflanze charakterisiert.",
  "zeiten": {
    "vorziehen":  [{ "von": 3,   "bis": 4  }],
    "direktsaat": [],
    "pflanzen":   [{ "von": 5.5, "bis": 6  }],
    "ernte":      [{ "von": 7,   "bis": 10 }]
  },
  "standort": "…", "boden": "…", "wasser": 3, "naehrstoffe": "Starkzehrer",
  "saattiefe": "…", "keimdauer": "…", "keimtemperatur": "…", "lichtkeimer": false,
  "abstand": "…", "kulturdauer": "…", "ertrag": "…", "lagerung": "…", "ernteinfo": "…",
  "nachbarn_gut": ["Basilikum"], "nachbarn_schlecht": ["Kartoffel"],
  "aufgaben": [{ "titel": "Ausgeizen", "von": 6, "bis": 9, "text": "…" }],
  "tipps": ["…"]
}
```

### Zeitangaben

Zeiträume sind Monatszahlen:

- bei `von` ist eine ganze Zahl der **Monatsanfang**, `x.5` die **Monatsmitte**
- bei `bis` ist eine ganze Zahl das **Monatsende**, `x.5` die **Monatsmitte**

`{ "von": 3.5, "bis": 5 }` heißt also: von Mitte März bis Ende Mai.

Zeiträume über den Jahreswechsel werden bei den **Phasen** als zwei Einträge
angegeben, damit die Grafik sauber zeichnet:

```json
"ernte": [{ "von": 10, "bis": 12 }, { "von": 1, "bis": 5 }]
```

Der Januar-Abschnitt wird automatisch als Fortsetzung erkannt: er taucht im
Monatsplan unter „Läuft weiter" auf und erzeugt keinen Kalendertermin am
1. Januar. Bei **Aufgaben** darf der Jahreswechsel dagegen in einem Eintrag
stehen (`{ "von": 11, "bis": 2 }`).

### Nach jeder Änderung

```bash
node tools/fallback-bauen.js
```

Das prüft alle Datensätze auf fehlende Felder und unplausible Zeiträume und
schreibt die Rückfalldatei neu.

---

## Enthaltene Pflanzen

**Fruchtgemüse (8)** Tomate, Paprika, Chili, Aubergine, Gurke, Zucchini, Kürbis, Zuckermais

**Kohlgewächse (9)** Weißkohl, Rotkohl, Wirsing, Blumenkohl, Brokkoli, Rosenkohl, Grünkohl, Kohlrabi, Pak Choi

**Wurzelgemüse (8)** Möhre, Rote Bete, Radieschen, Rettich, Pastinake, Knollensellerie, Schwarzwurzel, Steckrübe

**Zwiebelgewächse (5)** Zwiebel, Knoblauch, Porree, Frühlingszwiebel, Schalotte

**Hülsenfrüchte (5)** Buschbohne, Stangenbohne, Erbse, Zuckererbse, Dicke Bohne

**Blattgemüse und Salate (9)** Kopfsalat, Pflücksalat, Feldsalat, Rucola, Spinat, Mangold, Endivie, Radicchio, Asia-Salat

**Knollen (3)** Kartoffel, Süßkartoffel, Topinambur

**Kräuter (12)** Basilikum, Petersilie, Schnittlauch, Dill, Koriander, Thymian, Rosmarin, Salbei, Oregano, Pfefferminze, Liebstöckel, Bohnenkraut

**Obst und Mehrjähriges (8)** Erdbeere, Rhabarber, Spargel, Himbeere, Johannisbeere, Stachelbeere, Kulturheidelbeere, Brombeere

---

## Zu den Zeitangaben

Alle Termine beziehen sich auf **Deutschland, Klimazone 7–8**. In milden
Weinbaulagen liegt alles etwa zwei Wochen früher, in rauen Mittelgebirgslagen etwa
zwei Wochen später. Der eigene Garten schlägt jede Tabelle – die Daten sind ein
Anhaltspunkt, kein Gesetz.
