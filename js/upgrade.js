'use strict';
// STEP 05: temporary run-only progression values and shop prices.
const UPGRADES=Object.freeze(STAT_REWARDS);
const SPECIALS=Object.freeze(SPECIAL_REWARDS.map(r=>r.recipe?{...r,name:r.name+' レシピ'}:r));
function pickOne(a){return a[Math.floor(Math.random()*a.length)];}
function pickDistinct(a,n){const pool=[...a],out=[];while(pool.length&&out.length<n)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out;}
// One run-only stat, one available special, and a guaranteed recovery option.
const RECOVERY={id:'restore',name:'HP回復',desc:'最大HPの30%を回復',apply:p=>{p.hp=Math.min(p.maxHP,p.hp+Math.ceil(p.maxHP*.30));}};
// STEP 12.8: separate effect, use case, and controls; no combat tuning.
const SKILL_HINTS=Object.freeze({
 attack:'通常弾・合成弾のダメージが増える。敵を早く倒したいときに。',
 fire:'通常弾の発射間隔が短くなる。合成弾の再使用時間は変わらない。',
 capacity:'頬袋にためられる種の容量が増える。モモの種は1個で容量2。',
 ammo:'果物を食べるたび、手に入る種が増える。空き容量まで補充。',
 heal:'果物を食べたときのHP回復量が増える。',
 food:'時間で出現する果物が早く湧く。出現数の上限は変わらない。',
 hp:'最大HPが増える。無料強化では現在HPも20増える。',
 move:'左右への移動が速くなり、敵の回避や食材の回収がしやすくなる。'
});
const RECIPE_HINTS=Object.freeze({sg:'敵が一列に並んだときや集団戦に。',sp:'近距離で複数の弾を当てたいときに。',sk:'地面や壁で反射させて広い範囲を攻撃。',gp:'重装型や一列に並んだ敵に。',gk:'反射する弾で継続的に攻撃。',pk:'敵が密集した場所を狙うと効果的。',so:'広がる弾が近くの敵へ曲がる。',go:'時間差の追尾連射。動く敵に。',po:'遠距離の硬い敵に。',ko:'地形で反射しながら敵を追う。'});
function recipeInfo(r){const n=r.burst??r.spread?.length??1;const effect=r.deploy?r.desc:r.pair.includes(5)?`${n}発 × ${r.damage} ダメージ ／ ${r.desc}`:r.id==='pk'?`直撃 ${r.damage} ／ 周囲 ${r.blastDamage} ダメージ`: `${n}発 × ${r.damage} ダメージ${r.maxHits?' ／ 各弾 最大'+r.maxHits+'体命中':''}${r.bounces?' ／ 各弾 最大'+r.bounces+'回反射':''}${r.homing?' ／ 追尾':''}`;return {effect,detail:RECIPE_HINTS[r.id],cost:'消費する種：'+r.pair.map((i,j)=>FOODS[i].name+' '+r.cost[j]+'個').join(' ＋ '),use:`${controlLabel("combo")} で発射 · 再使用 ${r.cooldown}秒`,note:'威力は攻撃力100%時。'};}
function rewardInfo(item,p){if(!item)return {};if(item.endless)return {effect:item.info(p),detail:item.desc,note:'エンドレス限定・繰り返し取得可能'};const pct=(n)=>Math.round(n*100)+'%';const arrow=(a,b)=>a+' → '+b;const stat={attack:()=>arrow(pct(p.attack),pct(p.attack+.2)),fire:()=>arrow(pct(p.fireRate),pct(p.fireRate+.2)),capacity:()=>arrow(p.capacity,p.capacity+5)+' 容量',ammo:()=>arrow('+'+p.ammoBonus,'+'+(p.ammoBonus+2))+' 個 / 食材',heal:()=>arrow(pct(p.healRate),pct(p.healRate+.25)),food:()=>arrow(pct(p.foodRate),pct(p.foodRate+.2)),hp:()=>arrow(p.maxHP,p.maxHP+20)+' 最大HP',move:()=>arrow(pct(p.moveRate),pct(p.moveRate+.15))};if(stat[item.id])return {effect:stat[item.id](),detail:SKILL_HINTS[item.id],note:'この挑戦中のみ有効'};
 const r=RECIPES.find(r=>r.id===item.id);if(r)return {...recipeInfo(r),note:'獲得後、合成弾装備から選択。威力は攻撃力100%時。'};
 if(item.id==='restore'){const amount=Math.min(p.maxHP-p.hp,Math.ceil(p.maxHP*.3));return {effect:`HP +${amount} ／ ${p.hp} → ${p.hp+amount}`,detail:'最大HPの30%を回復（最大HPまで）。',note:amount===0?'現在はHP満タンです。':'即時回復・能力値は増えません。'};}
 if(item.id==='double')return {effect:'空中でさらに1回ジャンプ',detail:'高い足場への移動や敵の回避に。着地で再使用可能。',use:'空中で '+controlLabel('jump'),note:'この挑戦中のみ有効'};
 if(item.id==='dash')return {effect:'0.2秒間、高速で移動',detail:'敵から離れる・果物を取りに行くときに。ダッシュ単体には無敵効果なし。',use:controlLabel('dash')+' · 再使用 1.4秒',note:'この挑戦中のみ有効'};
 if(item.id==='invDash')return {effect:'ダッシュ中は被ダメージ無効',detail:'敵や攻撃をすり抜けて回避できる。通常移動中は無敵にならない。',use:controlLabel('dash')+' · ダッシュの派生',note:'この挑戦中のみ有効'};
 if(item.id==='charge')return {effect:'射撃操作と武器性能が変化',detail:'スイカ・モモ・カボチャ：0.8秒長押し→離すと威力2.5倍。ミカン：執着追尾弾1発（1命中14・最大3回命中）。どちらも種2個。短押しは通常弾。イチゴ：確定会心弾。ココナッツ：要塞弾・盾25。',cost:'ブドウ：長押し連射。通常は種1個で2発、0.3秒で種1個につき3発・最大5体貫通。',use:controlLabel('shoot')+' · ブドウ以外は自動連射なし',note:'この挑戦中のみ有効'};
 const rate=Math.round(critRateBonus(p)*100),power=Math.round((BUILD_TUNING.multiplier+critPowerBonus(p))*100),cap=Math.round(shieldCapRatio(p)*100),gain=Math.round(shieldGainFactor(p)*100),duration=shieldSeconds(p),extra={rateLv:`${rate} → ${rate+10}pt（会心率加算）`,powerLv:`${power} → ${power+50}%（基本倍率）`,fortify:`${cap} → ${cap+20}%（最大HP比）`,shell:`${gain} → ${gain+30}%（付与量）`,duration:`${duration} → ${duration+3}秒`};return {effect:extra[item.id]??item.desc,detail:extra[item.id]?item.desc:undefined,note:'この挑戦中のみ有効'};}
