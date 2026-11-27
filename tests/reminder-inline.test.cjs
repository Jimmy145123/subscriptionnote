/* Regression guard for single-screen email verification, without mail delivery. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
for(const f of ['add-product.html','edit-product.html']){
 const html=read(f);
 for(const id of ['reminder','reminder-email','reminder-consent','request-code-btn','reminder-code','verify-code-btn','change-reminder-email-btn','disable-reminders-btn','retry-reminder-btn'])
  assert.match(html,new RegExp('id="'+id+'"'),f+': '+id);
 assert.match(html,/<input type="checkbox" id="reminder"/);
 assert.doesNotMatch(html,/href="accounts\.html"/);
 assert.match(html,/reminder-inline\.css/);
}
for(const f of ['index.html','products.html','discounts.html','feedback.html','login.html'])
 assert.doesNotMatch(read(f),/href="accounts\.html"/,'no settings menu: '+f);
assert.match(read('accounts.html'),/add-product\.html#payment-reminder/);
const app=read('js/app.js');
for(const route of ['readReminderSettings','sendReminderCode','verifyReminderCode','disableReminder']) assert.ok(app.includes(route));
assert.match(app,/reminder === 'yes' && \(!reminderUi \|\| !reminderUi\.isVerified\(\)\)/);
assert.match(app,/LOCAL_DEMO/);
console.log('PASS: in-form reminder UI, separate menu removed, verification guard, legacy redirect.');
