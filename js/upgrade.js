'use strict';
// STEP 05: temporary run-only progression values and shop prices.
const UPGRADES = Object.freeze([
 {id:'attack',group:'combat',name:'攻撃力強化',desc:'攻撃力 +20%（初期値基準）',price:75,apply:p=>p.attack+=.2},
 {id:'fire',group:'combat',name:'速射',desc:'発射速度 +20%（初期値基準）',price:75,apply:p=>p.fireRate+=.2},
 {id:'capacity',group:'supply',name:'頬袋拡張',desc:'最大容量 +5',price:60,apply:p=>p.capacity+=5},
 {id:'ammo',group:'supply',name:'種の収穫',desc:'食材ごとの獲得弾数 +2',price:75,apply:p=>p.ammoBonus+=2},
 {id:'heal',group:'supply',name:'栄養吸収',desc:'食材のHP回復量 +25%（初期値基準）',price:65,apply:p=>p.healRate+=.25},
 {id:'food',group:'supply',name:'豊作',desc:'時間出現頻度 +20%（初期値基準）',price:80,apply:p=>p.foodRate+=.2},
 {id:'hp',group:'other',name:'丈夫な身体',desc:'最大HP・現在HP +20',price:65,apply:p=>{p.maxHP+=20;p.hp+=20;}},
 {id:'move',group:'other',name:'軽い足取り',desc:'移動速度 +15%（初期値基準）',price:65,apply:p=>p.moveRate+=.15}
]);
const SPECIALS = Object.freeze([
 ...RECIPES.map(r=>({id:r.id,name:r.name+' レシピ',desc:recipeCost(r)+'｜'+r.desc,available:p=>r.pair.every(i=>p.foodIds.includes(i))&&!p.recipes.has(r.id),apply:p=>{p.recipes.add(r.id);if(!p.equipped)p.equipped=r.id;}})),
 {id:'double',name:'二段ジャンプ',desc:'空中で1回追加ジャンプ',available:p=>!p.skills.has('double'),apply:p=>p.skills.add('double')},
 {id:'dash',name:'ダッシュ',desc:'Shift / L3：高速移動・再使用1.4秒',available:p=>!p.skills.has('dash'),apply:p=>p.skills.add('dash')},
 {id:'invDash',name:'無敵ダッシュ',desc:'ダッシュ中の接触ダメージ無効',available:p=>p.skills.has('dash')&&!p.skills.has('invDash'),apply:p=>p.skills.add('invDash')},
 {id:'charge',name:'チャージショット',desc:'RT / J射撃が変化：ブドウは初弾から種1個で2発・0.3秒で速射と5体貫通。ミカンは0.8秒長押し→離すと種2個で執着追尾弾（最大3回命中）。他3種は種2個・威力2.5倍',available:p=>!p.skills.has('charge'),apply:p=>p.skills.add('charge')}
]);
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
function recipeInfo(r){const n=r.burst??r.spread.length;const effect=r.id==='pk'?`直撃 ${r.damage} ／ 周囲 ${r.blastDamage} ダメージ`: `${n}発 × ${r.damage} ダメージ${r.maxHits?' ／ 各弾 最大'+r.maxHits+'体命中':''}${r.bounces?' ／ 各弾 最大'+r.bounces+'回反射':''}${r.homing?' ／ 追尾':''}`;return {effect,detail:RECIPE_HINTS[r.id],cost:'消費する種：'+r.pair.map((i,j)=>FOODS[i].name+' '+r.cost[j]+'個').join(' ＋ '),use:`LT / L で発射 · 再使用 ${r.cooldown}秒`,note:'威力は攻撃力100%時。'};}
function rewardInfo(item,p){const pct=(n)=>Math.round(n*100)+'%';const arrow=(a,b)=>a+' → '+b;const stat={attack:()=>arrow(pct(p.attack),pct(p.attack+.2)),fire:()=>arrow(pct(p.fireRate),pct(p.fireRate+.2)),capacity:()=>arrow(p.capacity,p.capacity+5)+' 容量',ammo:()=>arrow('+'+p.ammoBonus,'+'+(p.ammoBonus+2))+' 個 / 食材',heal:()=>arrow(pct(p.healRate),pct(p.healRate+.25)),food:()=>arrow(pct(p.foodRate),pct(p.foodRate+.2)),hp:()=>arrow(p.maxHP,p.maxHP+20)+' 最大HP',move:()=>arrow(pct(p.moveRate),pct(p.moveRate+.15))};if(stat[item.id])return {effect:stat[item.id](),detail:SKILL_HINTS[item.id],note:'この挑戦中のみ有効'};
 const r=RECIPES.find(r=>r.id===item.id);if(r)return {...recipeInfo(r),note:'獲得後、合成弾装備から選択。威力は攻撃力100%時。'};
 if(item.id==='restore'){const amount=Math.min(p.maxHP-p.hp,Math.ceil(p.maxHP*.3));return {effect:`HP +${amount} ／ ${p.hp} → ${p.hp+amount}`,detail:'最大HPの30%を回復（最大HPまで）。',note:amount===0?'現在はHP満タンです。':'即時回復・能力値は増えません。'};}
 if(item.id==='double')return {effect:'空中でさらに1回ジャンプ',detail:'高い足場への移動や敵の回避に。着地で再使用可能。',use:'空中で X / Y または Space',note:'この挑戦中のみ有効'};
 if(item.id==='dash')return {effect:'0.2秒間、高速で移動',detail:'敵から離れる・果物を取りに行くときに。ダッシュ単体には無敵効果なし。',use:'L3 / Shift · 再使用 1.4秒',note:'この挑戦中のみ有効'};
 if(item.id==='invDash')return {effect:'ダッシュ中は被ダメージ無効',detail:'敵や攻撃をすり抜けて回避できる。通常移動中は無敵にならない。',use:'L3 / Shift · ダッシュの派生',note:'この挑戦中のみ有効'};
 if(item.id==='charge')return {effect:'射撃操作と武器性能が変化',detail:'スイカ・モモ・カボチャ：0.8秒長押し→離すと威力2.5倍。ミカン：執着追尾弾1発（1命中14・最大3回命中）。どちらも種2個。短押しは通常弾。',cost:'ブドウ：長押し連射。最初から種1個で2発、0.3秒で速射・最大5体貫通。',use:'RT / J · ブドウ以外は自動連射なし',note:'この挑戦中のみ有効'};
 return {effect:item.desc};}
