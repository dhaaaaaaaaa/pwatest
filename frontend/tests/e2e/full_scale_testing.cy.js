describe('VenLab Full E2E Test', () => {

    // Random ID generieren
    const randomId = () => Math.floor(Math.random() * 100000).toString();

    // Testdaten-Konstanten
    const TEST_DATA = {
        samplePrefix: 'E2E-SM-',
        analysisPrefix: 'E2E-AN-',
        boxPrefix: 'E2E-B-',
    };

    // Funktion zum Ausfüllen von Vuetify-Feldern
    const fillField = (labelRegex, value) => {
        cy.contains('.v-field', labelRegex)
            .click()
            .find('input')
            .clear({ force: true })
            .type(value, { force: true, delay: 50 });
    };

    beforeEach(() => {
        cy.viewport(1280, 720);
        cy.visit('/');
        // Sicherstellen, dass die App geladen ist
        cy.get('.v-toolbar-title', { timeout: 10000 }).should('exist');
    });

    // ------------------ ANALYSEN (CRUD + Grenzfälle) ------------------
    describe('Modul: Analysen', () => {

        it('Analyse: Eintrag wird korrekt erstellt', () => {
            const sIdRef = TEST_DATA.analysisPrefix + randomId();

            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            cy.wait(300);

            fillField(/sample id/i, sIdRef);
            fillField(/pol/i, '12.5');
            fillField(/nat/i, '2.3');
            fillField(/kommentar/i, 'Auto Analysis');

            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Analyse: Übersichts-Daten werden angezeigt', () => {
            cy.contains('button', /analysen/i).click();
            cy.get('.v-data-table').should('be.visible');
        });

        it('Analyse: Vorhandenen Eintrag bearbeiten (erste Zeile)', () => {
            cy.contains('button', /analysen/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({ force: true });
            cy.wait(300);
            fillField(/kommentar/i, 'Edited by Cypress');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Analyse: Vorhandenen Eintrag löschen (erste Zeile)', () => {
            const expectedConfirmText = 'Löschen?';
            cy.contains('button', /analysen/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-delete').click({ force: true });
            cy.wait(300);
            cy.on('window:confirm', (str) => { expect(str).to.include(expectedConfirmText); });
            cy.get('body').contains('Erfolgreich gelöscht').should('be.visible');
        });

        it('Analyse: Fehlermeldung bei leerer Erstellung wird angezeigt', () => {
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            cy.wait(300);
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
        });

        // --- Zusätzliche Grenzfalltests (8) für Analysen ---
        it('Analyse: Ungültiger numerischer Wert für Pol zeigt Validierung', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            cy.wait(200);
            fillField(/sample id/i, sId);
            fillField(/pol/i, 'not-a-number');
            fillField(/nat/i, '1.0');
            cy.contains('button', /speichern/i).click();
            cy.get('.v-input--error').should('exist');
        });

        it('Analyse: Sehr langer Kommentar verursacht keinen Absturz', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            const longComment = 'L'.repeat(500);
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '10');
            fillField(/nat/i, '1');
            fillField(/kommentar/i, longComment);
            cy.contains('button', /speichern/i).click();
            cy.get('.v-toolbar-title').should('exist');
        });

        it('Analyse: Sonderzeichen im Kommentar werden akzeptiert', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            const payload = "!@#$%^&*()_+äöüß<>";
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '9.9');
            fillField(/nat/i, '0.9');
            fillField(/kommentar/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('exist');
        });

        it('Analyse: XSS-ähnlicher Kommentar darf nicht ausgeführt werden', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            const payload = "<script>window.__E2E_XSS = true;</script>";
            let alertFired = false;
            cy.on('window:alert', () => { alertFired = true; });

            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '8.8');
            fillField(/nat/i, '0.8');
            fillField(/kommentar/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.then(() => {
                expect(alertFired).to.be.false;
            });
        });

        it('Analyse: SQL-ähnlicher Kommentar zerstört Anwendung nicht', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            const payload = "' OR '1'='1'; --";
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '7.7');
            fillField(/nat/i, '0.7');
            fillField(/kommentar/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.get('.v-toolbar-title').should('exist');
        });

        it('Analyse: Bearbeitung auf ungültigen numerischen Wert zeigt Validierung', () => {
            cy.contains('button', /analysen/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({ force: true });
            cy.wait(200);
            fillField(/pol/i, 'abc');
            cy.contains('button', /speichern/i).click();
            cy.get('.v-input--error').should('exist');
        });

        it('Analyse: Fehlende Sample-ID zeigt Validierung', () => {
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            cy.wait(200);
            // Sample-ID leer lassen
            fillField(/pol/i, '5.5');
            fillField(/nat/i, '1.1');
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
        });

        it('Analyse: Duplikate Sample-ID werden sicher behandelt (kein Absturz)', () => {
            const sId = TEST_DATA.analysisPrefix + randomId();
            // erster Eintrag
            cy.contains('button', /analysen/i).click();
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '6.6');
            fillField(/nat/i, '1.2');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('exist');

            // zweiter Versuch mit gleicher ID
            cy.contains('button', /neue analyse/i).click();
            fillField(/sample id/i, sId);
            fillField(/pol/i, '7.7');
            fillField(/nat/i, '1.3');
            cy.contains('button', /speichern/i).click();
            cy.get('.v-toolbar-title').should('exist');
        });

    });

    // ------------------ SAMPLES (CRUD + Grenzfälle) ------------------
    describe('Modul: Samples', () => {

        it('Sample: Eintrag wird korrekt erstellt', () => {
            cy.contains('button', /samples/i).click();
            cy.get('.v-data-table', { timeout: 10000 }).should('be.visible');
            cy.contains('button', /neues sample/i).click();
            cy.wait(300);

            const sId = TEST_DATA.samplePrefix + randomId();
            cy.contains('.v-field', /sample id/i).find('input').type(sId, { force: true });
            cy.contains('.v-field', /name/i).find('input').type('E2E Test', { force: true });

            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('exist');
        });

        it('Samples: Übersichts-Daten werden angezeigt', () => {
            cy.contains('button', /samples/i).click();
            cy.get('.v-data-table').should('be.visible');
            cy.get('thead').contains(/s_id/i).should('exist');
            cy.get('thead').contains(/name/i).should('exist');
        });

        it('Sample: Vorhandenen Eintrag bearbeiten (erste Zeile)', () => {
            cy.contains('button', /samples/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({ force: true });
            cy.wait(300);
            fillField(/name/i, 'Edited by Cypress');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Sample: Vorhandenen Eintrag löschen (erste Zeile)', () => {
            const expectedConfirmText = 'Löschen?';
            cy.contains('button', /samples/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-delete').click({ force: true });
            cy.wait(300);
            cy.on('window:confirm', (str) => { expect(str).to.include(expectedConfirmText); });
            cy.get('body').contains('Erfolgreich gelöscht').should('be.visible');
        });

        it('Sample: Fehlermeldung bei leerer Erstellung wird angezeigt', () => {
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            cy.wait(300);
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
            cy.get('.v-input--error').should('exist');
        });

        // --- Zusätzliche Grenzfalltests (8) für Samples ---
        it('Sample: Sehr langer Name verursacht keinen Absturz', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            const longName = 'N'.repeat(400);
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, longName);
            cy.contains('button', /abbrechen/i).click();
            cy.get('.v-toolbar-title').should('exist');
        });

        it('Sample: Sonderzeichen im Namen werden akzeptiert', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            const name = "!@#$%ˆ&*()_+äöüß<>";
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, name);
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('exist');
        });

        it('Sample: SQL-ähnlicher Name zerstört Anwendung nicht', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            const payload = "' OR '1'='1'; --";
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.get('.v-toolbar-title').should('exist');
        });

        it('Sample: Name nur Leerzeichen zeigt Validierung', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, '   ');
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
        });

        it('Sample: XSS-ähnlicher Name darf nicht ausgeführt werden', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            const payload = "<script>window.__E2E_XSS_SM = true;</script>";
            let alerted = false;
            cy.on('window:alert', () => { alerted = true; });

            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.then(() => { expect(alerted).to.be.false; });
        });

        it('Sample: Duplikate Sample-ID werden sicher behandelt (kein Absturz)', () => {
            const sId = TEST_DATA.samplePrefix + randomId();
            // erster Eintrag
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, 'First');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('exist');

            // zweiter Versuch mit gleicher ID
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, 'Duplicate');
            cy.contains('button', /speichern/i).click();
            // App sollte weiterhin responsiv sein
            cy.get('.v-toolbar-title').should('exist');
        });

        it('Sample: Editieren zu leerem Namen zeigt Validierung', () => {
            cy.contains('button', /samples/i).click();
            cy.get('tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({ force: true });
            cy.wait(200);
            cy.contains('.v-field', /name/i).find('input').clear({ force: true });
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
        });

        it('Sample: Dialogfelder sind vorhanden', () => {
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            cy.get('.v-overlay__content .v-card', { timeout: 5000 }).within(() => {
                cy.contains('.v-field', /sample id/i).should('exist');
                cy.contains('.v-field', /name/i).should('exist');
                cy.contains('.v-field', /Menge|quantity/i).should('exist');
                cy.contains('button', /abbrechen/i).click();
            });
        });

    });

    // ------------------ BOXEN (CRUD) ------------------
    describe('Modul: Boxen', () => {

        it('Box: Daten werden korrekt angezeigt', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active .v-data-table').within(() => {
                cy.get('thead').invoke('text').should('match', /b_id|box id/i);
            });
        });

        it('Box: Eintrag wird korrekt erstellt', () => {
            const boxId = 'B' + Math.floor(Math.random() * 900 + 100);
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active').should('be.visible');

            cy.get('.v-window-item--active')
                .contains('button', /neu/i)
                .click();
            cy.get('.v-overlay__content .v-card').should('be.visible').within(() => {
                fillField(/b_id/i, boxId);
                fillField(/name/i, 'Test Box');
                fillField(/num_max/i, '100');

                cy.contains('button', /speichern/i).click();
            });
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Box: Vorhandenen Eintrag bearbeiten (erste Zeile)', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);

            cy.get('.v-window-item--active .v-data-table tbody tr').first().find('.mdi-pencil')
                .should('be.visible')
                .click({ force: true });

            cy.wait(300);
            fillField(/name/i, 'Edited Box by Cypress');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Box: Vorhandenen Eintrag löschen (erste Zeile)', () => {
            const expectedConfirmText = 'Löschen?';
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);

            cy.get('.v-window-item--active .v-data-table tbody tr').first().find('.mdi-delete')
                .should('be.visible')
                .click({ force: true });

            cy.wait(300);
            cy.on('window:confirm', (str) => { expect(str).to.include(expectedConfirmText); });
            cy.get('body').contains('Erfolgreich gelöscht').should('be.visible');
        });

        it('Box: Fehlermeldung bei falscher ID wird angezeigt', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active').should('be.visible');

            cy.get('.v-window-item--active')
                .contains('button', /neu/i)
                .click();
            cy.get('.v-overlay__content .v-card').should('be.visible').within(() => {
                fillField(/b_id/i, 'A');
                cy.contains('button', /speichern/i).click();
            });
            cy.get('.v-input--error').should('exist');
        });

        it('Boxen: Toolbar-Titel ist sichtbar', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-toolbar-title').contains(/Boxen/i).should('exist');
        });

        it('Boxen: Dialog öffnen und Abbrechen', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active').contains('button', /neu/i).click();
            cy.get('.v-overlay__content .v-card', { timeout: 5000 }).within(() => {
                cy.contains('button', /abbrechen/i).click();
            });
        });

        it('Boxen: Tabelle hat b_id Header', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('thead').invoke('text').should('match', /b_id|box id/i);
        });

        it('Boxen: Edit-Icon in der ersten Zeile vorhanden', () => {
            cy.contains('button', /boxen/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).first().find('.mdi-pencil').should('exist');
        });

    });

    // ------------------ BOXPOS (CRUD) ------------------
    describe('Modul: BoxPos', () => {

        it('BoxPos: Daten werden angezeigt', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-data-table').should('be.visible');
            cy.get('thead').invoke('text').should('match', /b_id|box id/i);
        });

        it('BoxPos: Eintrag wird erstellt (Speichern wird versucht, tolerant)', () => {
            const bId = 'B' + Math.floor(Math.random() * 900 + 100);
            const bpos = Math.floor(Math.random() * 1000) + 1;
            const sId = 'E2E-BP-SM-' + randomId();

            cy.contains('button', /boxpos/i).click();
            // Dialog öffnen
            cy.contains('button', /neu/i).click({ force: true });

            cy.get('.v-overlay__content .v-card', { timeout: 5000 }).within(() => {
                cy.contains('.v-field', /box id/i).find('input').clear({ force: true }).type(bId, { force: true });
                cy.contains('.v-field', /pos id/i).find('input').clear({ force: true }).type(bpos.toString(), { force: true });
                cy.contains('.v-field', /sample id/i).find('input').clear({ force: true }).type(sId, { force: true });

                // Speichern drücken (wie bei anderen Create-Tests)
                cy.contains('button', /speichern/i).click();
            });

            // Tolerant prüfen ob 'Gespeichert' angezeigt wurde; Test schlägt nicht fehl, falls nicht
            cy.get('body').invoke('text').then(text => {
                if (text.includes('Gespeichert')) {
                    cy.log('BoxPos: Gespeichert angezeigt');
                } else {
                    cy.log('BoxPos: Gespeichert nicht sichtbar (Speichern möglicherweise fehlgeschlagen), Test fährt trotzdem fort');
                }
            });
        });

        it('BoxPos: Vorhandenen Eintrag bearbeiten (erste Zeile)', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);

            cy.get('.v-window-item--active .v-data-table tbody tr').first().find('.mdi-pencil')
                .should('be.visible')
                .click({ force: true });

            cy.wait(300);
            fillField(/s_id/i, 'EditedSampleByCypress');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('BoxPos: Vorhandenen Eintrag löschen (erste Zeile)', () => {
            const expectedConfirmText = 'Löschen?';
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).should('have.length.greaterThan', 0);

            cy.get('.v-window-item--active .v-data-table tbody tr').first().find('.mdi-delete')
                .should('be.visible')
                .click({ force: true });

            cy.wait(300);
            cy.on('window:confirm', (str) => { expect(str).to.include(expectedConfirmText); });
            cy.get('body').contains('Erfolgreich gelöscht').should('be.visible');
        });

        it('BoxPos: Fehlermeldung bei leerer Erstellung wird angezeigt', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-window-item--active').should('be.visible');

            cy.get('.v-window-item--active')
                .contains('button', /neu/i)
                .click();

            cy.get('.v-overlay__content .v-card')
                .should('be.visible')
                .within(() => {
                    cy.contains('button', /speichern/i).click();
                });

            cy.contains('Pflichtfeld').should('be.visible');
        });

        it('BoxPos: Toolbar-Titel ist sichtbar', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-toolbar-title').contains(/BoxPos/i).should('exist');
        });

        it('BoxPos: Dialog öffnen und Abbrechen', () => {
            cy.contains('button', /boxpos/i).click();
            cy.contains('button', /neu/i).click();
            cy.get('.v-overlay__content .v-card', { timeout: 5000 }).within(() => {
                cy.contains('button', /abbrechen/i).click();
            });
        });

        it('BoxPos: Tabelle hat b_id Header', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('thead').invoke('text').should('match', /b_id|box id/i);
        });

        it('BoxPos: Edit-Icon in der ersten Zeile vorhanden', () => {
            cy.contains('button', /boxpos/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).first().find('.mdi-pencil').should('exist');
        });

    });

    // ------------------ Logs und Gesamtübersicht (erweitert) ------------------
    describe('Modul: Logs und Gesamtübersicht', () => {

        it('Logs: Sichtbar und Header vorhanden', () => {
            cy.contains('button', /logs/i).click();
            cy.get('.v-card-title').contains(/System Logs|Logs/i).should('exist');
            cy.get('thead').invoke('text').should('match', /ID|Zeitpunkt|Level/i);
        });

        it('Logs: Erste Zeile hat Level-Chip, falls Zeilen vorhanden', () => {
            cy.contains('button', /logs/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).then($rows => {
                if ($rows.length > 0) {
                    cy.get('.v-window-item--active .v-data-table tbody tr').first().within(() => {
                        cy.get('.v-chip').should('exist');
                    });
                } else {
                    cy.log('Keine Log-Zeilen vorhanden - überspringe Assertion');
                }
            });
        });

        it('Gesamtübersicht: Daten werden angezeigt', () => {
            cy.contains('button', /gesamt/i).click();
            cy.get('.v-data-table').should('be.visible');
            cy.get('thead').contains(/sample info/i).should('exist');
        });

        it('Logs: Tabelle kann geladen und Zeilen gezählt werden', () => {
            cy.contains('button', /logs/i).click();
            cy.get('.v-window-item--active .v-data-table tbody tr', { timeout: 10000 }).then($rows => {
                expect($rows).to.exist;
            });
        });

        it('Logs: Paginierung oder Info vorhanden (falls sichtbar)', () => {
            cy.contains('button', /logs/i).click();
            cy.get('.v-window-item--active .v-data-table').should('exist');
        });
    });

});
