const num=v=>typeof v==='number'&&isFinite(v);
const money=r=>!num(r)?'not stated':(r<0?'−':'')+(Math.abs(r)>=1e7?'₹'+(Math.abs(r)/1e7).toFixed(2)+' crore':'₹'+(Math.abs(r)/1e5).toFixed(1)+' lakh');
function date(s){let m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s),odd=false;
 if(!m){const d=/^(\d\d)\/(\d\d)\/(\d{4})$/.exec(s);if(d){m=[0,d[3],d[2],d[1]];odd=true}}
 if(!m)return null;const t=new Date(Date.UTC(m[1],m[2]-1,m[3]));
 return t.getUTCMonth()==m[2]-1&&t.getUTCDate()==+m[3]?{t,odd}:null}
const fyOf=t=>t.getUTCFullYear()-(t.getUTCMonth()<3);
const fy=y=>y+'–'+String((y+1)%100).padStart(2,'0');
const day=t=>t.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const UNIT={rupees:1,lakhs:1e5,crores:1e7};
const NEED={Incorporation:['capital_inr'],Accounts:['revenue','profit'],'Annual return':['shareholders'],'Share allotment':['shares','raised_inr'],'Loan registered':['amount_inr'],'Loan repaid':['amount_inr']};
const WHY={info:'It affects how the data was read, not what it says.',revision:'Two versions exist, so the choice affects the figures.',issue:'Read as supplied, it could mislead.',concern:'It may change your conclusion. Check the original document.',missing:'A gap can hide a change in the business.'};
const PERIODIC=/^(Accounts|Annual return)$/;
const period=v=>{const m=/^(\d{4})-(\d\d)$/.exec(v);return m&&(+m[1]+1)%100===+m[2]?+m[1]:null};
const same=(o,d)=>JSON.stringify(Object.keys(o).sort().map(k=>[k,k==='filed'&&d?+d.t:o[k]]));
function analyse(data){
 if(!data||!Array.isArray(data.filings))throw Error('The file needs a "filings" list.');
 if(!data.filings.length)throw Error('The filings list is empty. Add at least one filing.');
 if(data.filings.length>5000)throw Error('This page handles up to 5,000 filings.');
 const issues=[],flag=(kind,title,what,did)=>issues.push({kind,title,what,did,why:WHY[kind]});
 const exact=new Set(),ids=new Set(),list=[];
 data.filings.forEach((raw,i)=>{
  if(!raw||typeof raw!=='object')return flag('issue','Unreadable entry',`Entry ${i+1} is not a filing.`,'Left it out.');
  const d=date(raw.filed),ref=raw.id??`entry ${i+1}`,key=same(raw,d);
  if(d&&d.odd)flag('info','Different date format',`${ref} is dated ${raw.filed}.`,'Read it as day/month/year.');
  if(exact.has(key))return flag('issue','Duplicate record',`${ref} appears twice once dates are read the same way.`,'Counted it once. Both stay in the filing history.');
  exact.add(key);
  if(raw.id!=null){if(ids.has(raw.id))flag('issue','Same ID, different records',`${ref} is used by records that do not match.`,'Kept both.');ids.add(raw.id)}
  const f={...raw,ref,filedDate:d?d.t:null,reportedFY:period(raw.financial_year),eventFY:d?fyOf(d.t):null};
  if(!d)flag('issue','Invalid filing date',`${ref}: “${raw.filed??'none'}”.`,'Listed under date unknown.');
  if(raw.financial_year!=null&&f.reportedFY===null)flag('issue','Invalid financial year',`${ref}: “${raw.financial_year}”.`,'Kept it out of yearly comparisons.');
  else if(PERIODIC.test(raw.form)&&f.reportedFY===null)flag('missing','Reporting period not stated',`${ref} names no financial year.`,'Kept it out of yearly comparisons. The filing date was not used instead.');
  if(typeof raw.form!=='string'||!raw.form)flag('issue','Form type missing',`${ref} has no usable form type.`,'Listed it as filed.');
  for(const k of NEED[raw.form]||[]){
   if(raw[k]==null)flag('missing','Missing value',`${ref} has no ${k}.`,'Shown as not stated, never as zero.');
   else if(!num(raw[k]))flag('issue','Value is not a number',`${ref}: ${k} is “${raw[k]}”.`,'Did not use it.')}
  if(raw.form==='Accounts'&&num(raw.revenue)&&raw.revenue<0)flag('issue','Negative revenue',`${ref} reports revenue of ${raw.revenue}.`,'Shown as filed.');
  const named=n=>typeof n==='string'&&n.trim();
  if(/^Director /.test(raw.form)&&!named(raw.name))flag('issue','Incomplete director event',`${ref} names no director.`,'Did not change the board.');
  if(raw.form==='Incorporation'&&!(Array.isArray(raw.directors)&&raw.directors.length&&raw.directors.every(named)))flag('issue','Incomplete director list',`${ref} has missing or unreadable directors.`,'Used only readable names.');
  list.push(f)});
 if(!list.length)throw Error('No usable filings.');
 list.sort((a,b)=>(a.filedDate??8e15)-(b.filedDate??8e15));
 const board=new Set(),acc=new Map(),units=new Set();
 for(const f of list){
  const names=[].concat(f.form==='Incorporation'?f.directors:f.form==='Director joined'?f.name:[]).filter(n=>typeof n==='string'&&n.trim());
  names.forEach(n=>board.add(n));
  if(f.form==='Director left'&&f.name&&!board.delete(f.name))flag('issue','Director left who was not on the board',`${f.ref}: ${f.name}.`,'Kept the event as filed.');
  if(f.form!=='Accounts')continue;
  const u=UNIT[f.unit];if(u)units.add(f.unit);else flag('issue','Unknown unit',`${f.ref}: “${f.unit??'none'}”.`,'Did not use the amounts.');
  f.rev=u&&num(f.revenue)?f.revenue*u:null;f.pro=u&&num(f.profit)?f.profit*u:null;
  if(f.reportedFY===null)continue;
  const y=f.reportedFY,old=acc.get(y);
  if(old){f.revised=!!(old.filedDate&&f.filedDate>old.filedDate);
   flag(f.revised?'revision':'issue',`${f.revised?'Revised':'Conflicting'} accounts for ${fy(y)}`,`${old.ref}: revenue ${money(old.rev)}, profit ${money(old.pro)}. ${f.ref}: revenue ${money(f.rev)}, profit ${money(f.pro)}.`,f.revised?'Used the later filing.':'The dates cannot order them. Verify both.')}
  if(!old||f.filedDate||!old.filedDate)acc.set(y,f)}
 if(units.size>1)flag('info','Mixed units',`Accounts use ${[...units].join(', ')}.`,'Converted each to rupees.');
 for(const[y,f]of acc){const a=acc.get(y-1),b=acc.get(y+1);
  if(!(a?.rev>0&&b?.rev>0&&f.rev>0))continue;
  const r=f.rev/Math.sqrt(a.rev*b.rev);
  if(r<.1&&r*100>.4&&r*100<2.5){f.estimate={rev:f.rev*100,pro:f.pro===null?null:f.pro*100};
   flag('concern',`${fy(y)} may be in the wrong unit`,`${f.ref}: filed as revenue ${f.revenue} and profit ${f.profit} ${f.unit}. Revenue is about 1/100 of the years either side, and would fit between them if read as crores.`,'Kept the filed values and show the estimate separately. The original document has not been verified.')}}
 const periods=list.filter(f=>PERIODIC.test(f.form)&&f.reportedFY!==null).map(f=>f.reportedFY),years=[];
 if(periods.length){const lo=Math.min(...periods),hi=Math.max(...periods);
  if(hi-lo>100)throw Error('The years span more than a century. Check for a mistyped year.');
  for(let y=lo;y<=hi;y++)years.push(y)}
 for(const form of['Accounts','Annual return']){
  const have=new Set(list.filter(f=>f.form===form).map(f=>f.reportedFY)),gone=years.filter(y=>!have.has(y));
  if(have.size&&gone.length)flag('missing',`No ${form.toLowerCase()} for some years`,`Not in the supplied data for ${gone.map(fy).join(', ')}.`,'Left the gaps empty.')}
 if(acc.size){const last=Math.max(...acc.keys()),due=fyOf(new Date())-1;
  if(last<due)flag('missing','Latest accounts not in this data',`Last supplied: ${fy(last)}. None here for ${fy(due)}.`,'Do not read the latest figures as current.')}
 for(const r of list.filter(f=>f.form==='Loan repaid')){
  const l=list.find(f=>f.form==='Loan registered'&&f.lender===r.lender&&f.amount_inr===r.amount_inr);
  if(!l){r.doubt=true;flag('concern','Repayment without a matching loan',`${r.ref} matches no registered loan.`,'Showed it as filed.')}
  else if(r.filedDate&&l.filedDate&&r.filedDate<l.filedDate){r.doubt=true;flag('issue','Repayment dated before the loan',`${r.ref} is dated ${day(r.filedDate)}; ${l.ref} registered the loan on ${day(l.filedDate)}.`,'Kept both dates. Do not treat the loan as closed until checked.')}}
 return{company:typeof data.company==='string'&&data.company||'Unnamed company',note:data.note,list,acc,years,issues,board:[...board]}}
function metrics(f,prev){const ok=v=>typeof v==='number';
 return{margin:ok(f.pro)&&f.rev>0?f.pro/f.rev*100:null,
  growth:prev&&ok(f.rev)&&prev.rev>0?(f.rev/prev.rev-1)*100:null,
  change:prev&&ok(f.pro)&&ok(prev.pro)?f.pro-prev.pro:null}}
if(typeof module!=='undefined')module.exports={analyse,metrics};
