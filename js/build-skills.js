'use strict';
const BUILD_TUNING=Object.freeze({baseRate:.05,berryRate:.30,multiplier:2,grapeNormal:2,grapeCharge:3,cocoDamage:25,cocoChargeDamage:60,cocoShield:10,cocoChargeShield:25,shieldCap:.40,shieldDuration:10,mineCap:4,mineLife:15,mineRadius:90,fortifyStep:20,shellStep:30,durationStep:3,overflowPct:50,defensePct:20,standPct:30,standTime:5,regenWait:5,regenAmount:2,reflectPct:50,emergencyPct:30,emergencyDelay:30,critShieldAmount:2,critShieldDelay:1});

// Permanent additions stack additively with wave rewards. Rate is capped at impact.
const critRateBonus=p=>p.critRateLv*.1+p.permanentBuild.rate/100;
const critPowerBonus=p=>p.critPowerLv*.5+p.permanentBuild.power/100;
const shieldCapRatio=p=>BUILD_TUNING.shieldCap+(p.shieldLevels.fortify*BUILD_TUNING.fortifyStep+p.permanentBuild.cap)/100;
const shieldGainFactor=p=>1+(p.shieldLevels.shell*BUILD_TUNING.shellStep+p.permanentBuild.gain)/100;
const shieldSeconds=p=>BUILD_TUNING.shieldDuration+p.shieldLevels.duration*BUILD_TUNING.durationStep+p.permanentBuild.duration;
const BASE_STATS = [
 {id:'attack',group:'combat',name:'攻撃力強化',desc:'攻撃力 +20%（初期値基準）',price:75,apply:p=>p.attack+=.2},
 {id:'fire',group:'combat',name:'速射',desc:'発射速度 +20%（初期値基準）',price:75,apply:p=>p.fireRate+=.2},
 {id:'capacity',group:'supply',name:'頬袋拡張',desc:'最大容量 +5',price:60,apply:p=>p.capacity+=5},
 {id:'ammo',group:'supply',name:'種の収穫',desc:'食材ごとの獲得弾数 +2',price:75,apply:p=>p.ammoBonus+=2},
 {id:'heal',group:'supply',name:'栄養吸収',desc:'食材のHP回復量 +25%（初期値基準）',price:65,apply:p=>p.healRate+=.25},
 {id:'food',group:'supply',name:'豊作',desc:'時間出現頻度 +20%（初期値基準）',price:80,apply:p=>p.foodRate+=.2},
 {id:'hp',group:'other',name:'丈夫な身体',desc:'最大HP・現在HP +20',price:65,apply:p=>{p.maxHP+=20;p.hp+=20;}},
 {id:'move',group:'other',name:'軽い足取り',desc:'移動速度 +15%（初期値基準）',price:65,apply:p=>p.moveRate+=.15}
];

const SHIELD_LEVELS=[['fortify','堅牢','シールド上限 +20pt'],['shell','強化外殻','付与量 +30%'],['duration','持続障壁','持続 +3秒']];
const SHIELD_SKILLS=[['overflowShield','過剰栄養','超過食事回復の50%を盾に','source'],['defenseInstinct','防衛本能','盾がある間 攻撃+20%'],['lastStand','最後の抵抗','盾破壊後5秒 攻撃+30%'],['regenShield','再生障壁','5秒無被弾で盾+2/秒','source'],['reflectShield','反射障壁','吸収ダメージ50%を反射'],['emergencyShield','緊急防衛','HP30%以下に低下時 盾+30%最大HP / 30秒','source'],['critShield','会心障壁','会心時 盾+2 / 1秒','source']];
function effectiveAttack(p,c){if(!p.skills)return p.attack;return p.attack*(1+(p.shield>0&&p.skills.has('defenseInstinct')?BUILD_TUNING.defensePct/100:0)+(p.skills.has('lastStand')&&c.totalTime<p.resistUntil?BUILD_TUNING.standPct/100:0));}
function hasShieldSource(p){return p.foodIds.includes(6)||SHIELD_SKILLS.some(([id,,,type])=>type==='source'&&p.skills.has(id));}
const STAT_REWARDS=[...BASE_STATS,{id:'rateLv',name:'急所狙い',desc:'会心率 +10pt',apply:p=>p.critRateLv++},{id:'powerLv',name:'会心の一撃',desc:'会心倍率 +50pt',apply:p=>p.critPowerLv++},...SHIELD_LEVELS.map(([id,name,desc])=>({id,name,desc,available:hasShieldSource,apply:p=>p.shieldLevels[id]++}))];
const SPECIAL_REWARDS=[...RECIPES.map(r=>({id:r.id,name:r.name,desc:recipeCost(r)+' / '+r.desc,recipe:true,available:p=>r.pair.every(i=>p.foodIds.includes(i))&&!p.recipes.has(r.id),apply:p=>{p.recipes.add(r.id);if(!p.equipped)p.equipped=r.id;}})),...[
 ['double','二段ジャンプ','空中で追加ジャンプ'],['dash','ダッシュ','高速移動 / 再使用1.4秒'],['invDash','無敵ダッシュ','ダッシュ中無敵'],['charge','チャージショット','武器固有の強化射撃'],['critHeal','会心吸収','会心時HP+3 / 1秒'],['critRefund','弾薬還元','会心時30%で種+1 / 1秒'],['focus','集中力','無被弾5秒 会心率+20pt'],['crisis','起死回生','HP30%以下 会心率+30pt'],...SHIELD_SKILLS].map(([id,name,desc,type])=>({id,name,desc,available:p=>!p.skills.has(id)&&(id!=='invDash'||p.skills.has('dash'))&&(!SHIELD_SKILLS.some(s=>s[0]===id)||type==='source'||hasShieldSource(p)),apply:p=>p.skills.add(id)}))];
const HEAL_REWARD={id:'restore',name:'HP回復',desc:'最大HPの30% 即時回復',apply:p=>p.hp=Math.min(p.maxHP,p.hp+Math.ceil(p.maxHP*.3))};
const CRIT_REWARD_IDS=new Set(['rateLv','powerLv','critHeal','critRefund','focus','crisis','critShield']);
const SHIELD_REWARD_IDS=new Set([...SHIELD_LEVELS,...SHIELD_SKILLS].map(s=>s[0]));
const BUILD_WEIGHT=2;
function rewardWeight(r,p){return ((p.foodIds.includes(5)&&CRIT_REWARD_IDS.has(r.id))||(p.foodIds.includes(6)&&SHIELD_REWARD_IDS.has(r.id)))?BUILD_WEIGHT:1;}
function distinct(pool,n,p){const a=[...pool],out=[];while(a.length&&out.length<n){let pick=Math.random()*a.reduce((sum,r)=>sum+rewardWeight(r,p),0);let i=0;for(;i<a.length-1;i++){pick-=rewardWeight(a[i],p);if(pick<0)break;}out.push(a.splice(i,1)[0]);}return out;}
