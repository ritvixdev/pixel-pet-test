// @ts-check
const { defineConfig } = require("@playwright/test");
const path = require("path");

module.exports = defineConfig({
  testDir: "./test/e2e",
  timeout: 60000,
  use: {
    headless: true,
    viewport: { width: 900, height: 700 }
  },
  webServer: {
    command: "node serve.js",
    url: "http://127.0.0.1:8137/demo.html",
    cwd: path.join(__dirname),
    reuseExistingServer: !process.env.CI
  }
});
