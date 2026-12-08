'use strict';
class Combat {
  constructor(){this.reset()}
  reset(index=0,loadout=DEFAULT_LOADOUT,endless=false){this.endless=endless;this.practice=false;this.buildStats={hits:0,crits:0,raw:0,effective:0,heal:0,refund:0,shots:0,shieldGranted:0,shieldAbsorbed:0,shieldBreaks:0,deploys:0,detonations:0,deviceShots:0,retaliations:0,reflected:0,emergencies:0};this.setLayout(index);this.endlessBossKills=0;this.maxHitDamage=0;this.gold=0;this.totalKills=0;this.totalTime=0;this.totalDamage=0;this.waveResults=[];this.foodIds=[...loadout];this.foodCount=this.foodIds.length;this.seedSpent=Array(FOODS.length).fill(0);this.normalSpent=Array(FOODS.length).fill(0);this.damageByWeapon=Array(FOODS.length+1).fill(0);this.bossDamageByWeapon=Array(FOODS.length+1).fill(0);this.grapeSaved=0;this.foodEaten=Array(FOODS.length).fill(0);this.bossResult=null;this.slots=this.layout.slots;this.startWave(0);}
  setLayout(index){this.stageIndex=index;this.layout={...STAGES[index],platforms:STAGES[index].platforms.map(p=>({...p,prevY:p.y,clock:0})),slots:STAGES[index].slots.map(s=>({...s,platformIndex:STAGES[index].platforms.findIndex(p=>p.motion&&s.x>=p.x&&s.x<=p.x+p.w&&s.y===p.y)}))};this.slots=this.layout.slots;}
  startWave(index){if(this.endless&&index>0&&index%ENDLESS_RULES.bossInterval===0)this.setLayout(endlessField(index,this.stageIndex));this.wave=index;this.waveRule=this.endless?endlessWaveRule(index):this.layout.waves[index];if(this.endless){this.layout.spawnInterval=this.waveRule.spawnInterval;this.layout.maxAlive=this.waveRule.maxAlive;}this.defeatElapsed=null;this.boss=null;this.enemies=[];this.enemyShots=[];this.foods=[];this.bullets=[];this.particles=[];this.shotFX=[];this.supplyFX=[];this.bursts=[];this.blasts=[];this.devices=[];this.spawnTimer=0;this.enemyTimer=0;this.kills=0;this.time=0;this.damageTaken=0;this.shieldHits=0;this.killGold=0;this.specialGold=0;this.spawnCount=0;this.bossSupportTimers=[0,0,0];this.result=null;this.queue=[];if(this.endless?endlessBossWave(index):index===this.layout.waves.length){this.boss=this.stageIndex===4?new FoxBoss():this.stageIndex===3?new ArmadilloBoss():this.stageIndex===2?new RockBoss():this.stageIndex===1?new WingBoss():new BossBattle();if(this.endless){const scale=endlessBossScale(index);this.boss.spec={...this.boss.spec,hp:Math.round(this.boss.spec.hp*scale.hp)};this.boss.body.hp=this.boss.spec.hp;this.boss.body.maxHP=this.boss.spec.hp;}this.enemies=[this.boss.body];if(this.boss instanceof FoxBoss)this.boss.init(this);this.totalEnemies=1;this.foods=[0,3,4].map(slot=>this.makeFood(slot));this.updateBossSupport(0);return;}const types=Object.keys(ENEMY_TYPES),counts=[...this.waveRule.counts];this.totalEnemies=counts.reduce((a,b)=>a+b,0);while(counts.some(n=>n>0)){for(let i=0;i<types.length;i++)if(counts[i]>0){this.queue.push(types[i]);counts[i]--;}}this.foods=[0,3,4].map((slot,i)=>this.makeFood(slot,index===0?this.foodIds[i+1]:this.randomType()));for(let i=0;i<WAVE_RULES.initialEnemies;i++)this.spawnEnemy();}
  get remaining(){const n=this.enemies.length+this.queue.length;return this.boss instanceof FoxBoss&&this.boss.body.hp>0?Math.max(1,n):n;}
  spawnEnemy(){if(!this.queue.length)return;const type=this.queue.shift(),d=this.endless?endlessEnemyStats(type,this.wave):stageEnemyStats(type,this.stageIndex),id=this.spawnCount++,x=id%2===0?70:CONFIG.width-70;const anchor=type==='gunner'&&this.stageIndex===3?this.gunnerAnchor():null;this.enemies.push({type,id,x:anchor?anchor.x:x,platform:anchor?.platform??null,y:anchor?anchor.platform.y-d.h:type==='flying'?180+(id%3)*65:CONFIG.ground-d.h,w:d.w,h:d.h,hp:d.hp,maxHP:d.hp,stats:d,hit:0,vy:0,grounded:type!=='flying',jumpWait:0.3,carried:null,retreat:0,gunTimer:1.1+(id%3)*.4,gunAim:null,special:type==='thief'&&!this.enemies.some(e=>e.special)&&!this.specialGold});}
  // Stage 4 boss reinforcements: one per eligible platform; no repeatable rewards.
  suspendArmadilloSupport(){
    this.enemyShots=this.enemyShots.filter(s=>!s.owner?.bossSupport);
    for(const e of this.enemies)if(e.bossSupport){e.gunAim=null;e.gunTimer=Math.max(.9,e.gunTimer);}
  }
  updateBossSupport(dt){
    const boss=this.boss;if(this.stageIndex!==3||!(boss instanceof ArmadilloBoss))return;
    if(boss.body.hp<=0){this.enemies=this.enemies.filter(e=>!e.bossSupport);this.enemyShots=this.enemyShots.filter(s=>!s.owner?.bossSupport);return;}
    if(boss.state==='down'){for(const e of this.enemies)if(e.bossSupport&&e.platform)e.y=e.platform.y-e.h;return;}
    if(boss.state==='phase'){this.enemyShots=this.enemyShots.filter(s=>!s.owner?.bossSupport);return;}
    const indices=[0,2],delay=boss.phase===1?12:10;
    for(const i of indices){
      if(this.enemies.some(e=>e.bossSupport&&e.supportSlot===i&&e.hp>0)){this.bossSupportTimers[i]=delay;continue;}
      this.bossSupportTimers[i]=Math.max(0,this.bossSupportTimers[i]-dt);
      if(this.bossSupportTimers[i]>0)continue;
      const platform=this.layout.platforms[i],d=stageEnemyStats('gunner',this.stageIndex),id=this.spawnCount++;if(this.endless){const scale=endlessBossScale(this.wave);d.hp=Math.round(d.hp*scale.hp);d.damage=Math.round(d.damage*scale.damage);d.shotDamage=Math.round(d.shotDamage*scale.damage);}
      // Offset from fruit slot at platform center; platform anchor is shared with normal gunners.
      const x=platform.x+platform.w/2+(i===2?-70:70);
      this.enemies.push({type:'gunner',id,x,y:platform.y-d.h,platform,w:d.w,h:d.h,hp:d.hp,maxHP:d.hp,stats:d,hit:0,vy:0,grounded:true,jumpWait:.3,carried:null,retreat:0,gunTimer:1.8+i*.35,gunAim:null,special:false,bossSupport:true,supportSlot:i});
      this.bossSupportTimers[i]=delay;
      this.float(x,platform.y-d.h-15,'砲台出現','#FFD28A');
    }
  }
  gunnerAnchor(){
    const spots=[];for(const offset of [-80,80,0])for(const i of [1,0,2]){const p=this.layout.platforms[i];spots.push({platform:p,x:p.x+p.w/2+offset});}
    return spots.find(s=>!this.enemies.some(e=>e.type==='gunner'&&e.platform===s.platform&&Math.abs(e.x-s.x)<55))||spots[0];
  }
  settleWave(){if(this.result)return this.result;if(this.boss){const clear=this.boss.spec.clearGold;this.gold+=clear;this.result={wave:this.endless?this.wave+1:"BOSS",kills:this.kills,seconds:this.time,damage:this.damageTaken,killGold:this.killGold,special:0,clear,noDamage:0,time:0,total:this.killGold+clear};if(this.endless){this.result.boss=true;this.result.bossName=this.boss.spec.name;this.result.stage=this.layout.id;this.endlessBossKills++;this.waveResults.push(this.result);}else this.bossResult=this.result;return this.result;}const r=WAVE_RULES,clear=r.clearGold,noDamage=this.damageTaken===0&&!this.shieldHits?r.noDamageGold:0,time=Math.max(0,Math.min(r.maxTimeGold,Math.floor((this.waveRule.bonusTime-this.time)/2)));this.gold+=clear+noDamage+time;this.result={wave:this.wave+1,kills:this.kills,seconds:this.time,damage:this.damageTaken,killGold:this.killGold,special:this.specialGold,clear,noDamage,time,total:this.killGold+this.specialGold+clear+noDamage+time};this.waveResults.push(this.result);return this.result;}
  moveEnemy(e,dt,player){const d=e.stats,r=WAVE_RULES;e.hit=Math.max(0,e.hit-dt);e.jumpWait=Math.max(0,e.jumpWait-dt);let tx=player.x,ty=player.y+CONFIG.player.height/2-e.h/2,food=null;
    if(e.type==='illusion')return;
    if(e.type==='support'){const allies=this.enemies.filter(a=>a!==e&&a.hp>0&&a.type!=='support'&&a.type!=='boss'&&a.type!=='illusion');const a=allies.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];const tx=a?a.x+(a.x<player.x?-75:75):player.x;const ty=a?a.y:player.y;const dx=tx-e.x,dy=ty-e.y,dist=Math.hypot(dx,dy);if(dist>1){e.x+=dx/dist*Math.min(dist,d.speed*dt);e.y+=dy/dist*Math.min(dist,d.speed*dt);}e.x=Math.max(28,Math.min(1252,e.x));e.y=Math.max(130,Math.min(640-e.h,e.y));return;}
    if(e.type==='gunner'){this.moveGunner(e,dt,player);return;}
    if(e.type==='thief'){if(e.carried!==null&&e.retreat>0){e.retreat-=dt;tx=e.x<CONFIG.width/2?30:CONFIG.width-30;ty=CONFIG.ground-e.h;}else if(e.carried===null&&this.foods.length){food=this.foods.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-e.y-e.h/2)<=Math.hypot(b.x-e.x,b.y-e.y-e.h/2)?a:b);tx=food.x;ty=food.y-e.h/2;}}
    if(e.type!=='flying'&&e.type!=='heavy'&&ty<400&&e.y+e.h>500){const p=this.layout.platforms[e.x<CONFIG.width/2?0:2];tx=p.x+p.w/2;ty=p.y-e.h;}
    const dx=tx-e.x;if(e.type==='flying'){const dy=ty-e.y,dist=Math.hypot(dx,dy);if(dist>1){e.x+=dx/dist*Math.min(dist,d.speed*dt);e.y+=dy/dist*Math.min(dist,d.speed*dt);}e.y=Math.max(65,Math.min(CONFIG.ground-e.h,e.y));}else{e.x+=Math.sign(dx)*Math.min(Math.abs(dx),d.speed*dt);if(e.type!=='heavy'&&e.grounded&&e.jumpWait===0&&ty<e.y-45&&Math.abs(dx)<280){e.vy=-r.enemyJump;e.grounded=false;e.jumpWait=0.6;}if(e.grounded&&ty>e.y+e.h+45&&e.y+e.h<CONFIG.ground-1){e.y+=2;e.grounded=false;}const old=e.y+e.h;e.vy=Math.min(1000,e.vy+r.enemyGravity*dt);e.y+=e.vy*dt;e.grounded=false;if(e.vy>=0){let land=CONFIG.ground;if(e.type!=='heavy')for(const p of this.layout.platforms){if(old<=(e.riding===p?p.y:(p.prevY??p.y))+0.1&&e.y+e.h>=p.y&&e.x+e.w/2>p.x&&e.x-e.w/2<p.x+p.w&&p.y<land)land=p.y;}if(e.y+e.h>=land){e.y=land-e.h;e.vy=0;e.grounded=true;}}}
    e.x=Math.max(e.w/2,Math.min(CONFIG.width-e.w/2,e.x));if(food&&this.foods.includes(food)&&Math.hypot(food.x-e.x,food.y-(e.y+e.h/2))<=r.thiefGrabRange){e.carried=food.type;e.retreat=r.thiefRetreatTime;this.foods=this.foods.filter(f=>f!==food);this.float(e.x,e.y-15,'食材を奪った！','#F6B4D5');}}
  moveGunner(e,dt,p){const dx=p.x-e.x;if(e.platform){e.y=e.platform.y-e.h;}else if(e.gunAim===null&&Math.abs(dx)>330)e.x+=Math.sign(dx)*Math.min(Math.abs(dx)-330,e.stats.speed*dt);e.x=Math.max(e.w/2,Math.min(CONFIG.width-e.w/2,e.x));e.gunTimer-=dt;if(e.gunAim===null&&e.gunTimer<=.65)e.gunAim=Math.atan2(p.y+26-e.y-22,p.x-e.x);if(e.gunTimer<=0){const a=e.gunAim;this.enemyShots.push({x:e.x,y:e.y+22,vx:Math.cos(a)*340,vy:Math.sin(a)*340,r:9,life:3,damage:e.stats.shotDamage,owner:e});e.gunAim=null;e.gunTimer=2.5;}}
  updateEnemyShots(dt,p,say){for(const s of this.enemyShots){if(s.owner?.bossSupport&&this.boss?.state==='down'){s.life=0;continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-p.x)<CONFIG.player.width/2+s.r&&s.y>p.y-s.r&&s.y<p.y+CONFIG.player.height+s.r){if(this.hurt(p,s.damage,say,s.owner))s.life=0;}}this.enemyShots=this.enemyShots.filter(s=>s.life>0);}
  randomType(){return this.foodIds[Math.floor(Math.random()*this.foodCount)]}
  makeFood(slot,type=this.randomType()){const p=this.slots[slot];return{x:p.x,y:p.y-15,slot,type,source:'time'};}
  nearest(player){let best=null,dist=CONFIG.combat.eatRange;for(const f of this.foods){const d=Math.hypot(f.x-player.x,f.y-(player.y+CONFIG.player.height/2));if(d<=dist){dist=d;best=f;}}return best;}
  select(player,state,say,allowPadDirect=true){let slot=Math.max(0,this.foodIds.indexOf(player.selected));if(state.pressed.prev!==state.pressed.next)slot=(slot+(state.pressed.next?1:this.foodCount-1))%this.foodCount;for(let i=0;i<this.foodCount;i++)if(state.pressed['slot'+(i+1)]||(allowPadDirect&&state.pressed['padSlot'+(i+1)]))slot=i;const index=this.foodIds[slot];if(index!==player.selected){player.selected=index;say(`${FOODS[index].name}：${player.ammo}発`);}}
  eat(player,say){const c=CONFIG.combat,f=this.nearest(player);if(!f){say('食材が近くにありません');return;}const w=FOODS[f.type],hp=Math.min(Math.round(w.heal*player.healRate),player.maxHP-player.hp),ammo=Math.min(w.ammo+player.ammoBonus,Math.floor((player.capacity-player.used)/w.weight),this.practice?Math.max(0,16-player.inventory[f.type]):Infinity);GameAudio.se(6);if(hp>0)GameAudio.se(16);player.hp+=hp;if(player.skills.has("overflowShield"))this.addShield(player,Math.max(0,Math.round(w.heal*player.healRate)-hp)*BUILD_TUNING.overflowPct/100);this.addSupplyFX("eat",player,{x:f.x,y:f.y,type:f.type,ammo});if(hp>0)this.addSupplyFX("heal",player);player.inventory[f.type]+=ammo;this.foodEaten[f.type]++;this.foods=this.foods.filter(x=>x!==f);this.float(f.x,f.y,`HP +${this.formatDamage(hp)} / 種 +${ammo}`,'#A8E59B');say(`${w.name}を食べた：HP +${this.formatDamage(hp)} / 種 +${ammo}${ammo<w.ammo+player.ammoBonus?'（容量制限）':''}`);}
  aim(player,state){return state.actions.aimUp?-Math.PI/2:state.actions.aimDown?Math.PI/2:player.facing===1?0:Math.PI;}
  emit(player,w,base,mult=1,source=player.selected){if(player.facing!==undefined)this.muzzleFX(Math.max(w.radius,Math.min(CONFIG.width-w.radius,player.x+Math.cos(base)*25)),Math.max(60+w.radius,Math.min(CONFIG.ground-w.radius,player.y+23+Math.sin(base)*20)),base,w.color,source,mult>1||w.chargedGrape||w.guaranteed||w.persistent);for(const spread of w.spread){const a=base+spread;this.bullets.push({x:Math.max(w.radius,Math.min(CONFIG.width-w.radius,player.x+Math.cos(base)*25)),y:Math.max(60+w.radius,Math.min(CONFIG.ground-w.radius,player.y+23+Math.sin(base)*20)),source,critRate:w.pair?w.pair.reduce((n,i)=>n+(i===5?BUILD_TUNING.berryRate:BUILD_TUNING.baseRate),0)/2:(source===5?BUILD_TUNING.berryRate:BUILD_TUNING.baseRate),critMultiplier:w.critMultiplier??BUILD_TUNING.multiplier,guaranteed:!!w.guaranteed,critPierce:!!w.critPierce,critBounce:w.critBounce??0,critAge:w.critAge??0,initialLife:w.life,pair:w.pair??null,impacts:0,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,life:w.life,damage:Math.round(w.damage*effectiveAttack(player,this)*mult*10)/10,r:w.radius,color:w.color,bounces:w.bounces??0,type:w.bounces?3:0,hitsLeft:w.maxHits??1,hitEnemies:new Set(),hitHistory:new Map(),repeatHitDelay:w.repeatHitDelay??.2,reflection:0,homing:w.homing??0,persistent:w.persistent??false,target:null,returnArc:null,blast:w.blast??0,blastDamage:(w.blastDamage??0)*effectiveAttack(player,this)*mult});}}
  shoot(player,state,say,mult=1,cost=1,profile=null){if(player.shotCooldown>0)return false;const w=profile??FOODS[player.selected],grape=player.selected===1;const credit=grape&&player.grapeCredit>0;if(grape)cost=credit?0:1;if(player.ammo<cost){if(state.pressed.shoot||cost>1){GameAudio.se(12);say('弾切れ！ 食材を食べるか弾を切り替えよう');}return false;}GameAudio.se(cost>1||w.chargedGrape?10:7);player.inventory[player.selected]-=cost;this.seedSpent[player.selected]+=cost;this.normalSpent[player.selected]+=cost;if(grape){if(credit){player.grapeCredit--;this.grapeSaved++;}else player.grapeCredit=(w.chargedGrape?BUILD_TUNING.grapeCharge:BUILD_TUNING.grapeNormal)-1;}player.shotCooldown=w.cooldown/player.fireRate;this.buildStats.shots++;if(w.deploy){this.deployCoconut(player,w,this.aim(player,state),player.selected);this.addShield(player,w.charged?BUILD_TUNING.cocoChargeShield:BUILD_TUNING.cocoShield);say(w.charged?'要塞弾！':'防衛設置弾！');}else this.emit(player,w,this.aim(player,state),mult);return true;}
  combo(player,state,say){const w=RECIPES.find(r=>r.id===player.equipped&&player.recipes.has(r.id)&&r.pair.every(i=>player.foodIds.includes(i)));if(!w){say('合成弾：レシピ未装備');return false;}if(player.comboCooldown>0){say('合成弾：再使用待ち');return false;}if(w.pair.some((i,j)=>player.inventory[i]<w.cost[j])){GameAudio.se(12);say('合成弾：種が不足 / '+recipeCost(w));return false;}GameAudio.se(11);w.pair.forEach((i,j)=>{player.inventory[i]-=w.cost[j];this.seedSpent[i]+=w.cost[j];});this.buildStats.shots++;player.comboCooldown=w.cooldown;const base=this.aim(player,state);if(w.deploy)this.deployCoconut(player,w,base,COMBO_SOURCE);else this.emit(player,w,base,1,COMBO_SOURCE);for(let i=1;i<(w.burst??1);i++)this.bursts.push({w,base,time:i*.09});say(w.name+'！');return true;}
  charge(player,state,dt,say){
    if(!player.skills.has('charge'))return false;
    // Grape retains automatic fire. Other foods still fire on release.
    if(state.actions.shoot){
      if(state.pressed.shoot){GameAudio.se(8);player.chargeTime=0;player.chargeSlot=player.selected;}
      if(player.chargeSlot!==null&&player.chargeSlot!==player.selected){GameAudio.stopSE(8,9);player.chargeSlot=null;player.chargeTime=0;say('弾切替：チャージ解除');}
      if(player.chargeSlot!==null){
        const hold=player.chargeSlot===1?GRAPE_CHARGE.hold:STANDARD_CHARGE_HOLD;
        const wasReady=player.chargeTime>=hold;
        player.chargeTime=Math.min(hold,player.chargeTime+dt);if(!wasReady&&player.chargeTime>=hold){GameAudio.stopSE(8);GameAudio.se(9);}
        if(player.chargeSlot===1){
          const ready=player.chargeTime>=GRAPE_CHARGE.hold;
          if(ready&&!wasReady){player.shotCooldown=Math.min(player.shotCooldown,GRAPE_CHARGE.cooldown/player.fireRate);say('ブドウ：強化連射！');}
          const profile=ready?{...FOODS[1],cooldown:GRAPE_CHARGE.cooldown,maxHits:GRAPE_CHARGE.maxHits,color:GRAPE_CHARGE.color,chargedGrape:true}:FOODS[1];
          this.shoot(player,state,say,1,1,profile);
        }
      }
      return true;
    }
    if(player.chargeSlot!==null){
      GameAudio.stopSE(8);const ready=player.chargeTime>=STANDARD_CHARGE_HOLD,slot=player.chargeSlot;player.chargeSlot=null;player.chargeTime=0;
      if(slot!==player.selected){say('弾切替：チャージ解除');return true;}
      if(slot===1)return true; // release stops grape fire; never emit a bonus shot
      if(player.shotCooldown>0)return true;
      if(ready){if(slot===4){if(this.shoot(player,state,say,1,2,MIKAN_CHARGE))say('ミカン：執着追尾弾！');}else if(slot===5){if(this.shoot(player,state,say,1.5,2,{...FOODS[5],guaranteed:true,color:'#FFD28A'}))say('イチゴ：確定会心弾！');}else if(slot===6){this.shoot(player,state,say,1,2,{...FOODS[6],charged:true,damage:BUILD_TUNING.cocoChargeDamage,blast:140});}else if(this.shoot(player,state,say,2.5,2))say('チャージショット！');}
      else this.shoot(player,{...state,pressed:{...state.pressed,shoot:true}},say);
    }
    return true;
  }
  recordDamage(e,amount,source){if(e.type==='illusion'){this.boss?.hitClone(e,this);return 0;}if(e.type!=='boss'&&e.type!=='support'&&this.enemies.some(a=>a.type==='support'&&a.hp>0&&Math.hypot(a.x-e.x,a.y+a.h/2-e.y-e.h/2)<=180)){amount*=1-FOX_TUNING.supportReduction/100;this.float(e.x,e.y-32,'GUARD','#9BE6C2');}const boss=this.boss?.body===e?this.boss:null;if(boss?.state==='phase'){if(!this.particles.some(p=>p.text==='ARMOR'))this.float(e.x,e.y-12,'ARMOR','#FFD28A');return 0;}if(boss instanceof ArmadilloBoss)amount=boss.absorb(amount,this);if(boss instanceof FoxBoss){if(boss.hidden||boss.state==='spectralSummon')return 0;const guard=boss.guard();if(guard>0){amount*=1-guard;this.float(e.x,e.y-32,`結界 ${Math.round(guard*100)}%`,'#C4A7F0');}}const floor=boss instanceof FoxBoss?boss.spec.hp*boss.threshold():boss?.phase===1?boss.spec.hp*boss.spec.phaseAt:0;const actual=Math.min(Math.max(0,e.hp-floor),Math.max(0,amount));if(this.endless&&Number.isFinite(actual))this.maxHitDamage=Math.max(this.maxHitDamage,actual);e.hp-=actual;if(boss instanceof FoxBoss&&boss.checkThreshold(this)){}else if(boss&&beginBossPhase(boss)){if(boss instanceof ArmadilloBoss)boss.phaseChange();if(boss instanceof FoxBoss)boss.phaseChange(this);}if(boss instanceof FoxBoss&&e.hp<=0){boss.clearClones(this);boss.shots=[];boss.zones=[];}if(Number.isInteger(source)&&source>=0&&source<=COMBO_SOURCE){this.damageByWeapon[source]+=actual;if(e.type==='boss')this.bossDamageByWeapon[source]+=actual;}return actual;}
  impact(e,amount,b){const p=this.activePlayer;if(!p)return {actual:this.recordDamage(e,amount,b.source),crit:false};const rate=Math.min(1,Math.max(0,b.critRate+critRateBonus(p)+(p.skills.has('focus')&&this.totalTime-p.lastHurt>=5?.2:0)+(p.skills.has('crisis')&&p.hp/p.maxHP<=.3?.3:0)+b.reflection*b.critBounce+(b.initialLife-b.life>=.5?b.critAge:0)));const crit=b.guaranteed||Math.random()<rate;const raw=amount*(crit?b.critMultiplier+critPowerBonus(p):1);const actual=this.recordDamage(e,raw,b.source);if(actual<=0){if(e.type!=='illusion')this.addShotFX('guard',e.x,e.y+e.h/2,'#BCCDDC',0,14,.13);return {actual,crit:false};}this.impactFX(e,b,crit);const m=this.buildStats;m.hits++;m.raw+=raw;m.effective+=actual;if(crit){GameAudio.se(15);m.crits++;if(p.skills.has("critShield")&&this.totalTime-p.critShieldAt>=BUILD_TUNING.critShieldDelay){this.addShield(p,BUILD_TUNING.critShieldAmount);p.critShieldAt=this.totalTime;}if(p.skills.has('critHeal')&&this.totalTime-p.critHealAt>=1){const healed=Math.min(3,p.maxHP-p.hp);if(healed>0)GameAudio.se(16);p.hp+=healed;if(healed>0)this.addSupplyFX("heal",p);p.critHealAt=this.totalTime;m.heal+=healed;}if(p.skills.has('critRefund')&&this.totalTime-p.critRefundAt>=1&&Math.random()<.3){const ids=b.pair??[b.source];const i=ids.find(i=>FOODS[i]&&p.foodIds.includes(i)&&p.used+FOODS[i].weight<=p.capacity);if(i!==undefined){p.inventory[i]++;m.refund++;p.critRefundAt=this.totalTime;}}this.float(e.x,e.y-28,'CRITICAL! '+this.formatDamage((this.boss instanceof ArmadilloBoss||this.boss instanceof FoxBoss)&&e===this.boss.body?actual:raw),'#FFD28A');}else this.float(e.x,e.y-8,`-${this.formatDamage(actual)}`,b.color);return {actual,crit};}
  startDefeat(){if(!this.boss||this.defeatElapsed!==null)return false;GameAudio.se(28);this.defeatElapsed=0;this.bullets=[];this.bursts=[];this.blasts=[];this.devices=[];this.enemyShots=[];this.particles=[];this.shotFX=[];this.supplyFX=[];this.boss.shots=[];this.boss.attack=null;this.boss.state='defeated';if(this.boss.zones)this.boss.zones=[];if(this.boss.walls)this.boss.walls=[];return true;}
  updateDefeat(dt){if(this.defeatElapsed===null)return false;this.defeatElapsed=Math.min(BOSS_DEFEAT_DURATION,this.defeatElapsed+dt);return this.defeatElapsed>=BOSS_DEFEAT_DURATION;}
  explode(b,target){GameAudio.se(20);this.blasts.push({x:b.x,y:b.y,r:b.blast,life:.25});for(const e of this.enemies){if(e===target||e.hp<=0||Math.hypot(e.x-b.x,e.y+e.h/2-b.y)>b.blast)continue;const {actual}=this.impact(e,b.blastDamage,b);if(actual>0)e.hit=.13;}}
  // Display rounding only; preserve full precision for combat calculations.
  formatDamage(value){return String(Number(value.toFixed(1)));}
  float(x,y,text,color){this.particles.push({x,y,text,color,life:0.85});}
  drop(e){if(Math.random()>=ENEMY_TYPES[e.type].drop||this.foods.filter(f=>f.source==='drop').length>=CONFIG.combat.dropLimit)return;let x=Math.max(20,Math.min(CONFIG.width-20,e.x));for(const offset of [0,35,-35,70,-70,105,-105]){const candidate=Math.max(20,Math.min(CONFIG.width-20,x+offset));if(!this.foods.some(f=>Math.hypot(f.x-candidate,f.y-(CONFIG.ground-15))<30)){x=candidate;break;}}this.foods.push({x,y:CONFIG.ground-15,type:this.randomType(),source:'drop',slot:null});this.float(x,CONFIG.ground-45,'DROP!','#EFB94F');}
  // The citrus charge has its own return flight, not piercing or ricochet.
  movePersistent(b,dt){
    b.life-=dt;if(b.life<=0)return;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),lo=60+b.r,hi=CONFIG.ground-b.r;
    const arc=b.returnArc;
    if(arc){
      arc.t=Math.min(1,arc.t+dt/.42);const t=arc.t,u=1-t,ox=b.x,oy=b.y;
      b.x=u*u*arc.x+2*u*t*arc.cx+t*t*arc.tx;b.y=u*u*arc.y+2*u*t*arc.cy+t*t*arc.ty;
      if(dt>0){b.vx=(b.x-ox)/dt;b.vy=(b.y-oy)/dt;}
      if(t===1)b.returnArc=null;return; // no damage during the outward arc
    }
    const current=Math.atan2(b.vy,b.vx);
    if(!b.target||b.target.hp<=0||!this.enemies.includes(b.target)){
      b.target=null;let best=Infinity;
      for(const e of this.enemies){if(e.hp<=0)continue;const dx=e.x-b.x,dy=e.y+e.h/2-b.y,d=Math.hypot(dx,dy),a=Math.atan2(Math.sin(Math.atan2(dy,dx)-current),Math.cos(Math.atan2(dy,dx)-current));if(d<best&&(b.hitsLeft<3||d<650&&Math.abs(a)<Math.PI*.72)){best=d;b.target=e;}}
    }
    const e=b.target;let a=current;
    if(e){const dx=e.x-b.x,dy=e.y+e.h/2-b.y,d=Math.hypot(dx,dy),delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-current),Math.cos(Math.atan2(dy,dx)-current));a=d<110?Math.atan2(dy,dx):current+clamp(delta,-b.homing*dt,b.homing*dt);}
    const speed=MIKAN_CHARGE.speed;b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;
    const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
    if(!e&&(nx<b.r||nx>CONFIG.width-b.r||ny<lo||ny>hi)){b.life=0;return;}
    b.x=clamp(nx,b.r,CONFIG.width-b.r);b.y=clamp(ny,lo,hi);
    if(!e||Math.abs(b.x-e.x)>e.w/2+b.r||b.y<e.y-b.r||b.y>e.y+e.h+b.r)return;
    const {actual}=this.impact(e,b.damage,b);if(actual>0)e.hit=.13;b.hitsLeft--;
    if(b.hitsLeft<=0){b.life=0;return;}
    // Choose a point outside the hitbox, with room to fly a visible curve.
    const ey=e.y+e.h/2, candidates=[{x:e.x-e.w/2-115,y:ey},{x:e.x+e.w/2+115,y:ey},{x:e.x,y:e.y-115},{x:e.x,y:e.y+e.h+115}].filter(p=>p.x>=b.r&&p.x<=CONFIG.width-b.r&&p.y>=lo&&p.y<=hi);
    const p=candidates.sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0]??{x:clamp(e.x+(e.x<CONFIG.width/2?180:-180),b.r,CONFIG.width-b.r),y:clamp(ey,lo,hi)};
    const dx=p.x-b.x,dy=p.y-b.y,len=Math.hypot(dx,dy)||1;
    const c1={x:(b.x+p.x)/2-dy/len*85,y:(b.y+p.y)/2+dx/len*85},c2={x:(b.x+p.x)/2+dy/len*85,y:(b.y+p.y)/2-dx/len*85};
    const room=c=>Math.min(c.x-b.r,CONFIG.width-b.r-c.x,c.y-lo,hi-c.y),c=room(c1)>=room(c2)?c1:c2;
    b.returnArc={t:0,x:b.x,y:b.y,cx:clamp(c.x,b.r,CONFIG.width-b.r),cy:clamp(c.y,lo,hi),tx:p.x,ty:p.y};
  }
  moveBullet(b,dt){if(b.persistent){this.movePersistent(b,dt);return;}if(b.homing){const speed=Math.hypot(b.vx,b.vy),current=Math.atan2(b.vy,b.vx);let target=null,best=Infinity;for(const e of this.enemies){if(e.hp<=0||b.hitEnemies.has(e))continue;const dx=e.x-b.x,dy=e.y+e.h/2-b.y,d=Math.hypot(dx,dy);const angle=Math.atan2(Math.sin(Math.atan2(dy,dx)-current),Math.cos(Math.atan2(dy,dx)-current));if(d<best&&d<650&&Math.abs(angle)<Math.PI*.72){best=d;target=angle;}}if(target!==null){const a=current+Math.max(-b.homing*dt,Math.min(b.homing*dt,target));b.vx=Math.cos(a)*speed;b.vy=Math.sin(a)*speed;}}const ox=b.x,oy=b.y;b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.life<=0)return;let flipX=false,flipY=false;const lo=60+b.r,hi=CONFIG.ground-b.r;if(b.x<b.r||b.x>CONFIG.width-b.r){flipX=true;b.x=Math.max(b.r,Math.min(CONFIG.width-b.r,b.x));}if(b.y<lo||b.y>hi){flipY=true;b.y=Math.max(lo,Math.min(hi,b.y));}
    // Platforms are pass-through for ordinary shots, but reflect pumpkin shots vertically.
    if(b.type===3&&!flipY){for(const p of this.layout.platforms){if(b.x+b.r<p.x||b.x-b.r>p.x+p.w)continue;if(b.vy>0&&oy+b.r<=p.y&&b.y+b.r>=p.y){b.y=p.y-b.r;flipY=true;break;}if(b.vy<0&&oy-b.r>=p.y+p.h&&b.y-b.r<=p.y+p.h){b.y=p.y+p.h+b.r;flipY=true;break;}}}
    if(flipX||flipY){if(b.bounces<=0){b.life=0;return;}b.bounces--;b.reflection++;if(flipX)b.vx*=-1;if(flipY)b.vy*=-1;this.addShotFX("bounce",b.x,b.y,b.color,Math.atan2(b.vy,b.vx),15,.16);}
    // Ordinary/piercing shots hit each enemy once. Pumpkin persists and can
    // re-hit only after a reflection AND a minimum interval (no overlap DPS).
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      if(b.type===3){const last=b.hitHistory.get(e);if(last&&(last.reflection===b.reflection||last.life-b.life<b.repeatHitDelay))continue;}
      else if(b.hitEnemies.has(e))continue;
      if(Math.abs(b.x-e.x)<=e.w/2+b.r&&b.y>=e.y-b.r&&b.y<=e.y+e.h+b.r){
        const {actual,crit}=this.impact(e,b.damage,b);if(actual>0)e.hit=.13;if(b.blast)this.explode(b,e);
        if(b.type===3)b.hitHistory.set(e,{reflection:b.reflection,life:b.life});
        else{b.hitEnemies.add(e);b.impacts++;b.hitsLeft--;if(b.critPierce&&crit&&b.impacts+b.hitsLeft<5)b.hitsLeft++;}
        
        if(b.type!==3&&(b.hitsLeft<=0||b.critPierce&&b.impacts>=5)){b.life=0;break;}
      }
    }}
  update(dt,player,state,say){this.activePlayer=player;const c=CONFIG.combat,foodInterval=(this.boss?this.boss.spec.foodRespawn:c.foodRespawn)/player.foodRate;this.time+=dt;this.spawnTimer+=dt;if(this.spawnTimer>=foodInterval){this.spawnTimer-=foodInterval;const free=this.slots.map((_,i)=>i).filter(i=>!this.foods.some(f=>f.slot===i||Math.hypot(f.x-this.slots[i].x,f.y-(this.slots[i].y-15))<35));if(free.length&&this.foods.filter(f=>f.source==='time').length<c.foodLimit)this.foods.push(this.makeFood(free[Math.floor(Math.random()*free.length)]));}
    this.select(player,state,say);if(state.pressed.eat)this.eat(player,say);if(state.pressed.combo)this.combo(player,state,say);const charging=this.charge(player,state,dt,say);if(state.actions.shoot&&!charging)this.shoot(player,state,say);for(const q of this.bursts){q.time-=dt;if(q.time<=0)this.emit(player,q.w,q.base,1,COMBO_SOURCE);}this.bursts=this.bursts.filter(q=>q.time>0);for(const b of this.blasts)b.life-=dt;this.blasts=this.blasts.filter(b=>b.life>0);
    this.totalTime+=dt;this.tickShield(player,dt);this.enemyTimer+=dt;if(this.enemyTimer>=this.layout.spawnInterval&&this.enemies.length<this.layout.maxAlive&&this.queue.length){this.enemyTimer=0;this.spawnEnemy();}
    for(const e of this.enemies)if(e.type!=='boss'&&e.type!=='illusion'&&e.hp>0&&!(e.bossSupport&&(this.boss.state==='phase'||this.boss.state==='down'||this.boss.body.hp<=0))){if(this.practice)e.hit=Math.max(0,e.hit-dt);else this.moveEnemy(e,dt,player);}
    this.updateDevices(dt,player);for(const b of this.bullets)this.moveBullet(b,dt);this.bullets=this.bullets.filter(b=>b.life>0);
    for(const e of this.enemies)if(e.hp<=0){if(e.type==='illusion')continue;if(e.type!=='boss')GameAudio.se(14);if(this.practice){e.hp=e.maxHP;this.kills++;this.totalKills++;this.float(e.x,e.y-30,'TARGET RESET','#71D6DA');continue;}if(e.bossSupport){this.float(e.x,e.y-30,'砲台撃破','#71D6DA');continue;}const d=e.type==='boss'?this.boss.spec:e.stats;this.kills++;this.totalKills++;this.gold+=d.gold;this.killGold+=d.gold;this.float(e.x,e.y-30,`+${d.gold} G`,'#EFB94F');if(e.special&&!this.specialGold){this.specialGold=WAVE_RULES.specialGold;this.gold+=this.specialGold;this.float(e.x,e.y-52,`SPECIAL +${this.specialGold} G`,'#F6B4D5');}if(e.carried!==null){this.foods.push({x:e.x,y:CONFIG.ground-15,type:e.carried,source:'drop',slot:null});this.float(e.x,e.y-72,'食材を取り戻した！','#A8E59B');}else if(e.type!=='boss')this.drop(e);}this.enemies=this.enemies.filter(e=>e.hp>0);
    if(this.boss&&this.boss.body.hp>0)this.boss.update(dt,player,this,say);this.updateBossSupport(dt);this.updateEnemyShots(dt,player,say);for(const e of this.enemies){if(e.type==='illusion'||e.hp<=0||e.type==='boss'&&this.boss instanceof FoxBoss&&['opening','summon','spectralSummon','down'].includes(this.boss.state))continue;if(!(e.bossSupport&&['phase','down'].includes(this.boss.state))&&!(e.type==='boss'&&(this.boss.state==='phase'||(this.boss instanceof RockBoss&&this.boss.state==='move')||(this.boss instanceof ArmadilloBoss&&(this.boss.state==='down'||this.boss.state==='attack'&&this.boss.attack==='rush'))))&&Math.abs(player.x-e.x)<(CONFIG.player.width+e.w)/2&&player.y<e.y+e.h&&player.y+CONFIG.player.height>e.y)this.hurt(player,e.type==='boss'?this.boss.spec.damage:e.stats.damage,say,e);}
    this.tickShotFX(dt);this.tickSupplyFX(dt);for(const p of this.particles){p.life-=dt;p.y-=30*dt;}this.particles=this.particles.filter(p=>p.life>0);}
  hurt(player,amount,say,source=null){if(this.practice)return false;if(this.endless&&this.boss&&(source?.type==='boss'||source?.type==='illusion'))amount=Math.round(amount*endlessBossScale(this.wave).damage);if(player.hp<=0||player.invincible>0||(player.dashTime>0&&player.skills.has('invDash')))return false;const oldHp=player.hp;const absorbed=Math.min(player.shield,amount);player.shield-=absorbed;this.buildStats.shieldAbsorbed+=absorbed;if(absorbed>0){this.addSupplyFX("absorb",player);GameAudio.se(18);this.float(player.x,player.y-45,'SHIELD -'+Math.round(absorbed),'#71D6DA');if(player.shield<=0){this.addSupplyFX("break",player);GameAudio.se(19);this.buildStats.shieldBreaks++;this.breakShield(player);}}const damage=Math.min(player.hp,Math.max(0,amount-absorbed));if(damage>0)GameAudio.se(13);player.hp-=damage;if(absorbed>0&&player.skills.has('reflectShield')&&source&&this.enemies.includes(source)&&source.hp>0){const actual=this.recordDamage(source,absorbed*BUILD_TUNING.reflectPct/100,null);this.buildStats.reflected+=actual;this.buildStats.raw+=absorbed*BUILD_TUNING.reflectPct/100;this.buildStats.effective+=actual;if(actual>0)this.float(source.x,source.y-40,'REFLECT '+this.formatDamage(actual),'#C4A7F0');}if(player.skills.has('emergencyShield')&&player.hp>0&&oldHp/player.maxHP>.3&&player.hp/player.maxHP<=.3&&this.totalTime-player.emergencyAt>=BUILD_TUNING.emergencyDelay){player.emergencyAt=this.totalTime;this.buildStats.emergencies++;this.addShield(player,player.maxHP*BUILD_TUNING.emergencyPct/100);}player.lastHurt=this.totalTime;player.regenClock=0;this.damageTaken+=damage;this.totalDamage+=damage;if(absorbed>0)this.shieldHits=(this.shieldHits??0)+1;player.invincible=CONFIG.combat.invincible;this.float(player.x,player.y-10,`HP -${this.formatDamage(damage)}`,'#F38D8D');say(`被弾：HP -${this.formatDamage(damage)}${absorbed?' / SHIELD -'+this.formatDamage(absorbed):''}`);return true;}
  // STEP19.1: visual-only, deterministic effects; never consume gameplay RNG.
  addShotFX(kind,x,y,color,angle,size,duration){
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const pool=this.shotFX;
    if(pool.length>=96){
      const i=pool.findIndex(f=>f.kind!=='crit');
      if(i<0&&kind!=='crit')return;
      pool.splice(i<0?0:i,1);
    }
    pool.push({kind,x,y,color,angle,size,life:duration,duration});
  }
  muzzleFX(x,y,angle,color,source,powered=false){
    const size=powered||source===COMBO_SOURCE?25:source===2?23:source===1?12:source===0?19:16;
    this.addShotFX('muzzle',x,y,color,angle,size,powered?.15:.10);
  }
  impactFX(e,b,crit){
    // Device profiles have no bullet position: use the enemy's centre.
    const x=Number.isFinite(b.x)?Math.max(e.x-e.w/2,Math.min(e.x+e.w/2,b.x)):e.x;
    const y=Number.isFinite(b.y)?Math.max(e.y,Math.min(e.y+e.h,b.y)):e.y+e.h/2;
    const angle=Math.atan2(b.vy||0,b.vx||1);
    const size=crit?29:b.source===2?23:b.source===1?11:17;
    this.addShotFX(crit?'crit':'hit',x,y,crit?'#FFD28A':b.color,angle,size,crit?.30:.19);
  }
  tickShotFX(dt){
    for(const f of this.shotFX)f.life-=dt;
    this.shotFX=this.shotFX.filter(f=>f.life>0);
  }
  drawShotFX(ctx){
    ctx.save();ctx.beginPath();ctx.rect(0,60,CONFIG.width,CONFIG.ground-60);ctx.clip();
    for(const f of this.shotFX)drawShotEffect(ctx,f);
    ctx.restore();
  }
  // STEP19.2: visual-only effects. No gameplay RNG or stat changes.
  addSupplyFX(kind,p,extra={}){
    const pool=this.supplyFX;
    const duration={eat:.23,heal:.40,grant:.32,absorb:.22,break:.38,expire:.25}[kind];
    if(!duration)return;
    // Refresh repeated effects instead of stacking rings on the player.
    if(kind!=='eat'&&kind!=='break'){
      const prev=pool.findIndex(f=>f.kind===kind);
      if(prev>=0)pool.splice(prev,1);
    }
    if(pool.length>=24){
      const i=pool.findIndex(f=>f.kind!=='break');
      if(i<0&&kind!=='break')return;
      pool.splice(i<0?0:i,1);
    }
    pool.push({kind,x:p.x,y:p.y+26,life:duration,duration,...extra});
  }
  tickSupplyFX(dt){
    for(const f of this.supplyFX)f.life-=dt;
    this.supplyFX=this.supplyFX.filter(f=>f.life>0);
  }
  drawSupplyFX(ctx,p){
    ctx.save();ctx.beginPath();ctx.rect(0,60,CONFIG.width,CONFIG.ground-60);ctx.clip();
    const reduced=typeof motionPreference!=='undefined'&&motionPreference.matches;
    for(const f of this.supplyFX)drawSupplyEffect(ctx,f,p,reduced);
    ctx.restore();
  }
  draw(ctx,player){
    const nearest=this.nearest(player);
    const drawFood=(f,highlight=false)=>{
      const w=FOODS[f.type],ready=f===nearest;
      ctx.save();ctx.translate(f.x,f.y);
      ctx.fillStyle=highlight?'#101722':'#111722b8';ctx.beginPath();ctx.ellipse(0,0,19,19,0,0,Math.PI*2);ctx.fill();
      if(highlight){ctx.strokeStyle='#F1F5F9';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();}if(ready){ctx.strokeStyle='#FFD28A';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,23,0,Math.PI*2);ctx.stroke();}
      drawFruitIcon(ctx,f.type,0,0,1.32);ctx.restore();
      combatLabel(ctx,ready?`${w.name} / ${controlLabel('eat')} 食べる`:w.name,f.x,Math.max(74,f.y-32),ready?'#FFD28A':'#F1F5F9',ready?14:12,ready);
    };
    // All stages: keep fruit and its label in front of enemy sprites.
    const overlaps=f=>this.enemies.some(e=>e.hp>0&&Math.abs(f.x-e.x)<e.w/2+35&&f.y>e.y-35&&f.y<e.y+e.h+35);
    if(this.boss&&this.boss.body.hp>0){drawBossArrival(ctx,this.boss,this.time);this.boss.draw(ctx);drawBossPhaseAccent(ctx,this.boss);drawBossArmor(ctx,this.boss);}else if(this.boss&&this.defeatElapsed!==null)drawBossDefeat(ctx,this.boss,this.defeatElapsed);
    for(const e of this.enemies){if(e.type==='boss'||e.type==='illusion')continue;if(e.type==='support'){drawSupport(ctx,e);continue;}drawNormalEnemy(ctx,e,this.practice);if(e.type==='gunner'&&e.gunAim!==null){ctx.save();ctx.strokeStyle='#FF9C78';ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(e.x,e.y+22);ctx.lineTo(e.x+Math.cos(e.gunAim)*700,e.y+22+Math.sin(e.gunAim)*700);ctx.stroke();ctx.restore();}}
    this.drawDevices(ctx);this.drawShield(ctx,player);
    for(const b of this.blasts)drawShotBlast(ctx,b);
    for(const b of this.bullets)drawPlayerSeed(ctx,b);
    this.drawShotFX(ctx);
    this.drawSupplyFX(ctx,player);
    for(const f of this.foods)drawFood(f,overlaps(f));
    for(const s of this.enemyShots)drawHostileShot(ctx,s);
    ctx.save();ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#101722';ctx.lineJoin='round';for(const p of this.particles){ctx.globalAlpha=Math.min(1,p.life*3);ctx.font=p.text.startsWith('CRITICAL!')?'bold 24px system-ui':'bold 16px system-ui';ctx.fillStyle=p.color;ctx.strokeText(p.text,p.x,p.y);ctx.fillText(p.text,p.x,p.y);}ctx.restore();
  }
}

