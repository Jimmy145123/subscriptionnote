/* Smoke-test the Netlify build in both offline and API-configured modes. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const testUrl = 'https://script.google.com/macros/s/FAKE_TEST_DEPLOYMENT_123/exec';
const build = env => execFileSync(process.execPath, ['scripts/build-site.cjs'], {cwd: root, env: {...process.env, ...env}, encoding:'utf8'});
build({SUBSCRIPTION_API_URL:''});
assert.match(fs.readFileSync(path.join(root, 'dist/js/api-config.js'),'utf8'), /SUBSCRIPTION_API_URL = ""/);
execFileSync(process.execPath,['scripts/check-build.cjs'],{cwd:root,stdio:'pipe'});
assert.equal(fs.existsSync(path.join(root,'dist/backend/Code.gs')),false);
assert.equal(fs.existsSync(path.join(root,'dist/js/offer-matcher.js')),true);
assert.equal(fs.existsSync(path.join(root,'dist/js/offer-health.js')),true);
assert.equal(fs.existsSync(path.join(root,'dist/data/source-monitor.json')),true);
build({SUBSCRIPTION_API_URL:testUrl});
assert.ok(fs.readFileSync(path.join(root,'dist/js/api-config.js'),'utf8').includes('/.netlify/functions/subscription-api'));
assert.ok(!fs.readFileSync(path.join(root,'dist/js/api-config.js'),'utf8').includes(testUrl));
assert.equal(fs.existsSync(path.join(root,'netlify/functions/subscription-api.mjs')),true);
assert.equal(fs.existsSync(path.join(root,'dist/README.md')),false);
// Leave a local preview dist in a safe, no-backend state after tests.
build({SUBSCRIPTION_API_URL:''});
console.log('PASS: deploy builds without API, with API, and does not publish backend.');
