/**
 * Optional, TA-facing one-time setup for a NEW, independent Apps Script project.
 * Create a fresh Google Sheets workbook and matching table headers for this demo.
 * Run once manually AFTER pasting backend/Code.gs into the same Apps Script project.
 *
 * SAFETY: This function refuses to run when SUB_NOTE_SHEET_URL is already configured.
 * It never edits the original student's production Google Sheet.
 * WARNING: Run only in your newly created demo Apps Script project.
 */
function setupNewTaDemoWorkbook() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SUB_NOTE_SHEET_URL')) {
    throw new Error('SUB_NOTE_SHEET_URL already exists. Refusing to replace an existing database.');
  }
  var ss = SpreadsheetApp.create('SubscriptionNote TA Demo - ' + new Date().toISOString().slice(0, 10));
  var firstSheet = ss.getSheets()[0];
  firstSheet.setName('subscriptions');

  function init(sheet, headers) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  init(firstSheet, SUB_COLS);
  init(ss.insertSheet('visitors'), VISITOR_COLS);
  init(ss.insertSheet('reminder_settings'), REMINDER_SETTINGS_COLS);
  init(ss.insertSheet('reminder_log'), REMINDER_LOG_COLS);
  init(ss.insertSheet('tab_final'), ['id', 'email', 'advice']);

  props.setProperty('SUB_NOTE_SHEET_URL', ss.getUrl());
  // Global var in Code.gs was initialized before this function was invoked.
  SUB_NOTE_SHEET_URL = ss.getUrl();
  snSetupDiscountDemoSheets();
  Logger.log('DEMO SPREADSHEET: ' + ss.getUrl());
  Logger.log('Demo data ready. The example discounts are FICTIONAL.');
  Logger.log('Mail features additionally require a verified SUB_NOTE_SENDER_ALIAS and trigger.');
  return ss.getUrl();
}