// Visual helpers only: no collision, movement or damage changes.
function combatLabel(ctx,text,x,y,color='#F1F5F9',size=12,selected=false){ctx.save();ctx.font=`${selected?'bold':'600'} ${size}px system-ui`;const w=ctx.measureText(text).width+12;x=Math.max(w/2+2,Math.min(CONFIG.width-w/2-2,x));ctx.fillStyle='#101722e8';ctx.beginPath();ctx.roundRect(x-w/2,y-12,w,size+6,4);ctx.fill();if(selected){ctx.strokeStyle='#FFD28A';ctx.lineWidth=1;ctx.stroke();}ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,x,y-2);ctx.restore();}
function drawFruitIcon(ctx,i,x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineWidth=1.5;ctx.strokeStyle='#172331';const oval=(x,y,rx,ry,rot=0,fill=FOODS[i].color)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,Math.PI*2);ctx.fill();ctx.stroke();};
 if(i===0){ctx.fillStyle='#83BC73';ctx.beginPath();ctx.moveTo(-13,-6);ctx.lineTo(13,-6);ctx.arc(0,-6,13,0,Math.PI);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ED8587';ctx.beginPath();ctx.moveTo(-10,-4);ctx.lineTo(10,-4);ctx.arc(0,-4,10,0,Math.PI);ctx.closePath();ctx.fill();ctx.fillStyle='#553746';for(const x of [-5,0,5]){ctx.beginPath();ctx.ellipse(x,-1,1.2,2.1,-.18,0,Math.PI*2);ctx.fill();}}
 else if(i===1){for(const [a,b] of [[-5,-5],[5,-5],[-5,2],[5,2],[0,8]])oval(a,b,5.5,5.5,0,'#BBA1E5');}
 else if(i===2){oval(-4,0,7.7,9,-.32,'#F4B29C');oval(4,0,7.7,9,.32,'#F4B29C');ctx.strokeStyle='#BA786A';ctx.beginPath();ctx.moveTo(0,-5);ctx.quadraticCurveTo(3,0,0,7);ctx.stroke();}
 else if(i===3){for(const a of [-6,6,0])oval(a,1,6,9,0,'#F2BE55');}
 else if(i===5){ctx.fillStyle='#E85C72';ctx.beginPath();ctx.moveTo(0,13);ctx.bezierCurveTo(-25,-8,-6,-14,0,-7);ctx.bezierCurveTo(6,-14,25,-8,0,13);ctx.fill();ctx.stroke();ctx.fillStyle='#FFE4A3';for(const [a,b] of [[-7,-3],[7,-3],[0,0],[-4,5],[4,5],[0,9]])ctx.fillRect(a,b,1.8,2.5);}else if(i===6){oval(-4,-1,9,12,.4,'#9D7755');oval(5,4,10,7,-.2,'#F0E5D0');oval(5,4,6,4,-.2,'#C5AB8B');}else{oval(0,1,10,9.5,0,'#FFAA55');ctx.fillStyle='#FFE1AD';for(const [a,b] of [[-4,-1],[3,-3],[2,5]]){ctx.beginPath();ctx.arc(a,b,.9,0,Math.PI*2);ctx.fill();}}
 if(i!==0&&i!==6){ctx.strokeStyle='#172331';oval(2,-10,5.5,2.5,-.5,'#9BDC9A');}ctx.restore();}
