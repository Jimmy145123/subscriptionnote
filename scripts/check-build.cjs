/* Verify a built site contains the pages and local assets needed for static deployment. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'dist');
const pages = ['index.html','products.html','add-product.html','edit-product.html','accounts.html','discounts.html','feedback.html','login.html'];
const missing = [];
const fileExists = rel => fs.existsSync(path.join(dir, rel));
for (const page of pages) {
  if (!fileExists(page)) { missing.push(page); continue; }
  const html = fs.readFileSync(path.join(dir, page),'utf8');
  const refs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(x=>x[1]);
  for (const ref of refs) {
    if (/^(?:https?:|data:|mailto:|#|javascript:)/i.test(ref)) continue;
    const rel = ref.split(/[?#]/)[0].replace(/^\//,'');
    if (rel && !fileExists(rel)) missing.push(page + ' -> ' + rel);
  }
}
if (!fileExists('js/api-config.js')) missing.push('js/api-config.js');
if (!fileExists('data/source-monitor.json')) missing.push('data/source-monitor.json');
if (missing.length) {
  console.error('Build verification failed:\n' + missing.map(x=>' - '+x).join('\n'));
  process.exitCode = 1;
} else {
  console.log('PASS: all eight HTML pages and their local asset references are present.');
  console.log('NOTE: Backend functionality requires Google Apps Script configuration and a browser test.');
}
