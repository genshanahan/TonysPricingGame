/* Pure economic model and state contract. No DOM or storage dependencies. */
(function(root){'use strict';
const keys=['farmgate','topup','fairtrade','emergency'], choices=[0,4,8], names=['Cocoa Crew','Choco Forge','Cocoa Circuit','Golden Pod'], rivals=[{name:'Cacao Works',cuts:[50,80]},{name:'Bonbon Collective',cuts:[25,75]},{name:'Pod & Bean',cuts:[15,45]}];
const levels=[{sacks:4,sale:14,farmgate:4,reference:6,fairtrade:1,emergency:0,target:24},{sacks:2,sale:14,farmgate:7,reference:6,fairtrade:1,emergency:1,target:24}];
const zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
const sum=o=>keys.reduce((n,k)=>n+o[k],0);
function econ(i){const l=levels[i],due={farmgate:l.sacks*l.farmgate,topup:l.sacks*Math.max(0,l.reference-l.farmgate),fairtrade:l.sacks*l.fairtrade,emergency:l.sacks*l.emergency};const revenue=l.sacks*l.sale,household=due.farmgate+due.topup+due.emergency,coop=due.fairtrade;return {...l,due,revenue,household,coop,profit:revenue-household-coop};}
function validDraft(i,d){return !!d&&typeof d==='object'&&Object.keys(d).length===4&&keys.every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)&&sum(d)<=econ(i).revenue&&(i!==0||d.emergency===0);}
function wrong(i,d){return keys.filter(k=>d[k]!==econ(i).due[k]);}
function setAmount(i,d,k,value){if(!keys.includes(k)||!validDraft(i,d)||!Number.isSafeInteger(value)||value<0)return null;const next={...d,[k]:value};return validDraft(i,next)?next:null;}
function parseAmount(raw){return typeof raw==='string'&&/^\d+$/.test(raw.trim())&&Number.isSafeInteger(Number(raw))?Number(raw):null;}
function sample(rng=Math.random){return rivals.map(r=>{const x=rng()*100;return x<r.cuts[0]?0:x<r.cuts[1]?4:8;});}
const totalProfit=()=>econ(0).profit+econ(1).profit;
function rank(rows,key){return [...rows].sort((a,b)=>b[key]-a[key]).map((r,i,a)=>({...r,rank:i&&r[key]===a[i-1][key]?1+a.findIndex(x=>x[key]===r[key]):i+1}));}
function results(name,extra,draw){if(!names.includes(name)||!choices.includes(extra)||!Array.isArray(draw)||draw.length!==3||!draw.every(x=>choices.includes(x)))throw Error('Invalid game results');const rows=[name,...rivals.map(r=>r.name)].map((company,i)=>{const payment=i?draw[i-1]:extra;return {company,you:i===0,payment,profit:totalProfit()-payment,income:econ(1).household+payment,gap:econ(1).target-econ(1).household-payment};});return {commercial:rank(rows,'profit'),households:rank(rows,'income')};}
function fresh(rng=Math.random){return {version:1,name:names[0],stage:0,view:0,drafts:[zero(),zero()],verified:[false,false],hints:[zero(),zero()],rivals:sample(rng),selection:null,extra:null,revealed:[false,false,false,false],notes:['','','',''],replay:false};}
function valid(s){try{if(!s||s.version!==1||!names.includes(s.name)||!Number.isInteger(s.stage)||s.stage<0||s.stage>10||!Number.isInteger(s.view)||s.view<0||s.view>s.stage||typeof s.replay!=='boolean')return false;
if(!Array.isArray(s.drafts)||s.drafts.length!==2||!s.drafts.every((d,i)=>validDraft(i,d)))return false;
if(!Array.isArray(s.verified)||s.verified.length!==2||!s.verified.every((v,i)=>typeof v==='boolean'&&(!v||wrong(i,s.drafts[i]).length===0)))return false;
if((s.stage>=2&&!s.verified[0])||(s.stage>=3&&!s.verified[1])||(s.stage<1&&s.verified[0])||(s.stage<2&&s.verified[1]))return false;
if(s.stage<2&&sum(s.drafts[1])!==0||s.stage===0&&sum(s.drafts[0])!==0)return false;
if(!Array.isArray(s.hints)||s.hints.length!==2||!s.hints.every((h,i)=>h&&Object.keys(h).length===4&&keys.every(k=>Number.isInteger(h[k])&&h[k]>=0&&h[k]<=3&&(s.stage>=i+1||h[k]===0))))return false;
if(!Array.isArray(s.rivals)||s.rivals.length!==3||!s.rivals.every(x=>choices.includes(x)))return false;
if(s.selection!==null&&!choices.includes(s.selection)||s.stage<3&&s.selection!==null)return false;
if(s.stage>=4?(!choices.includes(s.extra)||s.selection!==s.extra):s.extra!==null)return false;
if(!Array.isArray(s.revealed)||s.revealed.length!==4||!s.revealed.every((v,i)=>typeof v==='boolean'&&(s.stage>=i+6||!v)&&(s.stage<=i+6||v)))return false;
if(!Array.isArray(s.notes)||s.notes.length!==4||!s.notes.every((n,i)=>typeof n==='string'&&n.length<=12000&&(s.stage>=i+6||!n)))return false;
return !s.replay||s.stage>=3;
}catch{return false;}}
function advance(s){if(s.view<s.stage){s.view++;return true;}const n=s.stage;if(n===0||n===1&&s.verified[0]||n===2&&s.verified[1]||n===4||n===5||n>=6&&n<=9&&s.revealed[n-6]){s.view=++s.stage;return true;}return false;}
function verify(s,i){if(s.stage!==i+1||s.view!==s.stage||s.verified[i])return false;const bad=wrong(i,s.drafts[i]);if(bad.length){bad.forEach(k=>s.hints[i][k]=Math.min(3,s.hints[i][k]+1));return false;}s.verified[i]=true;return true;}
function commit(s){if(s.stage!==3||s.view!==3||!choices.includes(s.selection))return false;s.extra=s.selection;s.stage=s.view=4;return true;}
function replay(s){if(s.stage!==10)return false;Object.assign(s,{stage:3,view:3,selection:null,extra:null,revealed:[false,false,false,false],notes:['','','',''],replay:true});return true;}
const api={keys,choices,names,rivals,levels,zero,sum,econ,validDraft,wrong,setAmount,parseAmount,sample,totalProfit,rank,results,fresh,valid,advance,verify,commit,replay};if(typeof module!=='undefined')module.exports=api;else root.CocoaModel=api;
})(globalThis);
