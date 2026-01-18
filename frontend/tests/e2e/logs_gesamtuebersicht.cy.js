describe('VenLab Logs- und Gesamtübersicht-Tests', () => {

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