'use strict';
const CONFIG = Object.freeze({width:1280,height:720,ground:640,player:{width:42,height:52,speed:250,jumpSpeed:760,gravity:1500,maxFall:1000,dropTime:0.22},combat:{maxHP:100,initialAmmo:6,capacity:20,heal:10,foodAmmo:6,eatRange:76,shotCooldown:0.5,shotSpeed:650,shotLife:0.65,shotDamage:5,spread:0.16,invincible:1,enemyHP:30,enemySpeed:100,enemyDamage:10,foodRespawn:5,foodLimit:4,dropChance:0.25,dropLimit:4},deadzone:0.22,stickThreshold:0.55,triggerThreshold:0.35,platforms:[{x:115,y:475,w:300,h:16},{x:490,y:335,w:300,h:16},{x:865,y:475,w:300,h:16}],colors:{background:'#171E29',grid:'#233041',ground:'#384658',platform:'#66788D',player:'#71D6DA',cheek:'#A0EBE9',muted:'#A2B3C6',text:'#E6EDF5',accent:'#EFB94F'}});

const FOODS = Object.freeze([
  {name:'スイカ',label:'散弾',color:'#D77575',ammo:6,weight:1,heal:10,damage:6,cooldown:0.5,speed:650,life:0.65,spread:[-0.16,-0.08,0,0.08,0.16],radius:5,bounces:0},
  {name:'ブドウ',label:'連射・貫通弾',color:'#A98BD0',ammo:12,weight:1,heal:5,damage:4,cooldown:0.15,speed:790,life:0.85,spread:[0],radius:4,bounces:0,maxHits:3},
  {name:'モモ',label:'重量弾',color:'#E4A18F',ammo:3,weight:2,heal:20,damage:30,cooldown:1,speed:480,life:1.25,spread:[0],radius:11,bounces:0},
  {name:'カボチャ',label:'跳弾',color:'#EFB94F',ammo:5,weight:1,heal:15,damage:12,cooldown:0.6,speed:630,life:2.4,spread:[0],radius:7,bounces:3,repeatHitDelay:0.2},
  {name:'ミカン',unlockStage:3,label:'追尾弾',color:'#FFAA55',ammo:6,weight:1,heal:18,damage:14,cooldown:.55,speed:570,life:1.55,spread:[0],radius:7,bounces:0,homing:3.5},
  {name:'イチゴ',unlockStage:4,label:'精密弾',color:'#E85C72',ammo:6,weight:1,heal:8,damage:18,cooldown:.65,speed:920,life:1.1,spread:[0],radius:6,bounces:0},
  {name:'ココナッツ',unlockStage:5,label:'防衛設置弾',color:'#BFA080',ammo:4,weight:2,heal:15,damage:25,cooldown:1,speed:430,life:15,spread:[0],radius:10,bounces:0,deploy:'mine',blast:90}
]);
const unlockedFoodIds=(stageId=1)=>FOODS.flatMap((f,i)=>stageId>=(f.unlockStage??1)?[i]:[]);
const COMBO_SOURCE=FOODS.length;
const DEFAULT_LOADOUT=Object.freeze([0,1,2,3]);
const validLoadout=(ids,unlocked=1)=>Array.isArray(ids)&&ids.length===4&&new Set(ids).size===4&&ids.every(i=>Number.isInteger(i)&&unlockedFoodIds(unlocked).includes(i));

// STEP 08.1: grape has a shorter warmup and efficient fire from the first shot.
const STANDARD_CHARGE_HOLD = 0.8;
// Citrus charge: one persistent homing shot, up to three separate impacts.
const MIKAN_CHARGE = Object.freeze({...FOODS[4],spread:Object.freeze([0]),homing:8,life:4.5,maxHits:3,persistent:true,color:'#FFD18F'});
const GRAPE_CHARGE = Object.freeze({hold:0.30,cooldown:0.10,maxHits:5,shotsPerSeed:3,color:'#DDBEFF'});

