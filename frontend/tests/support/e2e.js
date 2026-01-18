require('cypress-mochawesome-reporter/register');
/**
// Globaler Login für alle E2E Tests via UI (sicherer als nur localStorage)
beforeEach(() => {
    const password = Cypress.env('*******') || '********';

    // Wir nutzen cy.session, damit der Login nur einmal pro Testrun (oder bei Bedarf) durchgeführt wird
    cy.session(password, () => {
        cy.visit('/');
        // Wir warten bis das Login-Feld da ist und tippen das PW ein
        cy.contains('.v-field', /passwort/i, { timeout: 10000 })
            .should('be.visible')
            .find('input')
            .type(password, { force: true });

        cy.contains('button', /anmelden/i).click();

        // Verifizieren, dass wir drin sind (Dashboard Button muss sichtbar sein)
        cy.contains('button', /analysen/i, { timeout: 15000 }).should('be.visible');
    });
});
*/