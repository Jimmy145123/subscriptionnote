/* Local typographic service marks, not official brand logos. */
(function(root){
  'use strict';
  const M=root.SubscriptionNoteMatching;
  const marks={
    'youtube-premium':['YT','#ba272e'],'youtube-music':['YM','#ad2838'],spotify:['SP','#16804b'],netflix:['NF','#25262a'],naverplus:['N+','#128343'],disney:['D+','#153875'],tving:['TV','#c62651'],wavve:['W','#2464ce'],watcha:['WC','#a92564'],coupangplay:['CP','#1762be'],coupangwow:['CW','#765b36'],applemusic:['AM','#b9365d'],appleone:['A1','#303236'],appletv:['ATV','#303236'],applearcade:['AA','#303236'],icloud:['iC','#2466a3'],melon:['멜','#17833f'],genie:['G','#187eac'],flo:['FL','#5949b9'],vibe:['VB','#783eb8'],bugs:['B','#b94728'],pcgamepass:['PC','#237735'],xboxgamepass:['XB','#18602a'],psplus:['PS+','#2055a5'],nintendoonline:['NS','#c92d32'],chatgpt:['GPT','#303c39'],claude:['CL','#a34e32'],gemini:['GM','#5365b8'],perplexity:['PX','#23696e'],notion:['N','#292929'],notionai:['NA','#292929'],adobecc:['AD','#b62b32'],photoshop:['PS','#155491'],illustrator:['AI','#985021'],microsoft365:['365','#3158ac'],canva:['CV','#207e95'],figma:['FG','#7547ad'],githubcopilot:['GC','#604bb4'],github:['GH','#333741'],jetbrains:['JB','#282a36'],cursor:['CU','#333741'],googleone:['G1','#356ac3'],dropbox:['DB','#1756b5'],mybox:['MB','#268360'],millie:['밀','#80621d'],ridiselect:['RD','#2376a0'],class101:['101','#a65235'],coursera:['CO','#205abd'],kurly:['K','#654087'],baeminclub:['BM','#20746f'],tworld:['TU','#a74745'],uplus:['U+','#a62976']
  };
  const palette={'영상':'#365ba4','음악':'#7052a0','AI·생산성':'#237965','클라우드':'#28688e','기타':'#53637b'};
  function mark(name,category){
    const service=M&&M.identify(name);
    if(service&&marks[service.key])return {text:marks[service.key][0],color:marks[service.key][1]};
    const label=service?service.name:String(name||'').trim();
    const parts=label.match(/[A-Za-z0-9]+|[가-힣]+/g)||[];
    const short=parts.length>1?parts.slice(0,2).map(x=>Array.from(x)[0]).join(''):Array.from(parts[0]||'?').slice(0,2).join('');
    return {text:short.toUpperCase(),color:palette[service?service.category:category]||palette['기타']};
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function html(name,category,cls){const m=mark(name,category);return '<span aria-hidden="true" class="sn-service-mark '+esc(cls||'')+'" style="background-color:'+m.color+'">'+esc(m.text)+'</span>';}
  root.SubscriptionNoteIcons={mark,html};
  if(typeof module==='object'&&module.exports)module.exports=root.SubscriptionNoteIcons;
})(typeof window!=='undefined'?window:globalThis);
