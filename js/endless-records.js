// STEP20.5 — local endless records; separate from progression saves.
const EndlessRecords=(()=>{
 const key='mogumogu.endless.records.v1',ruleset='endless-2',legacyRuleset='endless-1',limit=10;
 const number=v=>Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v))):0;
 const time=v=>Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,v)):0;
 const empty=()=>({version:1,bestWave:0,bestCleared:0,bestScore:0,entries:[]});
 function normalize(r){return {ruleset:r.ruleset===legacyRuleset?legacyRuleset:ruleset,score:number(r.score),wave:number(r.wave),cleared:number(r.cleared),kills:number(r.kills),bosses:number(r.bosses),seconds:time(r.seconds),eaten:number(r.eaten),maxDamage:number(r.maxDamage),gold:number(r.gold),date:typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(r.date)&&Number.isFinite(Date.parse(r.date))?r.date:'',loadout:Array.isArray(r.loadout)?r.loadout.filter(v=>Number.isInteger(v)&&v>=0&&v<7).slice(0,7):[],level:number(r.level)};}
 const compare=(a,b)=>b.score-a.score||b.cleared-a.cleared||b.wave-a.wave||b.bosses-a.bosses||b.kills-a.kills||a.seconds-b.seconds||a.date.localeCompare(b.date);
 let data=empty(),persist=true;
 try{const raw=localStorage.getItem(key);if(raw){const d=JSON.parse(raw);if(d.version!==1||!Array.isArray(d.entries))throw Error('record format');data.entries=d.entries.filter(r=>r&&(r.ruleset===ruleset||r.ruleset===legacyRuleset)&&typeof r.score==='number'&&Number.isFinite(r.score)).map(normalize).sort(compare).slice(0,limit);data.bestWave=Math.max(number(d.bestWave),...data.entries.map(r=>r.wave));data.bestCleared=Math.max(number(d.bestCleared),...data.entries.map(r=>r.cleared));data.bestScore=Math.max(number(d.bestScore),...data.entries.map(r=>r.score));}}catch(_){persist=false;}
 function add(raw){const r=normalize({...raw,ruleset}),newScore=r.score>data.bestScore,newWave=r.wave>data.bestWave,newClear=r.cleared>data.bestCleared;data.bestWave=Math.max(data.bestWave,r.wave);data.bestCleared=Math.max(data.bestCleared,r.cleared);data.bestScore=Math.max(data.bestScore,r.score);const entries=[...data.entries,r].sort(compare);const rank=entries.indexOf(r)+1;data.entries=entries.slice(0,limit);try{localStorage.setItem(key,JSON.stringify(data));persist=true;}catch(_){persist=false;}return {rank:rank<=limit?rank:null,newScore,newWave,newClear,persist};}
 return {key,ruleset,add,get data(){return {...data,entries:data.entries.map(r=>({...r,loadout:[...r.loadout]}))};},get persist(){return persist;}};
})();
