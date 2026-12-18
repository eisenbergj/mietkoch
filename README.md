# Teigtraum – Website

Responsive Website für **Teigtraum Pizza Catering** (Tübingen & Umgebung) aus HTML, CSS und Vanilla JavaScript – mit sauberer Ordnerstruktur, automatisiertem Linting, Formatting, HTML-Validierung, GitHub Actions CI und Playwright-End-to-End-Tests.

## Projektstruktur

```text
Website_TTT/
├── .github/workflows/
│   └── ci.yml                  # Automatisierte Qualitätsprüfung (Format, Lint, E2E)
├── assets/
│   ├── css/
│   │   └── styles.css          # Globales Stylesheet & Responsive Layout
│   ├── images/                 # Web-optimierte Bilder & Logo
│   └── js/
│       └── script.js           # Jahreszahl, Datumsminimum & mailto-Anfrageformular
├── pages/
│   ├── ablauf.html             # Ablauf, Ausstattung & FAQ
│   ├── datenschutz.html        # Datenschutzerklärung
│   ├── impressum.html          # Anbieterangaben (§ 5 DDG / § 18 MStV)
│   ├── pizza.html              # Pizza-Auswahl
│   └── ueber-jan.html          # Vorstellung von Jan
├── raw-assets/                 # Lokale Rohfotos & Screenshots (nicht im Git-Repo)
├── tests/
│   └── site.test.mjs           # Playwright-Tests (Viewports, Links, Assets, Formular)
├── index.html                  # Startseite
├── package.json                # npm-Skripte & Dev-Dependencies
└── README.md
```

## Lokale Entwicklung & Qualitätssicherung

Voraussetzung: Node.js (getestet mit Node 24).

```bash
# Abhängigkeiten installieren
npm install

# Lokalen Entwicklungsserver starten (http://localhost:4173)
npm run dev

# Formatierung prüfen / anwenden
npm run format:check
npm run format

# HTML, CSS und JS linten
npm run lint

# Browser-E2E-Tests über Desktop & Mobile ausführen
npm test

# Komplette Qualitätsprüfung (Format + Lint + Test)
npm run check
```

> Hinweis für Windows ohne lokalen Playwright-Chromium-Download: Wenn Chrome installiert ist, nutzt `tests/site.test.mjs` automatisch `C:\Program Files\Google\Chrome\Application\chrome.exe`. Optional kann `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` vor `npm install` gesetzt werden.

---

## Inhaltlich noch zu prüfen & nächste TODOs

### 1. Inhalte & Branding (vor Livegang)

- **Instagram-Profil verlinken:** Alle Footer-Links zeigen aktuell auf `https://www.instagram.com/` und müssen auf Jans echtes Instagram-Profil geändert werden.
- **Gästezahl:** Startseite und Ablauf nennen ein Catering ab etwa 25 Personen.
- **Ablauf & Technik:** Bis zu 500 °C, ca. 3 Minuten Backzeit, Ofenmodell Tentation E Max, 230 V / 3 kW, Waschbecken, Stellfläche und Regenlösung mit den tatsächlichen Anforderungen abgleichen.
- **Pizza-Menü & Fotos:** Zutaten und vegane Alternativen bestätigen; `assets/images/pizza-margherita.jpg` liegt bereits im Bilderordner, ist aber noch keiner Karte auf `pages/pizza.html` zugewiesen.
- **Preis & Einsatzgebiet:** „Ab 9 € pro Pizza“ und „Tübingen & Umgebung“ sind eingetragen; Anfahrtsradius, Mindestumsatz, Pakete und Portionskalkulation festlegen.
- **Rückmeldezeit:** Eine Zusage (z. B. Antwort innerhalb von 24 Stunden) erst ergänzen, wenn sie zuverlässig eingehalten werden kann.

### 2. Rechtliches & Datenschutz

- Prüfen, ob **Jan und Lisa Eisenberg** beide als Verantwortliche auftreten sollen (`pages/impressum.html` und `pages/datenschutz.html`).
- Prüfen, ob der Hoster tatsächlich **SpeedIT Solutions** ist, und Angaben zu Server-Logs, Speicherort, Speicherdauer und Auftragsverarbeitung (AVV) abgleichen.
- Aufbewahrungs- und Löschpraxis für eingehende Anfrage-E-Mails dokumentieren.
- Impressum (§ 5 DDG / § 18 MStV) und Datenschutzerklärung vor Livegang juristisch prüfen lassen.

### 3. Technik, SEO & Performance

- **Domain & SEO:** Sobald die finale Domain feststeht, `canonical`-Tags, `og:url`, `og:image`, `sitemap.xml` und `robots.txt` ergänzen.
- **Favicon & App-Icons:** Ein SVG-Favicon (`assets/images/favicon.svg`) ist eingebunden; optional noch PNG-/ICO-Fallbacks (`apple-touch-icon.png`, `favicon.ico`) für ältere Browser und iOS-Homescreens ergänzen.
- **Bildoptimierung:** `assets/images/jan-pizza.jpg` (aktuell 4284×5712 px, ca. 2 MB) verkleinern und moderne Formate (`WebP` / `AVIF` mit `srcset`) für schnellere Ladezeiten bereitstellen.
- **Echtes Kontakt-Backend (optional):** Aktuell öffnet das Formular eine vorbereitete `mailto:`-Nachricht; für mobile/webmail-Nutzer ohne konfigurierten Mail-Client wäre perspektivisch ein DSGVO-konformer Formular-Endpoint (z. B. eigener Server-Endpoint oder Formular-Backend mit Spam-Schutz) sinnvoll.
- **Git-Remote & Deployment:** GitHub/GitLab-Remote anbinden (`git remote add origin ... && git push -u origin main`) und automatisches Deployment (z. B. per SFTP/GitHub Actions auf SpeedIT Solutions oder Cloudflare Pages/Netlify) einrichten.