// STEP 04: tuning data; spawn order is fixed, food drops remain random.
const ENEMY_TYPES = Object.freeze({
  chase:{name:'追跡型',hp:30,speed:100,damage:10,gold:5,drop:0.25,w:42,h:42,color:'#D77575'},
  flying:{name:'飛行型',hp:20,speed:140,damage:8,gold:8,drop:0.25,w:38,h:32,color:'#8EB7EF'},
  heavy:{name:'重装型',hp:120,speed:40,damage:20,gold:15,drop:0.50,w:64,h:58,color:'#C5A66E'},
  thief:{name:'盗食型',hp:25,speed:180,damage:5,gold:10,drop:0.25,w:38,h:36,color:'#DA8DB2'},
  gunner:{name:'砲撃型',hp:55,speed:65,damage:12,shotDamage:18,gold:14,drop:.35,w:48,h:48,color:'#FFAA55'},
  support:{name:'支援型',hp:65,speed:80,damage:6,gold:16,drop:.3,w:48,h:48,color:'#85D6AD'}
});
const WAVES = Object.freeze([
  {counts:[5,0,0,0],bonusTime:60},
  {counts:[7,3,0,0],bonusTime:75},
  {counts:[8,4,2,0],bonusTime:90},
  {counts:[10,5,3,2],bonusTime:105},
  {counts:[12,6,4,3],bonusTime:120}
]);
const WAVE_RULES = Object.freeze({spawnInterval:1.6,initialEnemies:2,maxAlive:7,clearGold:30,noDamageGold:20,maxTimeGold:20,specialGold:30,thiefGrabRange:30,thiefRetreatTime:1.2,enemyJump:740,enemyGravity:1500});

// STEP 06: two distinct seeds per recipe; costs are seed counts, not cheek weight.
const RECIPES = Object.freeze([
 {id:'sg',name:'貫通散弾',pair:[0,1],cost:[2,3],desc:'5方向・各弾最大3体貫通',damage:8,spread:[-.24,-.12,0,.12,.24],maxHits:3,speed:720,life:.8,radius:5,color:'#C79CDE',cooldown:1.4},
 {id:'sp',name:'重量散弾',pair:[0,2],cost:[2,1],desc:'3方向の重量弾・各24ダメージ',damage:24,spread:[-.14,0,.14],speed:520,life:1.1,radius:10,color:'#F2AD9D',cooldown:1.6},
 {id:'sk',name:'反射散弾',pair:[0,3],cost:[2,2],desc:'5方向・各弾3回反射',damage:9,spread:[-.35,-.17,0,.17,.35],speed:640,life:2.1,radius:6,bounces:3,color:'#F4B476',cooldown:1.6},
 {id:'gp',name:'貫通重量弾',pair:[1,2],cost:[3,1],desc:'55ダメージ・最大3体貫通',damage:55,spread:[0],speed:750,life:1.1,radius:11,maxHits:3,color:'#DAB8FA',cooldown:1.7},
 {id:'gk',name:'反射連弾',pair:[1,3],cost:[3,2],desc:'時間差で4連射・各弾3回反射',damage:10,spread:[0],burst:4,speed:770,life:2.2,radius:6,bounces:3,color:'#D9D18A',cooldown:1.5},
 {id:'pk',name:'炸裂重量弾',pair:[2,3],cost:[1,2],desc:'直撃42・周囲に24ダメージ',damage:42,spread:[0],speed:500,life:1.2,radius:13,blast:105,blastDamage:24,color:'#FFD18F',cooldown:1.8},
 {id:'so',name:'追尾散弾',pair:[0,4],cost:[2,2],desc:'5方向の追尾弾',damage:10,spread:[-.3,-.15,0,.15,.3],speed:600,life:1.3,radius:5,homing:3.5,color:'#FFB68A',cooldown:1.6},
 {id:'go',name:'追尾連弾',pair:[1,4],cost:[3,2],desc:'時間差5連射・追尾',damage:12,spread:[0],burst:5,speed:650,life:1.5,radius:5,homing:3.5,color:'#E8B1EA',cooldown:1.6},
 {id:'po',name:'追尾重量弾',pair:[2,4],cost:[1,2],desc:'高威力の追尾弾',damage:65,spread:[0],speed:480,life:1.8,radius:12,homing:3.0,color:'#FFD0A3',cooldown:1.8},
 {id:'ko',name:'追尾跳弾',pair:[3,4],cost:[2,2],desc:'追尾・最大3回反射',damage:21,spread:[0],speed:640,life:2.4,radius:8,homing:2.2,bounces:3,color:'#FFDF7A',cooldown:1.8},
 {id:'si',name:'会心散弾',pair:[0,5],cost:[2,2],desc:'5方向・個別会心',damage:10,spread:[-.24,-.12,0,.12,.24],speed:720,life:.85,radius:5,color:'#F3929C',cooldown:1.6},
 {id:'gi',name:'会心貫通弾',pair:[1,5],cost:[3,2],desc:'会心で貫通回数回復・最大5命中',damage:20,spread:[0],maxHits:3,critPierce:true,speed:820,life:1.25,radius:6,color:'#D9A6F2',cooldown:1.6},
 {id:'pi',name:'超会心重量弾',pair:[2,5],cost:[1,2],desc:'基礎会心倍率300%',damage:60,spread:[0],critMultiplier:3,speed:540,life:1.25,radius:12,color:'#F7AFAD',cooldown:1.8},
 {id:'ki',name:'会心跳弾',pair:[3,5],cost:[2,2],desc:'反射ごとに会心率+15pt',damage:22,spread:[0],bounces:3,critBounce:.15,speed:660,life:2.4,radius:7,color:'#F3AF75',cooldown:1.8},
 {id:'oi',name:'会心追尾弾',pair:[4,5],cost:[2,2],desc:'0.5秒後に会心率+20pt',damage:35,spread:[0],homing:3.5,critAge:.2,speed:570,life:1.7,radius:7,color:'#FF9A78',cooldown:1.8},
 {id:'sc',name:'拡散地雷',pair:[0,6],cost:[2,2],desc:'爆発20・散弾12×5',damage:20,deploy:'scatter',blast:90,life:15,radius:10,color:'#D77575',cooldown:8},
 {id:'gc',name:'自動貫通砲台',pair:[1,6],cost:[4,2],desc:'威力6・0.3秒間隔・6秒',damage:6,deploy:'turret',life:6,radius:10,color:'#A98BD0',cooldown:12},
 {id:'pc',name:'重殻爆雷',pair:[2,6],cost:[2,2],desc:'威力100・半径150',damage:100,deploy:'heavy',blast:150,life:15,radius:12,color:'#E4A18F',cooldown:10},
 {id:'kc',name:'跳弾発生装置',pair:[3,6],cost:[3,2],desc:'左右各1発・1秒間隔・5秒',damage:15,deploy:'bounce',life:5,radius:10,color:'#EFB94F',cooldown:12},
 {id:'oc',name:'追尾爆雷',pair:[4,6],cost:[2,2],desc:'敵を追尾して爆発・威力55',damage:55,deploy:'seek',blast:110,life:15,radius:10,color:'#FFAA55',cooldown:8},
 {id:'ic',name:'会心反撃障壁',pair:[5,6],cost:[2,2],desc:'シールド30・破壊時に確定会心反撃',damage:40,deploy:'barrier',life:10,blast:180,radius:10,color:'#E85C72',cooldown:12}
]);
const recipeCost=r=>r.pair.map((i,j)=>FOODS[i].name+'×'+r.cost[j]).join(' + ');

