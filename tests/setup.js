// Shared by every test: the browser, where the page is, and where files and screenshots go.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const SITE = path.join(__dirname, '../site/');
const OUT = path.join(__dirname, 'out/'); // not kept in Git
const BASE = process.env.BASE || 'http://localhost:8123/'; // set BASE to test a published page
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(OUT + 'sample.json', JSON.stringify(require('./sample.js')));
module.exports = { chromium, SITE, OUT, BASE };
