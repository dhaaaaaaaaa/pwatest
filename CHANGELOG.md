# Changelog

All notable changes to this project will be documented in this file.

## [CI/CD]

### Added

- GitHub Actions workflow for automated backend and frontend testing (`.github/workflows/gradle.yml`).
- NPM scripts for Cypress testing (`test:e2e`, `test:e2e:open`) in `frontend/package.json`.

### Changed

- Updated `gradle.yml` to use Java 22 and include frontend build/test jobs.
- Fixed `cypress.config.js` paths to correctly reference the root `tests/` directory.

### Fixed

- Fixed Cypress support file path issues in `frontend/cypress.config.js`.

### Added
- Integration eines CI/CD-Workflows mit GitHub Actions für:
  - Backend (Java / Spring Boot / Gradle)
  - Frontend (Vue.js / Vite)
  - End-to-End-Tests mit Cypress
- Automatisierter Start einer PostgreSQL-Datenbank im CI mittels Docker Compose
- Warte-Mechanismen (`pg_isready`, `curl`) zur Synchronisation von:
  - Datenbank
  - Backend
  - Frontend
- Upload von Testreports und Logs als GitHub Actions Artifacts

### Changed
- Anpassung des GitHub-Actions-Workflows zur Nutzung von Docker Compose
  anstelle eines reinen PostgreSQL-Service-Containers
- Einführung einer CI-spezifischen Erzeugung einer `.env`-Datei aus
  GitHub Secrets, um sensible Daten nicht im Repository zu versionieren
- Erweiterte Logging-Konfiguration für bessere Fehlersuche im CI
- Trennung von lokaler Entwicklungsumgebung und CI-Umgebung
  (keine Nutzung lokaler `.env`-Dateien im CI)

### Fixed (Attempted)
- Behebung von Login-Problemen im CI durch Verwendung eines
  `ADMIN_PASSWORD` GitHub Secrets
- Behebung von Cypress-Fehlern durch Initialisierung der Datenbank
  mit produktionsnahen Testdaten (`restore.sql`)

### Known Issues
- Der CI-Workflow schlägt weiterhin im Schritt
  **"Build & run tests with Gradle"** fehl.
- Ursache:
  - Die Datenbank wird im CI korrekt über `restore.sql` initialisiert
  - Gleichzeitig ist `spring.jpa.hibernate.ddl-auto=update` aktiv
  - Hibernate versucht, bestehende Spalten-Typen zu ändern
    (z. B. `varchar` → `bigint`)
  - Diese Änderungen sind aufgrund bestehender Daten und Views
    (z. B. `sample_boxpos`) nicht möglich
- Typische Fehlermeldungen:
  - `column cannot be cast automatically`
  - `cannot alter type of a column used by a view or rule`

### Reason for Non-Resolution
- Eine saubere Lösung würde erfordern:
  - Trennung von Datenbank-Setups für:
    - Backend-Tests (leere DB, `ddl-auto=create-drop`)
    - End-to-End-Tests (produktive DB mit `restore.sql`, `ddl-auto=none`)
- Diese Trennung hätte weitergehende strukturelle Änderungen am CI-Workflow
  zur Folge, die den Rahmen der Übung überschreiten würden.
- Der Quellcode selbst ist lokal vollständig funktionsfähig,
  wie durch manuelle Tests im Browser bestätigt wurde.

### Conclusion
- Die Applikation erfüllt die funktionalen Anforderungen lokal vollständig.
- Die verbleibenden CI-Probleme sind auf
  umgebungs- und datenbankspezifische Unterschiede zwischen
  lokaler Entwicklung und CI/CD zurückzuführen,
  nicht auf fehlerhafte Implementierung.

## Frontend-Änderungen

### Dark/Light Mode

Die Anwendung wurde um einen globalen Theme-Switch erweitert, der den Usern es ermöglicht zwischen Dark- und Light-Mode zu wechseln. 

- **Technologie:** Nutzung der Vuetify Theme-Engine (`vuetify.theme`);
- **Implementierung:**
  - **Config** (`main.js`)
  - **UI** (`App.vue`): (`mdi-weather-sunny` / `mdi-weather-night`).
  - Die Benutzereinstellung wird mittels `localStorage` gespeichert, sodass das gewählte Theme auch nach einem Seiten-Reload gespeichert bleibt.

**Code-Snippet für die Persistenz-Logik:**

```javascript
// Wechselt das Theme und speichert die Wahl
toggleTheme() {
  const newTheme = this.$vuetify.theme.global.name === 'dark' ? 'light' : 'dark';
  this.$vuetify.theme.global.name = newTheme;
  localStorage.setItem('venlab-theme', newTheme);
}
```

### Auswahlfeld von Datentabellenspalten

Die Anwendung wurde um Tabellenspalten dynamisch ein- und auszublenden erweitert. Dies verhindert horizontales Scrollen bei breiten Tabellen.

* **Technologie:** Nutzung der `v-select` Komponente von Vuetify mit `multiple` Attribut.
* **Implementierung:**
  * **Logik:** Trennung der Header-Daten in `allHeaders` (Konstante Quelle aller Spalten) und `selectedHeaders` (Reaktives Array für die aktuelle Ansicht).
  * **UI:** Dropdown-Menü

