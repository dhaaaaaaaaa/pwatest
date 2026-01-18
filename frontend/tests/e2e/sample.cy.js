describe('VenLab Sample-Tests', () => {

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
            .clear({force: true})
            .type(value, {force: true, delay: 50});
    };

    beforeEach(() => {
        cy.viewport(1280, 720);
        cy.visit('/');
        // Sicherstellen, dass die App geladen ist
        cy.get('.v-toolbar-title', {timeout: 10000}).should('exist');
    });

    describe('Modul: Samples', () => {

        it('Sample: Eintrag wird korrekt erstellt', () => {
            cy.contains('button', /samples/i).click();
            cy.get('.v-data-table', {timeout: 10000}).should('be.visible');
            cy.contains('button', /neues sample/i).click();
            cy.wait(300);

            const sId = TEST_DATA.samplePrefix + randomId();
            cy.contains('.v-field', /sample id/i).find('input').type(sId, {force: true});
            cy.contains('.v-field', /name/i).find('input').type('E2E Test', {force: true});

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
            cy.get('tbody tr', {timeout: 10000}).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({force: true});
            cy.wait(300);
            fillField(/name/i, 'Edited by Cypress');
            cy.contains('button', /speichern/i).click();
            cy.get('body').contains('Gespeichert').should('be.visible');
        });

        it('Sample: Vorhandenen Eintrag löschen (erste Zeile)', () => {
            const expectedConfirmText = 'Löschen?';
            cy.contains('button', /samples/i).click();
            cy.get('tbody tr', {timeout: 10000}).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-delete').click({force: true});
            cy.wait(300);
            cy.on('window:confirm', (str) => {
                expect(str).to.include(expectedConfirmText);
            });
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
            cy.on('window:alert', () => {
                alerted = true;
            });

            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            fillField(/sample id/i, sId);
            fillField(/name/i, payload);
            cy.contains('button', /speichern/i).click();
            cy.then(() => {
                expect(alerted).to.be.false;
            });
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
            cy.get('tbody tr', {timeout: 10000}).should('have.length.greaterThan', 0);
            cy.get('tbody tr').first().find('.mdi-pencil').click({force: true});
            cy.wait(200);
            cy.contains('.v-field', /name/i).find('input').clear({force: true});
            cy.contains('button', /speichern/i).click();
            cy.contains('Pflichtfeld').should('be.visible');
        });

        it('Sample: Dialogfelder sind vorhanden', () => {
            cy.contains('button', /samples/i).click();
            cy.contains('button', /neues sample/i).click();
            cy.get('.v-overlay__content .v-card', {timeout: 5000}).within(() => {
                cy.contains('.v-field', /sample id/i).should('exist');
                cy.contains('.v-field', /name/i).should('exist');
                cy.contains('.v-field', /Menge|quantity/i).should('exist');
                cy.contains('button', /abbrechen/i).click();
            });
        });
    });
});