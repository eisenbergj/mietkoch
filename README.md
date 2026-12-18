# Teigtraum – Website

Responsive Website für **Teigtraum Pizza Catering** (Tübingen & Umgebung) aus HTML, CSS und Vanilla JavaScript – optimiert für `https://teigtraum-tuebingen.de`, mit automatisiertem Linting, Formatting, HTML-Validierung, Playwright-E2E-Tests und SFTP-Deployment auf SpeedIT Solutions.

## Projektstruktur

```text
Website_TTT/
├── .github/workflows/
│   ├── ci.yml                  # Automatisierte Qualitätsprüfung (Format, Lint, E2E)
│   └── deploy.yml              # SFTP-Deployment für SpeedIT Solutions (nach CI-Gate)
├── assets/
│   ├── css/
│   │   └── styles.css          # Globales Stylesheet & Responsive Layout
│   ├── images/                 # Web-optimierte Bilder (JPEG + WebP), Logo & Favicons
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
│   └── site.test.mjs           # Playwright-Tests (Viewports, Links, SEO, Assets, Formular)
├── .htaccess                   # Apache-Schutzregeln, Security-Header & Cache-Control
├── index.html                  # Startseite (inkl. Schema.org FoodService JSON-LD)
├── package.json                # npm-Skripte & Dev-Dependencies
├── robots.txt                  # Suchmaschinen-Steuerung & Sitemap-Verweis
├── sitemap.xml                 # Sitemap für https://teigtraum-tuebingen.de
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

## Automatisches SFTP-Deployment (SpeedIT Solutions)

Der Workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml) prüft bei jedem Push auf `main` zuerst alle Format-, Lint- und E2E-Tests (`quality`) und lädt anschließend ausschließlich die produktiven Website-Dateien (`index.html`, `pages/`, `assets/`, `robots.txt`, `sitemap.xml`, `.htaccess`) per `lftp` (SFTP) auf den Webserver hoch.

### Erforderliche GitHub-Repository-Secrets

In GitHub unter **Settings → Secrets and variables → Actions → New repository secret**:

- `SFTP_HOST`: SFTP-Hostname von SpeedIT Solutions (z. B. `server.speedit...` oder Domain)
- `SFTP_USERNAME`: SFTP-Benutzername
- `SFTP_PASSWORD`: SFTP-Passwort
- `SFTP_REMOTE_DIR`: Zielverzeichnis auf dem Server (z. B. `/httpdocs` oder `/public_html`)
- `SFTP_PORT` _(optional)_: Portnummer, falls nicht Standard-Port `22`

---

## Offene Punkte & nächste TODOs

- **Angebots- und Eventdaten überarbeiten:** Gästezahl (`ab ca. 25 Personen`), Ofen-/Technikdaten, Preismodell (`ab 9 € pro Pizza`), Anfahrtsradius und Rückmeldezeit bei Bedarf aktualisieren.
- **Google-Maps- / Unternehmensprofil-Link:** Falls ein Google Business Profile oder Maps-Link gewünscht ist, URL ergänzen (im bisherigen Projekt `HomePage/pizzakurs` war kein Maps-Link vorhanden).
- **`pizza-margherita.jpg` prüfen:** [assets/images/pizza-margherita.jpg](assets/images/pizza-margherita.jpg) liegt im Bilderordner, ist aber noch keiner Karte auf [pages/pizza.html](pages/pizza.html) zugewiesen.
- **Anfrageformular (optional Formspree):** Aktuell öffnet das Formular eine vorbereitete `mailto:`-Nachricht; falls wieder Formspree (wie in `HomePage/pizzakurs`) gewünscht ist, Endpoint (`https://formspree.io/f/xkovonjl` oder eigener neuer Endpoint) anbinden und [pages/datenschutz.html](pages/datenschutz.html) entsprechend ergänzen.
- **Rechtliche Endabnahme:** Aufbewahrungs- und Löschfristen für Anfrage-E-Mails konkretisieren und Impressum/Datenschutz final prüfen lassen.
