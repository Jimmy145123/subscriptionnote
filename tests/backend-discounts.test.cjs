/* Lightweight Code.gs route contract tests without a Google account. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const backend = fs.readFileSync(require('node:path').resolve(__dirname,'../backend/Code.gs'),'utf8');
const offerCols=['id','serviceName','title','benefit','conditions','sourceUrl','validUntil','verifiedAt','status'];
const today = new Date().toISOString().slice(0,10);
const offerRows=[
 ['demo-melon','멜론','가상 혜택','가상 내용','','','','','demo'],
 ['verified-netflix','넷플릭스','공식 출처 확인','할인 조건 확인','','https://example.com/info','2099-12-31',today,'approved'],
 ['not-approved','비공개','초안','내용','','https://example.com','2099-12-31',today,'pending'],
 ['expired','스포티파이','만료됨','내용','','https://example.com','2000-01-01',today,'approved'],
 ['missing-url','티빙','출처 누락','내용','','','2099-12-31',today,'approved'],
 ['stale','Spotify','지난 검증일','내용','','https://example.com','2099-12-31','2020-01-01','approved']
];
function sampleSheet(cols,rows) {
  const all=[cols,...rows];
  return {
    getLastRow:()=>all.length,
    getRange:(row,col,r,c)=>({
      getDisplayValues:()=>all.slice(row-1,row-1+r).map(x=>x.slice(col-1,col-1+c).map(String)),
      getValues:()=>all.slice(row-1,row-1+r).map(x=>x.slice(col-1,col-1+c))
    })
  };
}
const fakeDb={getSheetByName:name=>name==='discount_offers' ? sampleSheet(offerCols,offerRows):null};
const scriptProperties={getProperty:key=>key==='SUB_NOTE_SHEET_URL'?'https://docs.google.com/spreadsheets/d/test/edit':null};
const context={
  PropertiesService:{getScriptProperties:()=>scriptProperties},
  SpreadsheetApp:{openByUrl:()=>fakeDb},
  Utilities:{formatDate:(d,_tz,format)=>format==='yyyy-MM-dd'?new Date(d).toISOString().slice(0,10):String(d)},
  console
};
vm.createContext(context);
vm.runInContext(backend,context);
assert.equal(context.routeRequest_({action:'ping'}).success,true);
const result=context.routeRequest_({action:'read',table:'discount_offers'});
assert.equal(result.success,true);
assert.equal(result.data.length,2);
assert.equal(result.demoCount,1);
assert.equal(result.data[0].sourceUrl,'');
assert.equal(result.data[1].sourceUrl,'https://example.com/info');
assert.equal(result.data[1].isDemo,false);
assert.throws(()=>context.routeRequest_({action:'read',table:'discount_reports'}), /제보는 제출만|제보 시트/);
assert.throws(()=>context.routeRequest_({action:'insert',table:'discount_offers'}), /조회만/);
console.log('PASS: Apps Script ping; approved/demo-only offers; reject unapproved, expired, and report read.');