// STEP20.4: repeatable, run-only growth for long endless runs.
const endlessAdd=(value,rate,min)=>Math.max(min,Math.ceil(value*rate));
const ENDLESS_GROWTH=Object.freeze([
 {id:'endAttack',endless:true,name:'限界突破・攻撃',desc:'現在の攻撃力 +12%',info:p=>`${Math.round(p.attack*100)}% → ${Math.round(p.attack*1.12*100)}%`,apply:p=>{p.attack*=1.12;}},
 {id:'endHP',endless:true,name:'限界突破・生命',desc:'最大HPの12%増加（最低20）・増加分を回復',info:p=>`${p.maxHP} → ${p.maxHP+endlessAdd(p.maxHP,.12,20)} 最大HP`,apply:p=>{const n=endlessAdd(p.maxHP,.12,20);p.maxHP+=n;p.hp+=n;}},
 {id:'endBag',endless:true,name:'限界突破・頬袋',desc:'現在の容量 +15%（最低5）',info:p=>`${p.capacity} → ${p.capacity+endlessAdd(p.capacity,.15,5)} 容量`,apply:p=>{p.capacity+=endlessAdd(p.capacity,.15,5);}},
 {id:'endHarvest',endless:true,name:'限界突破・収穫',desc:'食材の獲得弾数ボーナス +3・回復倍率 +10%',info:p=>`種 +${p.ammoBonus} → +${p.ammoBonus+3} ／ 回復 ${Math.round(p.healRate*100)}% → ${Math.round(p.healRate*1.1*100)}%`,apply:p=>{p.ammoBonus+=3;p.healRate*=1.1;}},
 {id:'endCrit',endless:true,name:'限界突破・会心',desc:'会心倍率を現在値の約15%以上強化（最低50pt）',available:p=>p.foodIds.includes(5),info:p=>{const v=BUILD_TUNING.multiplier+critPowerBonus(p);return `${Math.round(v*100)}% → ${Math.round((v+Math.max(1,Math.ceil(v*.15/.5))*.5)*100)}%`;},apply:p=>{p.critPowerLv+=Math.max(1,Math.ceil((BUILD_TUNING.multiplier+critPowerBonus(p))*.15/.5));}},
 {id:'endShield',endless:true,name:'限界突破・防壁',desc:'盾上限 +20pt・付与量を現在値の約15%以上強化（最低30pt）',available:hasShieldSource,info:p=>{const v=shieldGainFactor(p);return `上限 ${Math.round(shieldCapRatio(p)*100)}% → ${Math.round(shieldCapRatio(p)*100)+20}% ／ 付与 ${Math.round(v*100)}% → ${Math.round((v+Math.max(1,Math.ceil(v*.15/.3))*.3)*100)}%`;},apply:p=>{p.shieldLevels.fortify++;p.shieldLevels.shell+=Math.max(1,Math.ceil(shieldGainFactor(p)*.15/.3));}}
]);
class UpgradeSession {
 constructor(player,combat){this.player=player;this.combat=combat;this.reward=null;this.generate();}
 generate(previous=[]){if(this.combat.endless)return this.generateEndless(previous);const p=this.player;const pick=(pool,n)=>{const fresh=pool.filter(r=>!previous.includes(r));const first=distinct(fresh,n,p);return [...first,...distinct(pool.filter(r=>!first.includes(r)),n-first.length,p)];};const stats=UPGRADES.filter(r=>!r.available||r.available(p));const special=SPECIALS.filter(r=>r.available(p));const citrus=RECIPES.filter(r=>r.pair.includes(4)).map(r=>r.id);const intro=this.combat.wave===0&&p.foodIds.includes(4)?special.filter(r=>citrus.includes(r.id)):[];const specials=intro.length?[...pick(intro,1)]:[];specials.push(...pick(special.filter(r=>!specials.includes(r)),2-specials.length));this.rewards=[...pick(stats,2),specials[0]??null,specials[1]??null,RECOVERY];this.info=this.rewards.map(r=>r?rewardInfo(r,p):null);}

