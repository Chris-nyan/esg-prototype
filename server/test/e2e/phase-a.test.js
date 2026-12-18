const API=process.env.TEST_API; let pass=0, fail=0;
const check=(n,c,x='')=>{ if(c){pass++;console.log('  ✓ '+n);} else {fail++;console.log('  ✗ '+n+' '+x);} };
const call=async(m,u,b,t)=>{const r=await fetch(API+u,{method:m,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined});let d=null;const ct=r.headers.get('content-type')||'';if(ct.includes('json')){try{d=await r.json();}catch{}}else{d=Buffer.from(await r.arrayBuffer());}return {status:r.status,data:d,headers:r.headers};};
(async()=>{
  const tok=(await call('POST','/api/auth/login',{email:'chris@recyglo.com',password:'password123'})).data.token;
  console.log('Setup: entities & sites');
  const meta=(await call('GET','/api/carbon/meta',null,tok)).data;
  check('meta: 6 site types, 15 Scope 3 categories', Object.keys(meta.siteTypes).length===6 && meta.scope3Categories.length===15);
  const ent=(await call('POST','/api/carbon/entities',{name:'JV Co',ownershipPct:40},tok)).data;
  check('entity created (40%)', ent.ownershipPct===40);
  check('bad ownership rejected', (await call('POST','/api/carbon/entities',{name:'x',ownershipPct:140},tok)).status===400);
  const hq=(await call('POST','/api/carbon/sites',{name:'Bangkok HQ',country:'TH',siteType:'office'},tok)).data;
  const plant=(await call('POST','/api/carbon/sites',{name:'Rayong Plant',country:'TH',siteType:'factory',entityId:ent.id},tok)).data;
  check('sites with types and entity', hq.siteType==='office' && plant.entityId===ent.id);
  check('unknown site type rejected', (await call('POST','/api/carbon/sites',{name:'x',siteType:'castle'},tok)).status===400);
  const inv=(await call('POST','/api/carbon/inventories',{year:2026,baseYear:2026},tok)).data;

  console.log('Screening & checks');
  let ch=(await call('GET',`/api/carbon/inventories/${inv.id}/checks`,null,tok)).data;
  check('no screening flagged', ch.issues[0].type==='no_screening');
  const scr=await call('PUT',`/api/carbon/inventories/${inv.id}/screening`,{sites:{[hq.id]:['electricity'],[plant.id]:['electricity','stationary_fuel'],'not-a-site':['electricity']},scope3:{'5':{relevant:true,reason:'Waste handled by RecyGlo'},'1':{relevant:false,reason:'Not quantified this year'}}},tok);
  check('screening saved (foreign site ignored)', scr.status===200 && Object.keys(scr.data.screening.sites).length===2 && scr.data.screening.scope3['5'].relevant===true);
  const add=(b)=>call('POST',`/api/carbon/inventories/${inv.id}/activities`,b,tok);
  for (const m of [1,2,3,4]) await add({siteId:hq.id,month:m,sourceType:'electricity',quantity:10000,unit:'kWh'});
  await add({siteId:hq.id,month:5,sourceType:'electricity',quantity:90000,unit:'kWh'}); // spike
  await add({siteId:hq.id,month:6,sourceType:'electricity',quantity:10000,unit:'kWh'});
  await add({siteId:hq.id,month:6,sourceType:'electricity',quantity:10000,unit:'kWh'}); // duplicate
  await add({siteId:hq.id,month:1,sourceType:'refrigerant',itemKey:'R-32',quantity:2,unit:'kg'}); // not screened
  ch=(await call('GET',`/api/carbon/inventories/${inv.id}/checks`,null,tok)).data;
  const types=(t)=>ch.issues.filter(i=>i.type===t);
  check('completeness = 6/36 cells = 17%', ch.expectedCells===36 && ch.filledCells===6 && ch.completenessPct===17, JSON.stringify({e:ch.expectedCells,f:ch.filledCells,p:ch.completenessPct}));
  check('missing months listed (HQ Jul–Dec estimable)', types('missing').filter(i=>i.siteId===hq.id).length===6 && types('missing').find(i=>i.siteId===hq.id).estimate);
  check('spike detected in May (9x)', types('outlier').some(i=>i.month===5 && i.ratio===9), JSON.stringify(types('outlier')));
  check('duplicate detected', types('duplicate').length===1);
  check('unscreened refrigerant flagged', types('not_screened').some(i=>i.sourceType==='refrigerant'));
  check('TH grid factor review flagged', types('factor_review').length===1);

  console.log('Gap fill');
  const gf=await call('POST',`/api/carbon/inventories/${inv.id}/gap-fill`,{siteId:hq.id,sourceType:'electricity',itemKey:'grid',unit:'kWh',month:7},tok);
  check('estimated July = median of recorded months (10,000)', gf.status===201 && gf.data.origin==='gap_fill' && gf.data.dataQuality==='estimated' && gf.data.quantity===10000, JSON.stringify(gf.data&&{q:gf.data.quantity}));
  check('gap fill on filled month -> 409', (await call('POST',`/api/carbon/inventories/${inv.id}/gap-fill`,{siteId:hq.id,sourceType:'electricity',itemKey:'grid',unit:'kWh',month:7},tok)).status===409);
  check('gap fill needs ≥3 months -> 400', (await call('POST',`/api/carbon/inventories/${inv.id}/gap-fill`,{siteId:plant.id,sourceType:'stationary_fuel',itemKey:'diesel',unit:'L',month:1},tok)).status===400);

  console.log('Import');
  let imp=await call('POST',`/api/carbon/inventories/${inv.id}/activities/import`,{rows:[
    {site:'Rayong Plant',month:'Jan',sourceType:'stationary_fuel',itemKey:'diesel',quantity:'1,000',unit:'L'},
    {site:'Nowhere',month:2,sourceType:'electricity',quantity:5,unit:'kWh'},
    {site:'rayong plant',month:'ก.พ.',sourceType:'electricity',quantity:5,unit:'L'}]},tok);
  check('bad rows -> 400 with row numbers, nothing imported', imp.status===400 && imp.data.errors.length===2 && imp.data.errors[0].row===3, JSON.stringify(imp.data));
  imp=await call('POST',`/api/carbon/inventories/${inv.id}/activities/import`,{rows:[
    {site:'Rayong Plant',month:'Jan',sourceType:'stationary_fuel',itemKey:'diesel',quantity:'1,000',unit:'L'},
    {site:'rayong plant',month:'ก.พ.',sourceType:'electricity',quantity:20000,unit:'kWh',dataQuality:'Estimated'},
    {site:'Rayong Plant',month:'2026-03',sourceType:'electricity',quantity:20000,unit:'kWh'}]},tok);
  check('good file imports 3 rows (Thai month, 2026-03, "1,000")', imp.status===201 && imp.data.imported===3, JSON.stringify(imp.data));

  console.log('Equity share');
  const s1=(await call('GET',`/api/carbon/inventories/${inv.id}`,null,tok)).data.summary;
  await call('PATCH',`/api/carbon/inventories/${inv.id}`,{boundary:'equity_share'},tok);
  const s2=(await call('GET',`/api/carbon/inventories/${inv.id}`,null,tok)).data.summary;
  const plantKg=(sum)=>sum.bySite.find(r=>r.label==='Rayong Plant').kg;
  check('plant counted at 40% under equity share', Math.abs(plantKg(s2)-plantKg(s1)*0.4)<0.01 && s2.consolidation.equityAdjusted===true);
  check('HQ (no entity) still 100%', Math.abs(s2.bySite.find(r=>r.label==='Bangkok HQ').kg - s1.bySite.find(r=>r.label==='Bangkok HQ').kg)<0.01);

  console.log('Lock / unlock & change log');
  check('lock', (await call('POST',`/api/carbon/inventories/${inv.id}/lock`,null,tok)).status===200);
  check('unlock without reason -> 400', (await call('POST',`/api/carbon/inventories/${inv.id}/unlock`,{},tok)).status===400);
  check('unlock with reason', (await call('POST',`/api/carbon/inventories/${inv.id}/unlock`,{reason:'Correcting May meter reading'},tok)).status===200);
  const log=(await call('GET',`/api/carbon/inventories/${inv.id}/changes`,null,tok)).data;
  const acts=new Set(log.map(l=>l.action));
  check('change log has every action type', ['screening','activity_create','gap_fill','import','settings','lock','unlock'].every(a=>acts.has(a)), [...acts].join(','));
  check('unlock reason recorded with actor', log.find(l=>l.action==='unlock').summary.includes('Correcting May') && log[0].actorEmail==='chris@recyglo.com');
  check('settings change records before/after', log.find(l=>l.action==='settings').details.after.boundary==='equity_share');
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(1);});