function drawNormalEnemy(ctx,e,practice){const d=ENEMY_TYPES[e.type],w=e.w,h=e.h;ctx.save();ctx.translate(e.x,e.y);ctx.lineJoin='round';ctx.strokeStyle='#101722';ctx.lineWidth=2.5;ctx.fillStyle=e.hit?'#FFE0BE':d.color;
 if(e.type==='flying'){ctx.beginPath();ctx.moveTo(-w/2-11,3);ctx.lineTo(-w/2+5,12);ctx.lineTo(0,2);ctx.lineTo(w/2-5,12);ctx.lineTo(w/2+11,3);ctx.lineTo(w/2+3,23);ctx.lineTo(0,h);ctx.lineTo(-w/2-3,23);ctx.closePath();ctx.fill();ctx.stroke();}
 else if(e.type==='thief'){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w/2,h*.46);ctx.lineTo(w*.25,h*.85);ctx.lineTo(0,h);ctx.lineTo(-w*.25,h*.85);ctx.lineTo(-w/2,h*.46);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#70435C';ctx.fillRect(-w*.29,h*.28,w*.58,h*.28);}
 else if(e.type==='heavy'){ctx.beginPath();ctx.roundRect(-w/2,0,w,h,7);ctx.fill();ctx.stroke();ctx.strokeStyle='#705C43';ctx.lineWidth=4;ctx.strokeRect(-w/2+5,5,w-10,h-10);ctx.fillStyle='#705C43';for(const a of [-1,1])ctx.fillRect(a*(w/2-9)-3,h*.48,6,12);}
 else if(e.type==='gunner'){ctx.beginPath();ctx.moveTo(-w/2,h);ctx.lineTo(-w/2,15);ctx.lineTo(-w/2+9,0);ctx.lineTo(w/2-9,0);ctx.lineTo(w/2,15);ctx.lineTo(w/2,h);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#583A2A';ctx.fillRect(-18,19,36,12);ctx.fillStyle='#FFE0A3';ctx.fillRect(-8,22,16,6);}
 else{ctx.beginPath();ctx.roundRect(-w/2,0,w,h,[9,9,3,3]);ctx.fill();ctx.stroke();ctx.fillStyle='#723A46';ctx.beginPath();ctx.moveTo(-9,h-8);ctx.lineTo(0,h-3);ctx.lineTo(9,h-8);ctx.lineTo(9,h-13);ctx.lineTo(0,h-8);ctx.lineTo(-9,h-13);ctx.closePath();ctx.fill();}
 ctx.fillStyle=e.type==='thief'?'#FFF1D9':'#29303B';ctx.fillRect(-10,10,6,6);ctx.fillRect(4,10,6,6);
 ctx.fillStyle='#101722';ctx.fillRect(-w/2-1,-10,w+2,6);ctx.fillStyle=d.color;ctx.fillRect(-w/2,-9,w*Math.max(0,Math.min(1,e.hp/e.maxHP)),4);
 if(e.carried!==null){drawFruitIcon(ctx,e.carried,w/2+8,h/2,.8);}ctx.restore();combatLabel(ctx,practice?'練習標的':(e.special?'★ ':'')+d.name,e.x,Math.max(74,e.y-22),e.special?'#FFD28A':'#E6EDF5',12);}
function drawPlayerSeed(ctx,b){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));const r=b.r;ctx.strokeStyle='#FFF1D9';ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.fillStyle=b.color;
 // Short velocity trail; no extra projectiles or collision extent.
 const tail=b.source===1?5.8:b.source===5?6.4:b.source===2?2.8:b.source===COMBO_SOURCE?4.8:3.5;
 ctx.globalAlpha=.32;ctx.beginPath();ctx.moveTo(-r*tail,0);ctx.lineTo(-r*.45,-r*.68);ctx.lineTo(-r*.45,r*.68);ctx.closePath();ctx.fill();
 ctx.globalAlpha=.65;ctx.strokeStyle=b.color;ctx.lineWidth=Math.max(1,r*.36);ctx.beginPath();ctx.moveTo(-r*tail*.70,0);ctx.lineTo(-r*.6,0);ctx.stroke();
 ctx.globalAlpha=1;ctx.strokeStyle='#FFF1D9';ctx.lineWidth=1.4;
 ctx.beginPath();if(b.source===COMBO_SOURCE){ctx.moveTo(r*1.5,0);ctx.lineTo(0,r);ctx.lineTo(-r*1.4,0);ctx.lineTo(0,-r);ctx.closePath();}else if(b.source===1){ctx.roundRect(-r*1.5,-r*.55,r*3,r*1.1,r*.5);}else if(b.source===2){ctx.ellipse(0,0,r*1.35,r,0,0,Math.PI*2);}else if(b.source===3){for(let k=0;k<6;k++){const a=k*Math.PI/3;const x=Math.cos(a)*r,y=Math.sin(a)*r;k?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();}else if(b.source===4){ctx.ellipse(0,0,r*1.1,r,0,0,Math.PI*2);}else{ctx.moveTo(r*1.45,0);ctx.quadraticCurveTo(-r*.6,-r*1.4,-r,0);ctx.quadraticCurveTo(-r*.6,r*1.4,r*1.45,0);ctx.closePath();}ctx.fill();ctx.stroke();
 if(b.guaranteed){ctx.strokeStyle='#FFD28A';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,r*1.85,r*1.45,0,0,Math.PI*2);ctx.stroke();}if(b.homing){ctx.strokeStyle='#FFE1AD';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,r+3,-.8,.8);ctx.stroke();}ctx.restore();
 if(b.persistent){ctx.save();ctx.strokeStyle='#FFD28A';ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,r+5,0,Math.PI*2);ctx.stroke();ctx.restore();combatLabel(ctx,String(b.hitsLeft),b.x,b.y-r-13,'#FFD28A',11);}}