// Stage data is separate from permanent progression; Stage 1 retains its original tuning.
const STAGES=Object.freeze([
 {id:1,enemyScale:{hp:1,damage:1,speed:1,gold:1},name:'若葉の森',bossName:'森の守護獣 モリガン',waves:WAVES,platforms:CONFIG.platforms,slots:[{x:265,y:475},{x:640,y:335},{x:1015,y:475},{x:450,y:640},{x:830,y:640}],spawnInterval:1.6,maxAlive:7},
 {id:2,enemyScale:{hp:1.25,damage:1.2,speed:1.1,gold:1.25},name:'風渡りの樹海',bossName:'疾風の翼竜 ヴェント',waves:[{counts:[5,3,0,0],bonusTime:75},{counts:[6,5,1,0],bonusTime:90},{counts:[7,6,2,1],bonusTime:105},{counts:[8,7,3,2],bonusTime:120},{counts:[9,9,4,3],bonusTime:135}],platforms:[{x:230,y:470,w:260,h:16},{x:510,y:350,w:260,h:16},{x:790,y:470,w:260,h:16},{x:510,y:570,w:260,h:16}],slots:[{x:360,y:470},{x:640,y:350},{x:920,y:470},{x:450,y:640},{x:830,y:640},{x:640,y:570}],spawnInterval:1.45,maxAlive:8},
 {id:3,enemyScale:{hp:1.5,damage:1.4,speed:1.2,gold:1.5},name:'琥珀の岩窟',bossName:'岩砲の巨亀 ガルド',waves:[{counts:[5,3,1,0,3],bonusTime:85},{counts:[6,4,2,1,4],bonusTime:100},{counts:[7,5,3,1,5],bonusTime:115},{counts:[8,6,3,2,6],bonusTime:130},{counts:[9,6,4,3,7],bonusTime:145}],platforms:[{x:100,y:545,w:270,h:16},{x:370,y:420,w:250,h:16},{x:660,y:420,w:250,h:16},{x:910,y:545,w:270,h:16},{x:510,y:300,w:260,h:16}],slots:[{x:235,y:545},{x:495,y:420},{x:785,y:420},{x:450,y:640},{x:830,y:640},{x:640,y:300},{x:1045,y:545}],spawnInterval:1.35,maxAlive:9},
 {id:4,enemyScale:{hp:1.65,damage:1.5,speed:1.25,gold:1.75},name:'鉄甲の丘陵',bossName:'鉄甲の獣王 アルガイア',waves:[{counts:[4,3,2,1,3],bonusTime:95},{counts:[4,4,3,1,4],bonusTime:110},{counts:[5,5,3,2,5],bonusTime:125},{counts:[5,6,4,2,6],bonusTime:140},{counts:[6,7,5,3,7],bonusTime:155}],platforms:[{x:120,y:475,w:260,h:16},{x:500,y:330,w:280,h:16,motion:{minY:330,maxY:520,period:6}},{x:900,y:475,w:260,h:16}],slots:[{x:250,y:475},{x:640,y:330},{x:1030,y:475},{x:450,y:640},{x:830,y:640}],spawnInterval:1.25,maxAlive:10},
 {id:5,enemyScale:{hp:2.1,damage:1.85,speed:1.35,gold:1.9},name:"幻月の樹海",bossName:"幻影の妖狐 白紫",waves:[{counts:[4,4,1,1,3,2],bonusTime:100},{counts:[4,5,2,1,4,2],bonusTime:115},{counts:[5,5,3,2,4,3],bonusTime:130},{counts:[5,6,3,2,5,3],bonusTime:145},{counts:[6,6,4,3,5,4],bonusTime:160}],platforms:[{x:160,y:500,w:280,h:16},{x:490,y:420,w:300,h:16},{x:840,y:500,w:280,h:16},{x:160,y:345,w:280,h:16},{x:840,y:345,w:280,h:16}],slots:[{x:300,y:500},{x:640,y:420},{x:980,y:500},{x:450,y:640},{x:830,y:640},{x:300,y:345},{x:980,y:345}],spawnInterval:1.15,maxAlive:11}
]);

