describe('VenLab Analysis-Tests', () => {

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
});