function drawHostileShot(ctx,s){ctx.save();ctx.translate(s.x,s.y);const r=s.r;ctx.fillStyle='#8B303B';ctx.strokeStyle='#FFE0C5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#FF807A';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r+3,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#FFF0D9';ctx.beginPath();ctx.moveTo(0,-r*.6);ctx.lineTo(r*.6,0);ctx.lineTo(0,r*.6);ctx.lineTo(-r*.6,0);ctx.closePath();ctx.fill();ctx.restore();}

// Short local effects, no screen shake or full-screen flashes.
function drawShotEffect(ctx,f){
 const t=1-Math.max(0,f.life/f.duration),s=f.size;
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.lineCap='round';
 ctx.strokeStyle=f.color||'#FFF1D9';ctx.fillStyle=f.color||'#FFF1D9';
 if(f.kind==='muzzle'){
   ctx.globalAlpha=(1-t)*.75;ctx.beginPath();ctx.moveTo(-s*.25,0);ctx.lineTo(s*(1+t*.45),0);ctx.lineTo(s*.12,-s*.48);ctx.lineTo(s*.12,s*.48);ctx.closePath();ctx.fill();
   ctx.globalAlpha=(1-t)*.9;ctx.strokeStyle='#FFF1D9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.72,0);ctx.stroke();
 }else{
   const crit=f.kind==='crit',guard=f.kind==='guard',r=s*(.35+t*.95);
   ctx.globalAlpha=(1-t)*(crit?.9:.68);ctx.lineWidth=crit?2.8:1.7;
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
   if(!guard){
     const n=crit?8:f.kind==='bounce'?3:5;
     for(let k=0;k<n;k++){
       const a=2*Math.PI*k/n+(crit?Math.PI/8:.3),inner=r*.72,outer=r+s*(crit?.55:.35)*(1-t);
       ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();
     }
     if(crit){ctx.globalAlpha=(1-t)*.75;ctx.strokeStyle='#FFF1D9';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r*.58,0,Math.PI*2);ctx.stroke();}
   }
 }
 ctx.restore();
}
function drawShotBlast(ctx,b){
 const t=1-Math.max(0,Math.min(1,b.life/.25));
 ctx.save();ctx.globalAlpha=(1-t)*.18;ctx.fillStyle='#FFD18F';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=(1-t)*.55;ctx.strokeStyle='#FFD18F';ctx.lineWidth=2;ctx.stroke();
 ctx.globalAlpha=(1-t)*.75;ctx.strokeStyle='#FFF1D9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,b.r*(.22+.78*t),0,Math.PI*2);ctx.stroke();ctx.restore();
}

