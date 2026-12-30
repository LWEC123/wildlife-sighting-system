// Takes the pictures of the portal guide. SHOTS = folder for the pictures; MATERIAL = folder with guide.pdf, slides.pdf, test.pdf, sheet.docx and video.webm of any module.
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { chromium } = require('playwright'); const fs=require('fs');
process.env.FIREBASE_STORAGE_EMULATOR_HOST = process.env.FIREBASE_STORAGE_EMULATOR_HOST || '127.0.0.1:9199';
initializeApp({ projectId: 'demo-lwec', storageBucket: 'demo-lwec.appspot.com' });
const db = getFirestore(), OUT = process.env.SHOTS, MED = process.env.MATERIAL + '/';
const NAME='Jou Naam', MAIL='jou.naam@example.com', CODE='K7PM3QXR9B', c='us12day';
const titles=['History in the Making','Hunting Ethics','Professional Hunting Administration','Hunt Economics','Marketing and Promotion','Client Relations and Pre-Hunt Planning','Hunting with the Client','Hunting Techniques','Hunting Methods','Spoor Identification','Tracking Techniques','Shot Placement'];
(async () => {
  const bk=getStorage().bucket();
  for (const [f,n,t] of [['guide.pdf','M01_Guide.pdf','application/pdf'],['slides.pdf','M01_Slides.pdf','application/pdf'],['test.pdf','M01_Test.pdf','application/pdf'],['sheet.docx','M01_Answer_Sheet.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],['video.webm','M01_Video.webm','video/webm']])
    await bk.upload(MED+f,{destination:'course/us12day/'+n, metadata:{contentType:t}, resumable:false});
  await db.doc('courses/'+c).set({title:'12-Day Professional Hunter Nature Conservation Course',code:'PH12DAY',nmods:30,titles:titles.concat(['Trophy Photography','Trophy Skinning and Handling','Trophy Estimation','Rowland Ward Measuring','SCI Measuring System','Firearms and Ammunition','Ballistics','Sighting of the Rifle','Rifle Handling','Bird Hunting and Shotgun Actions','Bow Hunting','Hunting Facilities','Hunting Equipment','First Aid Basics','Nature General and Biodiversity','Species Identification','Provincial Legislation','National Legislation']),published:true,open:true,order:50});
  const s='storage:course/us12day/';
  for(let i=1;i<=30;i++) await db.doc('courses/'+c+'/modules/m'+String(i).padStart(2,'0')).set({n:i,prev:'',classOpen:false,guide:s+'M01_Guide.pdf',slides:s+'M01_Slides.pdf',video:s+'M01_Video.webm',test:s+'M01_Test.pdf',sheet:s+'M01_Answer_Sheet.docx',otest:{vers:['A'],time:60}});
  await db.doc('tests/'+c+'_m01_A').set({cid:c,mid:'m01',ver:'A',prev:'',time:60,pass:70,questions:[
    {n:1,type:'MC',marks:2,text:'Example question: which of these animals is a bird?',options:['Kudu','Lilac-breasted roller','Warthog','Leopard'],tags:[]},
    {n:2,type:'WRITTEN',marks:2,text:'Example question: name two things you take with you into the field.',tags:[]}]});
  await db.doc('invites/'+CODE).set({code:CODE,cid:'us335815',prog:'PH',name:NAME,claimedBy:null,at:Timestamp.now()});
  const b=await chromium.launch(), ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'en-ZA',timezoneId:'Africa/Johannesburg'});
  await ctx.route(/gstatic\.com\/firebasejs\/11\.10\.0\/(.*)$/, r=>r.fulfill({path:process.env.FBJS+'/'+r.request().url().split('/').pop(),contentType:'text/javascript'}));
  await ctx.route(/cdnjs\.cloudflare\.com\/.*pdf.*\/(pdf[^/]*\.js)/, r=>{ const f=r.request().url().split('/').pop(); r.fulfill({path:process.env.PDFJS+'/build/'+f,contentType:'text/javascript'}); });
  const pg=await ctx.newPage(); pg.setDefaultTimeout(20000);
  pg.on('pageerror',e=>console.log('pageerror',e.message)); pg.on('dialog',d=>{console.log('DIALOG',d.type(),d.message()); d.accept();});
  // mark: [selector or element-text finder, label]
  async function shot(name, marks=[], opt={}){
    if(opt.top) await pg.evaluate(([q,off])=>{const e=document.querySelector(q); window.scrollTo(0, e.getBoundingClientRect().top+scrollY-off);},[opt.top,opt.off??90]);
    await pg.waitForTimeout(500);
    const miss=await pg.evaluate(ms=>{ const out=[]; document.querySelectorAll('.gmk').forEach(x=>x.remove());
      ms.forEach(([q,lab])=>{ const e=document.querySelector(q); if(!e){out.push(q);return;} const r=e.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) out.push('off '+q);
        const d=document.createElement('div'); d.className='gmk'; d.style.cssText=`position:fixed;z-index:99999;left:${Math.max(2,r.left-4)}px;top:${r.top-3}px;width:${Math.min(innerWidth-4-Math.max(2,r.left-4),r.width+8)}px;height:${r.height+6}px;border:4px solid #d6249f;border-radius:12px;box-sizing:border-box;pointer-events:none;box-shadow:0 0 0 2px #fff`;
        if(lab) d.innerHTML=`<span style="position:absolute;right:-13px;top:-24px;min-width:30px;height:30px;line-height:30px;border-radius:15px;background:#d6249f;color:#fff;font:700 18px/30px Inter,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff">${lab}</span>`;
        document.body.appendChild(d); }); return out; },marks);
    if(miss.length) console.log('MARK PROBLEM',name,miss);
    await pg.screenshot({path:OUT+'/'+name+'.png'}); await pg.evaluate(()=>document.querySelectorAll('.gmk').forEach(x=>x.remove()));
    if(opt.full) await pg.screenshot({path:OUT+'/full-'+name+'.png',fullPage:true});
    console.log('shot',name);
  }
  const tag=(sel,txt,id)=>pg.evaluate(([s,t,i])=>{document.querySelectorAll('[data-g="'+i+'"]').forEach(x=>x.removeAttribute('data-g')); const e=[...document.querySelectorAll(s)].filter(x=>x.offsetParent&&x.textContent.includes(t))[0]; if(e) e.dataset.g=i; else throw new Error('no '+t);},[sel,txt,id]);
  await pg.goto('http://127.0.0.1:8765/LWECCourses.html'); await pg.waitForSelector('#li_email',{state:'visible'}); await pg.waitForTimeout(1500);
  await pg.fill('#li_email',MAIL); await pg.fill('#li_pass','secret123'); await pg.evaluate(()=>document.activeElement.blur()); await tag('.authlinks a','Forgot','fg'); await shot('01b-login',[['#li_email','1'],['#li_pass','2'],['#li_btn','3']]); await pg.fill('#li_email',''); await pg.fill('#li_pass',''); await tag('.authlinks a','Create your account','reg'); await shot('01-signin',[['[data-g=reg]','']],{full:1});
  await pg.click('[data-g=reg]'); await pg.fill('#rg_code','K7PM-3QXR-9B'); await pg.fill('#rg_name',NAME); await pg.fill('#rg_email',MAIL); await pg.fill('#rg_pass','secret123'); await pg.fill('#rg_pass2','secret123');
  await pg.evaluate(()=>document.activeElement.blur());
  await shot('02-register',[['#rg_code','1'],['#rg_name','2'],['#rg_email','3'],['#rg_pass','4'],['#rg_pass2','5'],['#rg_btn','6']],{top:'#authReg',off:6,full:1});
  await pg.click('#rg_btn'); await pg.waitForSelector('#agreeCard',{state:'visible'}); await pg.waitForTimeout(4500);
  await shot('03a-agree',[],{full:1});
  await pg.fill('#ag_name',NAME); await pg.check('#ag_ok'); await pg.evaluate(()=>document.activeElement.blur());
  await shot('03-agree',[['#ag_name','1'],['label:has(#ag_ok)','2'],['#ag_btn','3']],{top:'#ag_name',off:330});
  await pg.click('#ag_btn'); await pg.waitForSelector('#courseCards .btn'); await pg.waitForTimeout(6000);
  await shot('04-courses',[['#courseCards .btn','']],{full:1});
  await pg.click('#courseCards .btn'); await pg.waitForSelector('#mod-m01'); await pg.waitForTimeout(1500);
  await shot('05-modules',[['#mod-m01 .mh','']],{top:'#mod-m01',off:150,full:1});
  await pg.click('#mod-m01 .mh'); await pg.waitForSelector('#mb-m01 .item'); await pg.waitForTimeout(1500);
  await shot('06-module',[],{full:1,top:'#mod-m01',off:70});
  await tag('#mb-m01 .item','Learner guide','g1'); await tag('#mb-m01 .item button','Load the video','g2');
  await shot('07-material',[['[data-g=g1] button','1'],['[data-g=g2]','2']],{top:'[data-g=g1]',off:120});
  await pg.click('[data-g=g1] button'); await pg.waitForSelector('#vBody canvas'); await pg.waitForTimeout(3000); await tag('#viewer button','','vx'); await shot('08-guide',[]);
  console.log('viewer buttons',await pg.$$eval('#viewer button',b=>b.map(x=>x.outerHTML)));
  await pg.evaluate(()=>closeViewer()); await pg.waitForTimeout(500);
  await tag('#mb-m01 .item button','Load the video','g2'); await pg.click('[data-g=g2]'); await pg.waitForSelector('#mb-m01 video'); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{const v=document.querySelector('#mb-m01 video'); v.currentTime=0;}); await tag('#mb-m01 .item','Module video','g3');
  await shot('09-video',[],{top:'[data-g=g3]',off:120});
  const uid=(await db.collection('users').get()).docs[0].id;
  await db.doc('progress/'+c+'_'+uid).set({uid,cid:c,mods:{m01:{watch:{video:{pct:100,pos:0,dur:40,sec:40}}}}},{merge:true});
  await pg.reload(); await pg.waitForSelector('#courseCards .btn'); await pg.waitForTimeout(1000); await pg.click('#courseCards .btn'); await pg.waitForSelector('#mod-m01'); await pg.waitForTimeout(1500); await pg.click('#mod-m01 .mh'); await pg.waitForSelector('#otGo-m01'); await pg.waitForTimeout(1500);
  await pg.check('#otOk-m01'); await shot('10-test-start',[['label:has(#otOk-m01)','1'],['#otGo-m01','2']],{top:'#otGo-m01',off:560,full:1});
  await pg.click('#otGo-m01'); await pg.waitForSelector('#otBtn-m01'); await pg.click('#oq-m01-1'); await pg.waitForTimeout(800);
  await shot('11-question',[['label:has(#oq-m01-1)','1'],['#otBtn-m01','2']],{top:'#ot-m01',off:130});
  await pg.click('#otBtn-m01'); await pg.waitForSelector('#oq-m01-w'); await pg.fill('#oq-m01-w','Water and a first aid kit.'); await pg.evaluate(()=>document.activeElement.blur());
  await shot('12-last',[['#oq-m01-w','1'],['#otBtn-m01','2']],{top:'#ot-m01',off:130});
  await pg.click('#otBtn-m01'); await pg.waitForFunction(()=>/awaiting|handed in/i.test(document.querySelector('#mod-m01').innerText)); await pg.waitForTimeout(1500);
  await shot('13-handed',[],{top:'#mod-m01',off:70}); await pg.waitForTimeout(4000);
  await tag('#mb-m01 h3','Module quiz','q'); await shot('13b-handed',[],{top:'[data-g=q]',off:120,full:1});
  await pg.setInputFiles('#sh-m01',{name:'My answer sheet.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(process.cwd()+'/kingfisherandelephant.jpg')});
  await shot('14-upload',[['#sh-m01','1'],['#shb-m01','2']],{top:'#sh-m01',off:300});
  await pg.click('#shb-m01'); await pg.waitForFunction(()=>/uploaded \d/.test(document.querySelector('#mb-m01').innerText)); await pg.waitForTimeout(800);
  await tag('#mb-m01 .item','My answer sheet','up'); await shot('15-uploaded',[['[data-g=up]','']],{top:'[data-g=up]',off:300});
  await pg.evaluate(()=>showTab('evidence')); await pg.waitForTimeout(800); await shot('16-evidence',[],{full:1}); console.log('ev opts',await pg.$$eval('#ev_us option',o=>o.map(x=>x.textContent)));
  await pg.evaluate(()=>showTab('course')); await pg.waitForTimeout(500); await pg.evaluate(()=>{backToList();}); await pg.click('#courseCards .btn'); await pg.waitForTimeout(1500);
  await shot('17-stuck',[['#courseView .stuckb','']],{}); await pg.click('#courseView .stuckb'); await pg.waitForTimeout(1500); await shot('18-stuckopen',[],{});
  await db.doc('results/'+c+'_'+uid).set({uid,cid:c,passed:{m01:true},marks:{m01:{outcome:'C',by:'LWEC Assessor',at:Timestamp.now(),att:1,total:4,max:4,good:'Well done.'}}});
  await pg.reload(); await pg.waitForSelector('#courseCards .btn'); await pg.waitForTimeout(1000); await pg.click('#courseCards .btn'); await pg.waitForTimeout(2000); await shot('19-competent',[['#mod-m01 .mh','']],{top:'#mod-m01',off:150});
  await b.close(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