class UpgradeSession {
 constructor(player,combat){this.player=player;this.combat=combat;this.reward=null;this.generate();}
 generate(previous=[]){const player=this.player,combat=this.combat;const special=SPECIALS.filter(x=>x.available(player));const citrus=RECIPES.filter(r=>r.pair.includes(4)).map(r=>r.id);const intro=combat.wave===0&&player.foodIds.includes(4)?special.filter(x=>citrus.includes(x.id)):[];const pool=intro.length?intro:special;const fresh=UPGRADES.filter(x=>!previous.includes(x));const stat=pickOne(fresh.length?fresh:UPGRADES);const second=pool.length?pool:UPGRADES.filter(x=>x!==stat);const alternatives=second.filter(x=>!previous.includes(x));this.rewards=[stat,pickOne(alternatives.length?alternatives:second),RECOVERY];this.info=this.rewards.map(item=>rewardInfo(item,player));}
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
 {id:'fire',name:'速射',desc:'発射速度',amount:5,unit:'%',price:400,apply:(p,n)=>p.fireRate+=.05*n}
]);
class PermanentShop {
 constructor(){this.key='mogumogu-bullet-profile-v1';this.gold=0;this.unlockedStage=1;this.loadout=[...DEFAULT_LOADOUT];this.levels=Object.fromEntries(PERMANENT.map(x=>[x.id,0]));this.persist=true;try{const raw=localStorage.getItem(this.key);if(raw){const data=JSON.parse(raw);if(Number.isInteger(data.unlockedStage)&&data.unlockedStage>=1)this.unlockedStage=Math.min(STAGES.length,data.unlockedStage);if(validLoadout(data.loadout,this.unlockedStage))this.loadout=[...data.loadout];if(Number.isSafeInteger(data.gold)&&data.gold>=0)this.gold=data.gold;for(const item of PERMANENT){const n=data.levels?.[item.id];if(Number.isSafeInteger(n)&&n>=0&&n<=Math.floor(Number.MAX_SAFE_INTEGER/item.amount))this.levels[item.id]=n;else if(Array.isArray(data.owned)&&data.owned.includes(item.id))this.levels[item.id]=1;}}this.save();}catch(e){this.persist=false;}}
 save(){try{localStorage.setItem(this.key,JSON.stringify({gold:this.gold,levels:this.levels,unlockedStage:this.unlockedStage,loadout:this.loadout}));this.persist=true;}catch(e){this.persist=false;}}
 unlockNext(stageId){const next=stageId+1;if(next<=STAGES.length&&this.unlockedStage<next){this.unlockedStage=next;this.save();return true;}return false;}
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
