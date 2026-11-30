'use strict';
const CONFIG = Object.freeze({width:1280,height:720,ground:640,player:{width:42,height:52,speed:250,jumpSpeed:760,gravity:1500,maxFall:1000,dropTime:0.22},combat:{maxHP:100,initialAmmo:6,capacity:20,heal:10,foodAmmo:6,eatRange:76,shotCooldown:0.5,shotSpeed:650,shotLife:0.65,shotDamage:5,spread:0.16,invincible:1,enemyHP:30,enemySpeed:100,enemyDamage:10,foodRespawn:5,foodLimit:4,dropChance:0.25,dropLimit:4},deadzone:0.22,stickThreshold:0.55,triggerThreshold:0.35,platforms:[{x:115,y:475,w:300,h:16},{x:490,y:335,w:300,h:16},{x:865,y:475,w:300,h:16}],colors:{background:'#171E29',grid:'#233041',ground:'#384658',platform:'#66788D',player:'#71D6DA',cheek:'#A0EBE9',muted:'#A2B3C6',text:'#E6EDF5',accent:'#EFB94F'}});

const FOODS = Object.freeze([
  {name:'スイカ',label:'散弾',color:'#D77575',ammo:6,weight:1,heal:10,damage:6,cooldown:0.5,speed:650,life:0.65,spread:[-0.16,-0.08,0,0.08,0.16],radius:5,bounces:0},
  {name:'ブドウ',label:'連射・貫通弾',color:'#A98BD0',ammo:12,weight:1,heal:5,damage:4,cooldown:0.15,speed:790,life:0.85,spread:[0],radius:4,bounces:0,maxHits:3},
  {name:'モモ',label:'重量弾',color:'#E4A18F',ammo:3,weight:2,heal:20,damage:30,cooldown:1,speed:480,life:1.25,spread:[0],radius:11,bounces:0},
  {name:'カボチャ',label:'跳弾',color:'#EFB94F',ammo:5,weight:1,heal:15,damage:12,cooldown:0.6,speed:630,life:2.4,spread:[0],radius:7,bounces:3,repeatHitDelay:0.2}
]);

// STEP 08.1: grape has a shorter warmup and efficient fire from the first shot.
const STANDARD_CHARGE_HOLD = 0.8;
const GRAPE_CHARGE = Object.freeze({hold:0.30,cooldown:0.10,maxHits:5,shotsPerSeed:2,color:'#DDBEFF'});

// STEP 04: tuning data; spawn order is fixed, food drops remain random.
const ENEMY_TYPES = Object.freeze({
  chase:{name:'追跡型',hp:30,speed:100,damage:10,gold:5,drop:0.25,w:42,h:42,color:'#D77575'},
  flying:{name:'飛行型',hp:20,speed:140,damage:8,gold:8,drop:0.25,w:38,h:32,color:'#8EB7EF'},
  heavy:{name:'重装型',hp:120,speed:40,damage:20,gold:15,drop:0.50,w:64,h:58,color:'#C5A66E'},
  thief:{name:'盗食型',hp:25,speed:180,damage:5,gold:10,drop:0.25,w:38,h:36,color:'#DA8DB2'}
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
 {id:'pk',name:'炸裂重量弾',pair:[2,3],cost:[1,2],desc:'直撃42・周囲に24ダメージ',damage:42,spread:[0],speed:500,life:1.2,radius:13,blast:105,blastDamage:24,color:'#FFD18F',cooldown:1.8}
]);
const recipeCost=r=>r.pair.map((i,j)=>FOODS[i].name+'×'+r.cost[j]).join(' + ');

// Stage data is separate from permanent progression; Stage 1 retains its original tuning.
const STAGES=Object.freeze([
 {id:1,name:'はじまりの森（仮）',bossName:'大樹の番人（仮）',waves:WAVES,platforms:CONFIG.platforms,slots:[{x:265,y:475},{x:640,y:335},{x:1015,y:475},{x:450,y:640},{x:830,y:640}],spawnInterval:1.6,maxAlive:7},
 {id:2,name:'風渡りの樹海（仮）',bossName:'疾風の翼獣（仮）',waves:[{counts:[5,3,0,0],bonusTime:75},{counts:[6,5,1,0],bonusTime:90},{counts:[7,6,2,1],bonusTime:105},{counts:[8,7,3,2],bonusTime:120},{counts:[9,9,4,3],bonusTime:135}],platforms:[{x:230,y:470,w:260,h:16},{x:510,y:350,w:260,h:16},{x:790,y:470,w:260,h:16},{x:510,y:570,w:260,h:16}],slots:[{x:360,y:470},{x:640,y:350},{x:920,y:470},{x:450,y:640},{x:830,y:640},{x:640,y:570}],spawnInterval:1.45,maxAlive:8}
]);
