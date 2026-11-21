/* Prepare the public static frontend for Netlify. No npm dependencies. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const html = [
  'index.html', 'products.html', 'add-product.html', 'edit-product.html',
  'accounts.html', 'discounts.html', 'feedback.html', 'login.html'
];
const dirs = ['css', 'js', 'img', 'jquery-ui-datepicker', 'data'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of html) {
  const src = path.join(root, file);
  if (!fs.existsSync(src)) throw new Error('Missing required page: ' + file);
  fs.copyFileSync(src, path.join(out, file));
}
for (const dir of dirs) {
  const src = path.join(root, dir);
  if (!fs.existsSync(src)) throw new Error('Missing public asset directory: ' + dir);
  // Exclude a local, untracked api-config.js to avoid copying a developer's private setting.
  fs.cpSync(src, path.join(out, dir), {
    recursive: true,
    filter: source => path.resolve(source) !== path.resolve(root, 'js', 'api-config.js')
  });
}
const url = (process.env.SUBSCRIPTION_API_URL || '').trim();
if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url)) {
  throw new Error('SUBSCRIPTION_API_URL must be a Google Apps Script Web App /exec URL.');
}
// This endpoint is referenced by browser JavaScript and is therefore public by design.
// Do not use this mechanism for private secrets or Google account credentials.
// With Netlify enabled, browsers always use a first-party function.
// The function reads the real Apps Script URL on the server. This avoids Google
// multi-account redirects affecting direct browser JSONP requests.
const publicEndpoint = url ? '/.netlify/functions/subscription-api' : '';
const config = 'window.SUBSCRIPTION_API_URL = ' + JSON.stringify(publicEndpoint) + ';\n';
fs.writeFileSync(path.join(out, 'js', 'api-config.js'), config, 'utf8');
console.log('Site built into dist/');
console.log(url ? 'Backend URL configured (public client endpoint).' : 'No backend URL: local browser-only subscription CRUD + demo discount matching. Email/report and Sheets persistence require backend.');
