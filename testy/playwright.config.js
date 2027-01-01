// Estakada: 5 lat - automatic tests, v1.0 (2027-01-01), Author: Marcin Lechowicz
const { defineConfig, devices } = require('@playwright/test');
const local = process.env.CHROME ? { launchOptions: { executablePath: process.env.CHROME } } : {};
module.exports = defineConfig({
  testDir: '.', timeout: 180000, expect: { timeout: 20000 }, retries: process.env.CI ? 1 : 0, workers: 2,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:8123', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: 'node serwer.js', url: 'http://127.0.0.1:8123/', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'iPhone (silnik Safari)', use: { ...devices['iPhone 13'] } },
    { name: 'Android (Chrome)', use: { ...devices['Pixel 5'], ...local } },
    { name: 'Komputer (Chrome)', use: { ...devices['Desktop Chrome'], ...local } }
  ]
});
