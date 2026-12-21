import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where } from 'firebase/firestore';
import { ref, getBytes, uploadString } from 'firebase/storage';
import fs from 'fs';
// Rules check for limited staff logins (scope). Run from the repo root with the emulators:
//   npm i --no-save @firebase/rules-unit-testing firebase
//   firebase emulators:exec --project demo-lwec --only firestore,storage "node functions/test/scope-rules-check.mjs"
const R=process.cwd()+'/';
const env = await initializeTestEnvironment({ projectId:'demo-lwec',
  firestore:{ rules: fs.readFileSync(R+'firestore.rules','utf8'), host:'127.0.0.1', port:8080 },
  storage:{ rules: fs.readFileSync(R+'storage.rules','utf8'), host:'127.0.0.1', port:9199 } });
await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore(), s=c.storage();
  await setDoc(doc(d,'mentors/johann'),{name:'Johann', role:'assessor', scope:['us12day'], progs:['PH']});
  await setDoc(doc(d,'mentors/zeriah'),{name:'Z', role:'assessor'});
  await setDoc(doc(d,'users/ph1'),{name:'PH stu', role:'student'});
  await setDoc(doc(d,'users/tg1'),{name:'TG stu', role:'student'});
  await setDoc(doc(d,'users/johann'),{name:'Johann', role:'mentor'});
  await setDoc(doc(d,'enrol/us335815_ph1'),{uid:'ph1', cid:'us335815', prog:'PH', active:true});
  await setDoc(doc(d,'enrol/us335815_tg1'),{uid:'tg1', cid:'us335815', prog:'SAQA71549', active:true});
  for (const [k,c2,u] of [['us12day_ph1','us12day','ph1'],['us335802_tg1','us335802','tg1']]) {
    for (const col of ['results','progress','poeA','poeL','choice']) await setDoc(doc(d,col,k),{uid:u,cid:c2});
    await setDoc(doc(d,'attempts',k+'_m01_1'),{uid:u,cid:c2,mid:'m01'});
    await setDoc(doc(d,'answers',k+'_m01_1_1'),{uid:u,cid:c2,mid:'m01'});
    await setDoc(doc(d,'premarks',k+'_m01'),{uid:u,cid:c2});
    await setDoc(doc(d,'modfb',k+'_m01'),{uid:u,cid:c2});
    await setDoc(doc(d,'evidence','ev_'+u),{uid:u,cid:c2});
  }
  await setDoc(doc(d,'poeA/prog_ph1'),{uid:'ph1',cid:'prog'}); await setDoc(doc(d,'poeA/prog_tg1'),{uid:'tg1',cid:'prog'});
  await setDoc(doc(d,'agree/ph1'),{uid:'ph1'}); await setDoc(doc(d,'agree/tg1'),{uid:'tg1'});
  await setDoc(doc(d,'tests/us12day_m01_A'),{cid:'us12day'}); await setDoc(doc(d,'tests/us335802_m01_A'),{cid:'us335802'});
  await setDoc(doc(d,'testkeys/us12day_m01_A'),{cid:'us12day'}); await setDoc(doc(d,'testkeys/us335802_m01_A'),{cid:'us335802'});
  await setDoc(doc(d,'testkeys/oral_us12day'),{cid:'us12day'}); await setDoc(doc(d,'testkeys/oral_us335802'),{cid:'us335802'});
  await setDoc(doc(d,'courses/us12day/modules/m01'),{prev:''}); await setDoc(doc(d,'courses/us335802/modules/m01'),{prev:''});
  await setDoc(doc(d,'memos/us12day_m01'),{cid:'us12day'}); await setDoc(doc(d,'memos/us335802_m01'),{cid:'us335802'});
  await setDoc(doc(d,'staffdocs/us12day_conf_x'),{cid:'us12day',tier:'conf'}); await setDoc(doc(d,'staffdocs/us335802_conf_x'),{cid:'us335802',tier:'conf'});
  await setDoc(doc(d,'entries/e1'),{uid:'tg1'}); await setDoc(doc(d,'sessions/s1'),{uid:'tg1'}); await setDoc(doc(d,'contactlog/c1'),{uid:'tg1'});
  await setDoc(doc(d,'invites/CODE1'),{cid:'us335815'}); await setDoc(doc(d,'privrecs/r1'),{title:'x'});
  for (const p of ['course/us12day/g.pdf','course/us335802/g.pdf','evidence/ph1/x/a.jpg','evidence/tg1/x/a.jpg','staff/us12day/conf/a.pdf','staff/us335802/conf/a.pdf','staff/us12day/fac/a.pdf'])
    await uploadString(ref(s,p),'x');
});
let fails=0; const t=async(name,p,ok)=>{ try{ await (ok?assertSucceeds(p):assertFails(p)); console.log('ok  ',name); }catch(e){ fails++; console.log('FAIL',name, e.message.slice(0,200)); } };
const J=env.authenticatedContext('johann'), Z=env.authenticatedContext('zeriah'), S=env.authenticatedContext('ph1');
const jd=J.firestore(), zd=Z.firestore(), js=J.storage(), zs=Z.storage();
// Johann allowed
await t('J own mentor', getDoc(doc(jd,'mentors/johann')), true);
await t('J users PH', getDoc(doc(jd,'users/ph1')), true);
await t('J users TG', getDoc(doc(jd,'users/tg1')), false);
await t('J users list', getDocs(collection(jd,'users')), false);
await t('J enrol list PH', getDocs(query(collection(jd,'enrol'),where('cid','==','us335815'),where('prog','in',['PH']))), true);
await t('J enrol list all', getDocs(query(collection(jd,'enrol'),where('cid','==','us335815'))), false);
await t('J enrol get TG', getDoc(doc(jd,'enrol/us335815_tg1')), false);
for (const col of ['results','progress','poeA','poeL','choice']) {
  await t('J get '+col+' PH', getDoc(doc(jd,col,'us12day_ph1')), true);
  await t('J get '+col+' TG', getDoc(doc(jd,col,'us335802_tg1')), false);
  await t('J list '+col+' scoped', getDocs(query(collection(jd,col),where('cid','in',['us12day']))), true);
  await t('J list '+col+' all', getDocs(collection(jd,col)), false);
}
for (const col of ['premarks','modfb','evidence']) {
  await t('J list '+col+' scoped', getDocs(query(collection(jd,col),where('cid','in',['us12day']))), true);
  await t('J list '+col+' all', getDocs(collection(jd,col)), false);
}
await t('J attempts get PH', getDoc(doc(jd,'attempts/us12day_ph1_m01_1')), true);
await t('J attempts get TG', getDoc(doc(jd,'attempts/us335802_tg1_m01_1')), false);
await t('J answers query PH', getDocs(query(collection(jd,'answers'),where('cid','==','us12day'),where('uid','==','ph1'),where('mid','==','m01'))), true);
await t('J answers query TG', getDocs(query(collection(jd,'answers'),where('cid','==','us335802'),where('uid','==','tg1'))), false);
await t('J tests PH', getDoc(doc(jd,'tests/us12day_m01_A')), true);
await t('J tests TG', getDoc(doc(jd,'tests/us335802_m01_A')), false);
await t('J testkeys PH', getDoc(doc(jd,'testkeys/us12day_m01_A')), true);
await t('J testkeys TG', getDoc(doc(jd,'testkeys/us335802_m01_A')), false);
await t('J oral PH', getDoc(doc(jd,'testkeys/oral_us12day')), true);
await t('J oral TG', getDoc(doc(jd,'testkeys/oral_us335802')), false);
await t('J modules PH', getDocs(collection(jd,'courses/us12day/modules')), true);
await t('J modules TG', getDocs(collection(jd,'courses/us335802/modules')), false);
await t('J memos PH', getDoc(doc(jd,'memos/us12day_m01')), true);
await t('J memos TG', getDoc(doc(jd,'memos/us335802_m01')), false);
await t('J staffdocs scoped', getDocs(query(collection(jd,'staffdocs'),where('cid','in',['us12day']))), true);
await t('J staffdocs all', getDocs(collection(jd,'staffdocs')), false);
await t('J poeA prog PH', getDoc(doc(jd,'poeA/prog_ph1')), true);
await t('J poeA prog TG', getDoc(doc(jd,'poeA/prog_tg1')), false);
await t('J agree PH', getDoc(doc(jd,'agree/ph1')), true);
await t('J agree TG', getDoc(doc(jd,'agree/tg1')), false);
await t('J mark PH', updateDoc(doc(jd,'results/us12day_ph1'),{'marks.m01':{outcome:'C'}}), true);
await t('J mark TG', updateDoc(doc(jd,'results/us335802_tg1'),{'marks.m01':{outcome:'C'}}), false);
await t('J poeA write PH', setDoc(doc(jd,'poeA/us12day_ph1'),{uid:'ph1',cid:'us12day',f:{x:1}},{merge:true}), true);
await t('J poeA write TG', setDoc(doc(jd,'poeA/us335802_tg1'),{uid:'tg1',cid:'us335802',f:{x:1}},{merge:true}), false);
await t('J course write', setDoc(doc(jd,'courses/us12day'),{x:1},{merge:true}), false);
await t('J entries', getDoc(doc(jd,'entries/e1')), false);
await t('J sessions', getDocs(collection(jd,'sessions')), false);
await t('J contactlog', getDocs(collection(jd,'contactlog')), false);
await t('J invites', getDocs(collection(jd,'invites')), false);
await t('J privrecs', getDocs(collection(jd,'privrecs')), false);
await t('J enrol update PH', updateDoc(doc(jd,'enrol/us335815_ph1'),{active:false}), false);
await t('J own assessor', updateDoc(doc(jd,'users/johann'),{assessor:{name:'J'}}), true);
await t('J st course PH', getBytes(ref(js,'course/us12day/g.pdf')), true);
await t('J st course TG', getBytes(ref(js,'course/us335802/g.pdf')), false);
await t('J st evidence PH', getBytes(ref(js,'evidence/ph1/x/a.jpg')), true);
await t('J st evidence TG', getBytes(ref(js,'evidence/tg1/x/a.jpg')), false);
await t('J st staff PH conf', getBytes(ref(js,'staff/us12day/conf/a.pdf')), true);
await t('J st staff TG conf', getBytes(ref(js,'staff/us335802/conf/a.pdf')), false);
await t('J st upload course', uploadString(ref(js,'course/us12day/new.pdf'),'x'), false);
// Zeriah full
await t('Z users TG', getDoc(doc(zd,'users/tg1')), true);
await t('Z users list', getDocs(collection(zd,'users')), true);
await t('Z results all', getDocs(collection(zd,'results')), true);
await t('Z enrol all', getDocs(query(collection(zd,'enrol'),where('cid','==','us335815'))), true);
await t('Z entries', getDoc(doc(zd,'entries/e1')), true);
await t('Z testkeys TG', getDoc(doc(zd,'testkeys/us335802_m01_A')), true);
await t('Z st course TG', getBytes(ref(zs,'course/us335802/g.pdf')), true);
await t('Z st staff TG', getBytes(ref(zs,'staff/us335802/conf/a.pdf')), true);
await t('Z st evidence TG', getBytes(ref(zs,'evidence/tg1/x/a.jpg')), true);
// student
await t('S own results', getDoc(doc(S.firestore(),'results/us12day_ph1')), true);
await t('S other results', getDoc(doc(S.firestore(),'results/us335802_tg1')), false);
await t('S users other', getDoc(doc(S.firestore(),'users/tg1')), false);
console.log(fails? fails+' FAILED':'ALL PASSED');
await env.cleanup(); process.exit(fails?1:0);
