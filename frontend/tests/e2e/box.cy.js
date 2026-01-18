describe('VenLab Box-Tests', () => {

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

});