// Normal enemy scaling; drop rates and boss rewards stay unchanged.
function stageEnemyStats(type,stageIndex){const base=ENEMY_TYPES[type],scale=STAGES[stageIndex].enemyScale;return {...base,hp:Math.round(base.hp*scale.hp),damage:Math.round(base.damage*scale.damage),speed:Math.round(base.speed*scale.speed),gold:Math.round(base.gold*scale.gold),...(base.shotDamage===undefined?{}:{shotDamage:Math.round(base.shotDamage*scale.damage)})};}

// STEP20.2: generated on demand; ordinary stage tuning is untouched.
const ENDLESS_RULES=Object.freeze({hpGrowth:1.04,lateHpGrowth:1.035,hpGrowthSwitch:24,damageGrowth:1.02,maxWaveEnemies:48,maxAlive:11,bossInterval:5,bossHpCycle:2.2,bossDamageCycle:1.5});
const endlessBossWave=index=>(index+1)%ENDLESS_RULES.bossInterval===0;
const endlessCycle=index=>Math.floor(index/(ENDLESS_RULES.bossInterval*STAGES.length));
function endlessField(index,previous=0,rng=Math.random){const block=Math.floor(index/ENDLESS_RULES.bossInterval);if(block<STAGES.length)return block;const choices=STAGES.map((_,i)=>i).filter(i=>i!==previous);return choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))];}
function endlessBossScale(index){const cycle=endlessCycle(index);return {hp:Math.min(1e12,ENDLESS_RULES.bossHpCycle**cycle),damage:Math.min(1e9,ENDLESS_RULES.bossDamageCycle**cycle)};}
function endlessWaveRule(index){const w=Math.max(0,index),tier=Math.floor(w/5),base=[5+Math.min(11,w),w>=1?Math.min(12,2+Math.floor(w/2)):0,w>=2?Math.min(8,1+Math.floor(w/4)):0,w>=3?Math.min(4,1+Math.floor(w/8)):0,w>=5?Math.min(5,1+Math.floor(w/6)):0,w>=10?Math.min(3,1+Math.floor(w/12)):0];return {counts:base,bonusTime:Math.min(180,60+w*5),spawnInterval:Math.max(.85,1.6-tier*.12),maxAlive:Math.min(ENDLESS_RULES.maxAlive,7+tier)};}
function endlessEnemyStats(type,index){const d=ENEMY_TYPES[type],hp=Math.min(1e12,ENDLESS_RULES.hpGrowth**Math.min(index,ENDLESS_RULES.hpGrowthSwitch)*ENDLESS_RULES.lateHpGrowth**Math.max(0,index-ENDLESS_RULES.hpGrowthSwitch)),damage=Math.min(1e9,ENDLESS_RULES.damageGrowth**index);return {...d,hp:Math.round(d.hp*hp),damage:Math.round(d.damage*damage),...(d.shotDamage===undefined?{}:{shotDamage:Math.round(d.shotDamage*damage)})};}
