const fs=require('fs'), path=require('path');
const { PrismaClient } = require('@prisma/client');
const p=new PrismaClient(); const API=process.env.TEST_API; let pass=0, fail=0;
const check=(n,c,x='')=>{ if(c){pass++;console.log('  ✓ '+n);} else {fail++;console.log('  ✗ '+n+' '+x);} };
const call=async(m,u,b,t)=>{const r=await fetch(API+u,{method:m,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined});let d=null;const ct=r.headers.get('content-type')||'';if(ct.includes('json')){try{d=await r.json();}catch{}}else{d=Buffer.from(await r.arrayBuffer());}return {status:r.status,data:d,headers:r.headers};};
const lastLink=(to,kind)=>{const raw=fs.readFileSync(process.env.TEST_MAIL_LOG,'utf8');const m=raw.split('=====MSG=====').filter(x=>x.toLowerCase().includes('to: '+to)).pop()||'';const t=m.replace(/=\r?\n/g,'').replace(/=3D/g,'=');const mm=t.match(new RegExp('/'+kind+'/([A-Za-z0-9_-]{20,})'));return mm&&mm[1];};
(async()=>{
  console.log('Plans');
  const plans=(await call('GET','/api/billing/plans')).data;
  check('public plans: free/standard/pro with USD+THB, costs', plans.plans.map(x=>x.key).join()==='free,standard,pro' && plans.plans[1].monthly.thb===690 && plans.costs.report.base===1000);

  console.log('Free plan (new signup)');
  const email='free'+Date.now()+'@x.test';
  await call('POST','/api/auth/signup',{name:'F',email,password:'free-pass-1',companyName:'Free Co'});
  const tok=(await call('POST','/api/auth/verify-email',{token:lastLink(email,'verify-email')})).data.token;
  const co=(await p.user.findFirst({where:{email}})).companyId;
  check('signup has no trial', (await p.company.findUnique({where:{id:co}})).trialEndsAt===null);
  let cr=(await call('GET','/api/credits',null,tok)).data;
  check('Free: 1,000 credits granted once', cr.planKey==='free' && cr.balance===1000, JSON.stringify(cr));
  check('grant not repeated', (await call('GET','/api/credits',null,tok)).data.balance===1000);
  const st=(await call('GET','/api/billing/status',null,tok)).data;
  check('billing status has credits + access', st.credits.balance===1000 && st.hasAccess===true);

  // a report with 3 answered fields
  const u=await p.user.findFirst({where:{email}}); const ind=await p.industry.upsert({where:{name:'X'},update:{},create:{name:'X'}});
  const sv=await p.survey.create({data:{userId:u.id,companyId:co,industryId:ind.id}});
  const rep=await p.report.create({data:{surveyId:sv.id,companyId:co,framework:'gri',type:'standard',name:'Report A',periodFrom:new Date(),periodTo:new Date()}});
  await p.disclosureResponse.create({data:{reportId:rep.id,disclosureId:'2-1',answer:'a\n\nb\n\n\n\nc',isCompleted:true}});
  console.log('Outputs');
  let q=(await call('POST','/api/credits/quote',{refType:'report',refId:rep.id,format:'pdf'},tok)).data;
  check('quote: report, 3 rows, 1,000 credits', q.kind==='report' && q.rows===3 && q.cost===1000 && q.allowed, JSON.stringify(q));
  let ch=await call('POST','/api/credits/output',{refType:'report',refId:rep.id,format:'pdf'},tok);
  check('download (server-built PDF) -> charged, balance 0', ch.status===200 && ch.data.slice(0,5).toString()==='%PDF-' && ch.headers.get('x-credits-charged')==='1000' && ch.headers.get('x-credits-balance')==='0', String(ch.status));
  ch=await call('POST','/api/credits/output',{refType:'report',refId:rep.id,format:'pdf'},tok);
  check('re-download same version is free', ch.status===200 && ch.headers.get('x-credits-charged')==='0');
  await p.disclosureResponse.updateMany({where:{reportId:rep.id},data:{answer:'a\n\nb\n\nc\n\nd'}});
  ch=await call('POST','/api/credits/output',{refType:'report',refId:rep.id,format:'pdf'},tok);
  check('changed report -> charged again -> 402 insufficient', ch.status===402 && ch.data.code==='INSUFFICIENT_CREDITS');
  check('other company cannot quote my report', (await call('POST','/api/credits/quote',{refType:'report',refId:rep.id,format:'pdf'},(await call('POST','/api/auth/login',{email:'chris@recyglo.com',password:'password123'})).data.token)).status===404);
  // free row cap
  await p.company.update({where:{id:co},data:{creditBalance:5000}});
  await p.disclosureResponse.updateMany({where:{reportId:rep.id},data:{answer:Array.from({length:1200},(_, i)=>'x'+i).join('\n\n')}});
  ch=await call('POST','/api/credits/output',{refType:'report',refId:rep.id,format:'pdf'},tok);
  check('Free: over 1,000 rows -> upgrade needed (403)', ch.status===403 && ch.data.reason==='rows_over_free_limit');

  console.log('Limits on Free');
  check('Free: 1 user -> invite blocked', (await call('POST','/api/team/invitations',{email:'m'+Date.now()+'@x.test'},tok)).status===403);
  const cs=await call('POST','/api/carbon/sites',{name:'S1'},tok);
  check('Free: carbon module not in plan (403)', cs.status===403 && cs.data.code==='CARBON_NOT_IN_PLAN', JSON.stringify(cs.data));
  check('Free: carbon status says upgrade', (await call('GET','/api/carbon/status',null,tok)).data.enabled===false);

  console.log('AI credits');
  await p.company.update({where:{id:co},data:{creditBalance:50}});
  const ai=await call('POST','/api/surveys/get-ai-suggestions',{industries:['X']},tok);
  check('AI with 50 credits -> 402 (needs 100)', ai.status===402 && ai.data.need===100);
  await p.company.update({where:{id:co},data:{creditBalance:500}});
  const ai2=await call('POST','/api/surveys/get-ai-suggestions',{industries:['X']},tok);
  check('failed AI call (no Gemini key locally) is not charged', (await p.company.findUnique({where:{id:co}})).creditBalance===500, `status ${ai2.status}`);

  console.log('Complimentary Standard (launch offer)');
  await p.company.update({where:{id:co},data:{compPlanKey:'standard',compPlanUntil:new Date(Date.now()+90*864e5),creditPeriodEnd:null}});
  cr=(await call('GET','/api/credits',null,tok)).data;
  check('comp Standard: 10,000 allowance, limits 5/1/3', cr.planKey==='standard' && cr.balance===10000 && cr.limits.users===5 && cr.limits.sites===3, JSON.stringify(cr));
  for (const n of ['S1','S2','S3']) await call('POST','/api/carbon/sites',{name:n},tok);
  check('Standard: carbon on, 3 sites allowed', (await p.carbonSite.count({where:{companyId:co}}))===3);
  check('Standard: 4th site blocked', (await call('POST','/api/carbon/sites',{name:'S4'},tok)).status===403);
  check('Standard: extra entity blocked (1 entity)', (await call('POST','/api/carbon/entities',{name:'E'},tok)).status===403);
  const hist=(await call('GET','/api/credits/history',null,tok)).data;
  check('history: free grant, debits, expiry, comp grant', ['grant','debit','expire'].every(k=>hist.some(h=>h.kind===k)) && hist[0].reason.includes('complimentary'), hist.map(h=>h.kind+':'+h.delta).join(' '));

  console.log('Monthly reset, no rollover');
  await p.company.update({where:{id:co},data:{creditBalance:3210,creditPeriodEnd:new Date(Date.now()-1000)}});
  cr=(await call('GET','/api/credits',null,tok)).data;
  const h2=(await call('GET','/api/credits/history',null,tok)).data;
  check('expired period: 3,210 expire, fresh 10,000', cr.balance===10000 && h2[1].kind==='expire' && h2[1].delta===-3210);

  console.log('Pro overage');
  await p.company.update({where:{id:co},data:{subscriptionStatus:'active',plan:'Pro',creditPeriodEnd:new Date(Date.now()+20*864e5),creditBalance:60000}});
  for (let i=0;i<2500;i+=500) await p.esgMetric.createMany({data:Array.from({length:500},(_,j)=>({userId:u.id,companyId:co,metricKey:'m'+(i+j),value:'1'}))});
  q=(await call('POST','/api/credits/quote',{refType:'data_hub',format:'xlsx'},tok)).data;
  check('Pro snapshot 2,500 rows = 500 + 3×250 = 1,250', q.planKey==='pro' && q.rows===2500 && q.cost===1250, JSON.stringify({p:q.planKey,r:q.rows,c:q.cost}));
  check('legacy plan name Multi-Entity maps to Pro', await (async()=>{await p.company.update({where:{id:co},data:{plan:'Multi-Entity'}});return (await call('GET','/api/credits',null,tok)).data.planKey==='pro';})());
  console.log(`\n${pass} passed, ${fail} failed`); await p.$disconnect(); process.exit(fail?1:0);
})().catch(async e=>{console.error('CRASH',e);await p.$disconnect();process.exit(1);});
