// Isolated browser QA fixture. Never connects to the user's database.
const qaUser={id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'qa@example.test',app_metadata:{},user_metadata:{full_name:'Planner QA'},created_at:'2026-10-12T00:00:00Z'};
localStorage.setItem('theme','dark');
localStorage.setItem('sb-lifetracker-qa-auth-token',JSON.stringify({access_token:'qa-token',refresh_token:'qa-refresh',token_type:'bearer',expires_in:86400,expires_at:Math.floor(Date.now()/1000)+86400,user:qaUser}));
const base={user_id:qaUser.id,description:null,status:'todo',priority:'medium',is_recurring:false,position:0,completed_at:null,created_at:'2026-10-12T00:00:00Z',updated_at:'2026-10-12T00:00:00Z',is_academic:false};
const meta=(pattern,category,class_id,start_date,duration)=>`metadata:v1:${JSON.stringify({pattern,category,class_id,start_date,duration})}`;
window.qaTasks=[{...base,id:'month-task',title:'Month research',due_date:'2026-10-31',recurrence_pattern:meta('planner:{"kind":"task","scope":"month","anchor":"2026-10-01"}','academic','madr3012','2026-10-01','month')},{...base,id:'legacy-week',title:'Legacy week task',due_date:null,recurrence_pattern:'planner:{"kind":"task","scope":"week","anchor":"2026-10-12"}'},{...base,id:'past-task',title:'Overdue essay',due_date:'2026-10-05',recurrence_pattern:meta(null,'academic','csci3081w','2026-10-02','custom')}];
window.qaKV={finance:{transactions:[{id:'tx-original',type:'expense',amount:20,category:'Food',date:'2026-10-12',note:'Existing lunch'}],goals:[],recurring:[],buckets:[],startingBalance:1000,startingBalanceDate:'2026-10-01',monthlyIncome:0,budgets:{}}};
window.qaVersions={finance:'2026-10-12T00:00:00.000Z'};
window.qaTasks.push({...base,id:'legacy-course',title:'MADR 3012 Lecture',description:'10:00 - 11:00',due_date:'2026-10-13',recurrence_pattern:null},{...base,id:'span-class',title:'SPAN 1001 Class',description:'12:00 - 13:00',due_date:'2026-10-13',recurrence_pattern:meta(null,'academic','span1001',null,'day')});
window.qaRequests=[];
window.qaFailFinance=false;
const originalFetch=window.fetch;
window.fetch=async(input,init={})=>{
 const url=new URL(typeof input==='string'?input:input.url||String(input),location.origin);
 if(url.hostname!=='lifetracker-qa.supabase.co')return originalFetch(input,init);
 const method=init.method||'GET'; window.qaRequests.push({path:url.pathname,method});
 await new Promise(r=>setTimeout(r,100));
 const headers={'content-type':'application/json'};
 const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(url.pathname.includes('/auth/'))return result(qaUser);
 if(url.pathname.endsWith('/tasks')){
  const id=url.searchParams.get('id')?.replace('eq.','');
  if(method==='POST'){const row={...base,...JSON.parse(init.body),id:crypto.randomUUID()};window.qaTasks.push(row);return result(row)}
  if(method==='PATCH'){const row=window.qaTasks.find(t=>t.id===id);Object.assign(row,JSON.parse(init.body));return result(row)}
  if(method==='DELETE'){window.qaTasks=window.qaTasks.filter(t=>t.id!==id);return new Response(null,{status:204})}
  return result(id?window.qaTasks.find(t=>t.id===id):window.qaTasks);
 }
 if(url.pathname.endsWith('/user_kv')){
  if(window.qaFailFinance)return result({message:'QA sync unavailable'},503);
  const key=url.searchParams.get('key')?.replace('eq.','');
  if(method==='POST'){
   const row=JSON.parse(init.body);
   if(window.qaKV[row.key] && new Headers(init.headers).get('prefer')?.includes('ignore-duplicates'))return result([]);
   window.qaKV[row.key]=row.data;window.qaVersions[row.key]=row.updated_at;
   return result([{data:row.data,updated_at:row.updated_at}]);
  }
  if(method==='PATCH'){
   const expected=url.searchParams.get('updated_at')?.replace('eq.','');
   if(expected!==window.qaVersions[key])return result([]);
   const row=JSON.parse(init.body);window.qaKV[key]=row.data;window.qaVersions[key]=row.updated_at;
   return result([{data:row.data,updated_at:row.updated_at}]);
  }
  return result(window.qaKV[key]?{data:window.qaKV[key],updated_at:window.qaVersions[key]||'2026-10-12T00:00:00.000Z'}:null);
 }
 return result([]);
};