 // Two ability slots, two special/growth slots, and fixed recovery.
 generateEndless(previous=[]){
  const p=this.player,used=new Set(),out=[];
  const pick=(pool,n)=>{const available=pool.filter(r=>!used.has(r.id)&&(!r.available||r.available(p)));const fresh=available.filter(r=>!previous.includes(r));const first=distinct(fresh,n,p);const selected=[...first,...distinct(available.filter(r=>!first.includes(r)),n-first.length,p)];selected.forEach(r=>used.add(r.id));return selected;};
  const stats=UPGRADES.filter(r=>r.id!=='rateLv'||BUILD_TUNING.baseRate+critRateBonus(p)<1);
  const growth=ENDLESS_GROWTH;
  const late=this.combat.wave+1>=10,boss=!!this.combat.boss;
  out.push(...pick(stats,late?1:2));if(late)out.push(...pick(growth,1));
  const citrus=RECIPES.filter(r=>r.pair.includes(4)).map(r=>r.id);
  const intro=this.combat.wave===0&&p.foodIds.includes(4)?SPECIALS.filter(r=>citrus.includes(r.id)):[];
  if(intro.length)out.push(...pick(intro,1));
  const specialTarget=boss?3:4;
  if(out.length<specialTarget)out.push(...pick(SPECIALS,specialTarget-out.length));
  if(out.length<4)out.push(...pick(growth,4-out.length));
  this.rewards=[...out,RECOVERY];this.info=this.rewards.map(r=>rewardInfo(r,p));
 }
 reroll(){if(this.reward!==null)return false;this.generate(this.rewards);return true;}
 choose(i){if(this.reward!==null||!this.rewards[i])return false;this.reward=i;this.rewards[i].apply(this.player);return true;}
}
// STEP 10.1: permanent, repeatable upgrade levels. Each level adds the base effect.
const PERMANENT=Object.freeze([
 {id:'attack',name:'攻撃力強化',desc:'攻撃力',amount:5,unit:'%',price:300,apply:(p,n)=>p.attack+=.05*n},
 {id:'hp',name:'丈夫な身体',desc:'最大HP',amount:10,unit:'',price:250,apply:(p,n)=>{p.maxHP+=10*n;p.hp+=10*n;}},
 {id:'capacity',name:'頬袋拡張',desc:'最大容量',amount:3,unit:'',price:250,apply:(p,n)=>p.capacity+=3*n},
 {id:'move',name:'軽い足取り',desc:'移動速度',amount:5,unit:'%',price:300,apply:(p,n)=>p.moveRate+=.05*n},
 {id:'heal',name:'栄養吸収',desc:'食材回復量',amount:10,unit:'%',price:350,apply:(p,n)=>p.healRate+=.10*n},
 {id:'ammo',name:'種の収穫',desc:'食材の獲得弾数',amount:1,unit:'',price:400,apply:(p,n)=>p.ammoBonus+=n},
 {id:'food',name:'豊作',desc:'食材出現頻度',amount:10,unit:'%',price:500,apply:(p,n)=>p.foodRate+=.10*n},
 {id:'fire',name:'速射',desc:'発射速度',amount:5,unit:'%',price:400,apply:(p,n)=>p.fireRate+=.05*n},
 {id:'critRate',name:'急所狙い',desc:'会心率加算',amount:2,unit:'pt',price:400,apply:(p,n)=>p.permanentBuild.rate=2*n},
 {id:'critPower',name:'会心の一撃',desc:'会心倍率加算',amount:10,unit:'pt',price:450,apply:(p,n)=>p.permanentBuild.power=10*n},
 {id:'shieldCap',name:'堅牢',desc:'シールド上限',amount:5,unit:'pt',price:350,apply:(p,n)=>p.permanentBuild.cap=5*n},
 {id:'shieldGain',name:'強化外殻',desc:'シールド付与量',amount:10,unit:'%',price:400,apply:(p,n)=>p.permanentBuild.gain=10*n},
 {id:'shieldDuration',name:'持続障壁',desc:'シールド持続時間',amount:1,unit:'秒',price:300,apply:(p,n)=>p.permanentBuild.duration=n}
]);
class PermanentShop {
 constructor(){this.key='mogumogu-bullet-profile-v1';this.backupKey=this.key+'-backup';this.gold=0;this.unlockedStage=1;this.loadout=[...DEFAULT_LOADOUT];this.levels=Object.fromEntries(PERMANENT.map(x=>[x.id,0]));this.persist=true;this.savedAt=null;this.settings=null;this.loadNote='未保存';this.protect=false;this.settingsProvider=null;
  try{const raw=localStorage.getItem(this.key),backup=localStorage.getItem(this.backupKey);let data=null;for(const [value,label] of [[raw,'セーブ読み込み済み'],[backup,'予備セーブから復元']]){if(!value)continue;try{data=PermanentShop.parse(JSON.parse(value));this.loadNote=label;break;}catch(_){}}if(data)this.applyData(data);else if(raw||backup){this.protect=true;this.persist=false;this.loadNote='セーブ破損：上書き保護中';}}catch(_){this.persist=false;this.loadNote='ブラウザ保存を利用できません';}}
 static parse(d,strict=false){if(!d||typeof d!=='object'||!Number.isSafeInteger(d.gold)||d.gold<0||!Number.isInteger(d.unlockedStage)||d.unlockedStage<1||d.unlockedStage>STAGES.length+1||(!d.levels&&!Array.isArray(d.owned)))throw Error('進行データが不正です');const levels={};for(const item of PERMANENT){const n=d.levels?.[item.id]??(d.owned?.includes?.(item.id)?1:0);if(!Number.isSafeInteger(n)||n<0||n>Math.floor(Number.MAX_SAFE_INTEGER/item.amount))throw Error('強化レベルが不正です');levels[item.id]=n;}if(strict&&!validLoadout(d.loadout,d.unlockedStage))throw Error('装備データが不正です');const settings=d.settings?PermanentShop.parseSettings(d.settings):null;if(strict&&!settings)throw Error('操作設定がありません');return {gold:d.gold,unlockedStage:d.unlockedStage,levels,loadout:validLoadout(d.loadout,d.unlockedStage)?[...d.loadout]:[...DEFAULT_LOADOUT],settings,savedAt:typeof d.savedAt==='string'&&Number.isFinite(Date.parse(d.savedAt))?d.savedAt:null};}
 static parseSettings(s){if(!s||![0,1,2].includes(s.stickProfile)||!['auto','xbox','ps','switch'].includes(s.padStyle))throw Error('操作設定が不正です');const bindings={keyboard:{},pad:{}};for(const device of ['keyboard','pad'])for(const [id] of BIND_ACTIONS){const v=s.bindings?.[device]?.[id];if(!Array.isArray(v)||v.length<1||v.length>2||!v.every(c=>validBinding(device,c)))throw Error('キー設定が不正です');bindings[device][id]=[...new Set(v)];}return {bindings,stickProfile:s.stickProfile,padStyle:s.padStyle};}
 applyData(d){this.gold=d.gold;this.unlockedStage=d.unlockedStage;this.levels={...d.levels};this.loadout=[...d.loadout];this.settings=d.settings;this.savedAt=d.savedAt;}
 snapshot(){return {schema:2,gold:this.gold,levels:{...this.levels},unlockedStage:this.unlockedStage,loadout:[...this.loadout],settings:this.settingsProvider?this.settingsProvider():this.settings,savedAt:new Date().toISOString()};}
 save(force=false){if(this.protect&&!force)return false;try{const data=this.snapshot(),raw=JSON.stringify(data);PermanentShop.parse(data);const old=localStorage.getItem(this.key);if(old&&old!==raw){let valid=false;try{PermanentShop.parse(JSON.parse(old));valid=true;}catch(_){}if(valid){try{localStorage.setItem(this.backupKey,old);}catch(_){/* primary may still fit */}}}localStorage.setItem(this.key,raw);if(localStorage.getItem(this.key)!==raw)throw Error('書き込み確認失敗');this.savedAt=data.savedAt;this.settings=data.settings;this.persist=true;this.protect=false;this.loadNote='保存済み';return true;}catch(_){this.persist=false;this.loadNote='保存失敗：ファイルに書き出してください';return false;}}
 unlockNext(stageId){const next=stageId+1;if(next<=STAGES.length+1&&this.unlockedStage<next){this.unlockedStage=next;this.save();return true;}return false;}
 setLoadout(ids){if(!validLoadout(ids,this.unlockedStage))return false;this.loadout=[...ids];this.save();return true;}
 unlockStage2(){return this.unlockNext(1);}
 level(id){return this.levels[id]??0;}
 get totalLevel(){return Object.values(this.levels).reduce((sum,n)=>sum+n,0);}
 price(i){const s=PERMANENT[i];if(!s)return Infinity;const cost=s.price+(s.price/2)*this.level(s.id);return Number.isSafeInteger(cost)?cost:Infinity;}
 canBuy(i){const s=PERMANENT[i];return !!s&&this.level(s.id)<Math.floor(Number.MAX_SAFE_INTEGER/s.amount)&&this.gold>=this.price(i);}
 buy(i){if(!this.canBuy(i))return false;const s=PERMANENT[i];this.gold-=this.price(i);this.levels[s.id]++;this.save();return true;}
 // Refund every historical purchase at the existing linear price schedule.
 get refund(){let total=0n;for(const item of PERMANENT){const n=BigInt(this.level(item.id));total+=BigInt(item.price)*n*(n+3n)/4n;}return total<=BigInt(Number.MAX_SAFE_INTEGER-this.gold)?Number(total):null;}
 resetPurchases(){const refund=this.refund;if(!this.totalLevel||refund===null)return false;this.gold+=refund;for(const item of PERMANENT)this.levels[item.id]=0;this.save();return true;}
 deposit(gold){if(Number.isSafeInteger(gold)&&gold>=0){this.gold=Math.min(Number.MAX_SAFE_INTEGER,this.gold+gold);this.save();}}
 apply(p){for(const item of PERMANENT)item.apply(p,this.level(item.id));}
}