// Small, translucent effects behind player, fruit and hostile projectile layers.
function drawSupplyEffect(ctx,f,p,reduced=false){
  const u=Math.max(0,Math.min(1,1-f.life/f.duration)),a=1-u;
  const x=p.x,y=p.y+26;
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  if(f.kind==='eat'){
    const color=FOODS[f.type].color, ease=1-(1-u)**2;
    const tx=x+p.facing*19,ty=p.y+23;
    const fx=reduced?f.x:f.x+(tx-f.x)*ease,fy=reduced?f.y:f.y+(ty-f.y)*ease-Math.sin(Math.PI*u)*10;
    ctx.globalAlpha=a*.8;
    ctx.strokeStyle=color;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(f.x,f.y,16+u*9,0,Math.PI*2);ctx.stroke();
    if(!reduced){
      drawFruitIcon(ctx,f.type,fx,fy,Math.max(.18,1.12*(1-u)));
      // Seed sparkles only when inventory actually increased.
      if(f.ammo>0){ctx.fillStyle=color;for(let i=0;i<3;i++){
        const q=Math.max(0,ease-i*.12);
        const sx=f.x+(tx-f.x)*q,sy=f.y+(ty-f.y)*q-Math.sin(Math.PI*q)*10;
        ctx.beginPath();ctx.arc(sx,sy,2.5,0,Math.PI*2);ctx.fill();
      }}
    }
  }else if(f.kind==='heal'){
    ctx.translate(x,y);ctx.strokeStyle='#A8E59B';ctx.lineWidth=2;
    ctx.globalAlpha=a*.75;
    ctx.beginPath();ctx.ellipse(0,0,29+(reduced?0:u*13),32+(reduced?0:u*9),0,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<3;i++){
      const px=(i-1)*23,py=8-(reduced?0:u*24)-i%2*10;
      ctx.beginPath();ctx.moveTo(px-4,py);ctx.lineTo(px+4,py);ctx.moveTo(px,py-4);ctx.lineTo(px,py+4);ctx.stroke();
    }
  }else{
    const broken=f.kind==='break',expired=f.kind==='expire';
    // Break / expiry stay at the location of the event.
    ctx.translate(broken||expired?f.x:x,broken||expired?f.y:y);
    ctx.strokeStyle=f.kind==='absorb'?'#D5F8FF':f.kind==='grant'?'#91F4DF':'#71D6DA';
    ctx.globalAlpha=a*(expired?.38:.8);ctx.lineWidth=f.kind==='absorb'?3:2;
    const r=37+(reduced?0:u*(broken?17:10));
    if(broken){
      for(let i=0;i<6;i++){const angle=i*Math.PI/3;ctx.beginPath();ctx.arc(0,0,r,angle+.12,angle+.56);ctx.stroke();
        if(!reduced){ctx.beginPath();ctx.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);ctx.lineTo(Math.cos(angle)*(r+5),Math.sin(angle)*(r+5));ctx.stroke();}
      }
    }else{
      if(expired)ctx.setLineDash([4,7]);
      ctx.beginPath();ctx.ellipse(0,0,r,r+1,0,0,Math.PI*2);ctx.stroke();
      if(f.kind==='grant'&&!reduced){ctx.globalAlpha*=.5;ctx.beginPath();ctx.arc(0,0,Math.max(14,r-9),0,Math.PI*2);ctx.stroke();}
    }
  }
  ctx.restore();
}
