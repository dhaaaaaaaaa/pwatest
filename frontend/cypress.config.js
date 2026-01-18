const { defineConfig } = require("cypress");
const path = require("path"); // Das muss oben stehen!

module.exports = defineConfig({
    reporter: 'cypress-mochawesome-reporter',
    reporterOptions: {
        charts: true,
        reportPageTitle: 'VenLab Test-Protokoll',
        embeddedScreenshots: true,
        inlineAssets: true,
        saveAllAttempts: false,
    },

    e2e: {
        baseUrl: "http://localhost:80",

        // Dein Pfad zu den Tests
        specPattern: "tests/e2e/**/*.cy.{js,jsx,ts,tsx}",

        // --- HIER IST DER FIX ---
        // Wir nehmen den Pfad relativ zur config-Datei (die in /frontend liegt)
        supportFile: path.resolve(__dirname, "tests/support/e2e.js"),

        setupNodeEvents(on, config) {
            require('cypress-mochawesome-reporter/plugin')(on);
        },
    },

    video: true,
});