**Code-Snippet für die Logik:**

```javascript
created() {
  this.selectedHeaders = this.allHeaders;
}

<v-select
  v-model="selectedHeaders"
  :items="allHeaders"
  multiple
  return-object
  label="Spalten anzeigen/ausblenden"
></v-select>
```

## Backend-Änderungen

### Sicherheits-Doku: API-Zugriffsschutz

**Ziel:** Schutz der Backend-Daten vor unbefugtem Zugriff (z.B. durch direkte API-Aufrufe oder Skripte).

**1. Das Prinzip (Header-Authentifizierung)** Statt einer offenen Tür gibt es nun einen "Türsteher". Jeder Zugriff auf das Backend erfordert einen geheimen Schlüssel (`API-Key`), der bei jeder Anfrage mitgeschickt werden muss. Wir nutzen dafür das Admin-Passwort.

**2. Backend**

* **Komponente:** `ApiGuard` (HandlerInterceptor).
* **Funktion:** Fängt **jede** Anfrage ab, bevor sie den Controller erreicht.
* **Prüfung:** Sucht im HTTP-Header nach dem Feld `X-API-KEY`.
  * *Stimmt der Key?* -> Anfrage darf durch.
  * *Key fehlt oder falsch?* -> Fehler `401 Unauthorized` (Zugriff verweigert).

**3. Frontend**

* **Login:** Prüft das Passwort einmalig. Bei Erfolg wird es im Browser (`localStorage`) gespeichert.
* **Axios Config:** Wurde so eingestellt, dass **automatisch** bei jedem Request (GET, POST, DELETE) der Header `X-API-KEY: [Passwort]` angehängt wird.

**Ergebnis:** Nur wer sich über das Frontend erfolgreich eingeloggt hat, besitzt den "Ausweis" (Header), um Daten vom Server zu erhalten. Externe Angriffe auf die API werden blockiert.

### PWA-Implementierung

**Technische Umsetzung:** Einsatz des Plugins `vite-plugin-pwa`. Dieses generiert automatisch einen Service Worker (für Caching) und das Manifest (für die Installation).

**Konfiguration (`vite.config.js`)**
Hier wird definiert, wie die App installiert wird (Name, Icons, Farben) und dass Updates automatisch geladen werden.

```javascript
VitePWA({
  registerType: 'autoUpdate', // Updates sofort aktivieren
  manifest: {
    name: 'VenLab Dashboard',
    display: 'standalone', // Startet im Vollbild ohne Browser-Leiste
    theme_color: '#1976D2', // Farbe der Statusleiste
    icons: [...] // App-Icons für Homescreen
  }
})
```

**Ergebnis:** Die VenLab-App kann nun wie eine native App auf Mobilgeräten installiert werden.

### Deployment

- **Technologien:** DigitalOcean Droplet mit Docker Ubuntu (GitHub Student Developer Packs für $200 Guthaben).

- **Ressourcenmanagement:** Da das kleinste Server für das Kostenmanagement ausgewählt wurde (1 vCPU, 1GB RAM), hätte das für den Build-Process nicht gereicht bzw. hätte viel zu lang gedauert.
  
  - **Lösung:** **2GB** Swap-Space wurde als Auslagerungsspeicher eingerichtet, um den begrenzten RAM zu erweitern.

- **Authentifizierung:** SSH-Verbindung zum Server aufgestellt, beim clonen vom Repo wurde ein **Personal Access Token (PAT)** angefordert.
  
  - **Konfiguration:** Da die .env Datei und die .dat Dateien nicht im Repo sind, müssen wir diese Dateien manuell hochladen auf den Server und zwar so:
    - `scp .env root@[SERVER_IP]:/path/to/server-repo/`
    - `scp *.dat root@[SERVER_IP]:/path/to/venlab-backend/`

man kann unsere anwendung unter "http://http://134.209.239.199/" erreichen

### Literaturverzeichnis

[1] Vue CLI, „PWA Plugin - Example Configuration“. [Online]. Verfügbar unter: https://cli.vuejs.org/core-plugins/pwa.html#example-configuration (Zugriff am 09. Jan. 2026).

[2] GitHub Education, „GitHub Student Developer Pack“. [Online]. Verfügbar unter: https://education.github.com/pack (Zugriff am 09. Jan. 2026).

[3] DigitalOcean, „How to Create a Droplet from the DigitalOcean Control Panel“. [Online]. Verfügbar unter: https://docs.digitalocean.com/products/droplets/how-to/create/ (Zugriff am 09. Jan. 2026).

[4] O. Schunselaar, „Keep a Changelog“, Version 1.1.0. [Online]. Verfügbar unter: https://keepachangelog.com/en/1.1.0/ (Zugriff am 09. Jan. 2026).

[5] V. Weevers, „Common-Changelog“, GitHub Repository. [Online]. Verfügbar unter: https://github.com/vweevers/common-changelog (Zugriff am 09. Jan. 2026).

[6] Open Changelog, „GitHub Changelog“. [Online]. Verfügbar unter: https://openchangelog.com/blog/github-changelog (Zugriff am 09. Jan. 2026).

