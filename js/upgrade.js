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
 ...RECIPES.map(r=>({id:r.id,name:r.name+' レシピ',desc:recipeCost(r)+'｜'+r.desc,available:p=>!p.recipes.has(r.id),apply:p=>{p.recipes.add(r.id);if(!p.equipped)p.equipped=r.id;}})),
 {id:'double',name:'二段ジャンプ',desc:'空中で1回追加ジャンプ',available:p=>!p.skills.has('double'),apply:p=>p.skills.add('double')},
 {id:'dash',name:'ダッシュ',desc:'Shift / L3：高速移動・再使用1.4秒',available:p=>!p.skills.has('dash'),apply:p=>p.skills.add('dash')},
 {id:'invDash',name:'無敵ダッシュ',desc:'ダッシュ中の接触ダメージ無効',available:p=>p.skills.has('dash')&&!p.skills.has('invDash'),apply:p=>p.skills.add('invDash')},
 {id:'charge',name:'チャージショット',desc:'RT / J射撃が変化：ブドウは初弾から種1個で2発・0.3秒で速射と5体貫通。他3種は短押し通常／0.8秒長押し→離すと種2発・威力2.5倍',available:p=>!p.skills.has('charge'),apply:p=>p.skills.add('charge')}
]);
function pickOne(a){return a[Math.floor(Math.random()*a.length)];}
function pickDistinct(a,n){const pool=[...a],out=[];while(pool.length&&out.length<n)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out;}
// One run-only stat, one available special, and a guaranteed recovery option.
const RECOVERY={id:'restore',name:'HP回復',desc:'最大HPの30%を回復',apply:p=>{p.hp=Math.min(p.maxHP,p.hp+Math.ceil(p.maxHP*.30));}};
class UpgradeSession {
 constructor(player,combat){this.player=player;this.combat=combat;this.reward=null;const stat=pickOne(UPGRADES);const special=SPECIALS.filter(x=>x.available(player));this.rewards=[stat,pickOne(special.length?special:UPGRADES.filter(x=>x!==stat)),RECOVERY];}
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
 constructor(){this.key='mogumogu-bullet-profile-v1';this.gold=0;this.unlockedStage=1;this.levels=Object.fromEntries(PERMANENT.map(x=>[x.id,0]));this.persist=true;try{const raw=localStorage.getItem(this.key);if(raw){const data=JSON.parse(raw);if(data.unlockedStage===2)this.unlockedStage=2;if(Number.isSafeInteger(data.gold)&&data.gold>=0)this.gold=data.gold;for(const item of PERMANENT){const n=data.levels?.[item.id];if(Number.isSafeInteger(n)&&n>=0&&n<=Math.floor(Number.MAX_SAFE_INTEGER/item.amount))this.levels[item.id]=n;else if(Array.isArray(data.owned)&&data.owned.includes(item.id))this.levels[item.id]=1;}}this.save();}catch(e){this.persist=false;}}
 save(){try{localStorage.setItem(this.key,JSON.stringify({gold:this.gold,levels:this.levels,unlockedStage:this.unlockedStage}));this.persist=true;}catch(e){this.persist=false;}}
 unlockStage2(){if(this.unlockedStage<2){this.unlockedStage=2;this.save();return true;}return false;}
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
