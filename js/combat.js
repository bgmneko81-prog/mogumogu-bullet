'use strict';
class Combat {
  constructor(){this.reset()}
  reset(index=0,loadout=DEFAULT_LOADOUT){this.stageIndex=index;this.layout=STAGES[index];this.gold=0;this.totalKills=0;this.totalTime=0;this.totalDamage=0;this.waveResults=[];this.foodIds=[...loadout];this.foodCount=this.foodIds.length;this.seedSpent=Array(FOODS.length).fill(0);this.normalSpent=Array(FOODS.length).fill(0);this.damageByWeapon=Array(FOODS.length+1).fill(0);this.bossDamageByWeapon=Array(FOODS.length+1).fill(0);this.grapeSaved=0;this.foodEaten=Array(FOODS.length).fill(0);this.bossResult=null;this.slots=this.layout.slots;this.startWave(0);}
  startWave(index){this.wave=index;this.defeatElapsed=null;this.boss=null;this.enemies=[];this.enemyShots=[];this.foods=[];this.bullets=[];this.particles=[];this.bursts=[];this.blasts=[];this.spawnTimer=0;this.enemyTimer=0;this.kills=0;this.time=0;this.damageTaken=0;this.killGold=0;this.specialGold=0;this.spawnCount=0;this.result=null;this.queue=[];if(index===this.layout.waves.length){this.boss=this.stageIndex===2?new RockBoss():this.stageIndex===1?new WingBoss():new BossBattle();this.enemies=[this.boss.body];this.totalEnemies=1;this.foods=[0,3,4].map(slot=>this.makeFood(slot));return;}const types=Object.keys(ENEMY_TYPES),counts=[...this.layout.waves[index].counts];this.totalEnemies=counts.reduce((a,b)=>a+b,0);while(counts.some(n=>n>0)){for(let i=0;i<types.length;i++)if(counts[i]>0){this.queue.push(types[i]);counts[i]--;}}this.foods=[0,3,4].map((slot,i)=>this.makeFood(slot,index===0?this.foodIds[i+1]:this.randomType()));for(let i=0;i<WAVE_RULES.initialEnemies;i++)this.spawnEnemy();}
  get remaining(){return this.enemies.length+this.queue.length;}
  spawnEnemy(){if(!this.queue.length)return;const type=this.queue.shift(),d=stageEnemyStats(type,this.stageIndex),id=this.spawnCount++,x=id%2===0?70:CONFIG.width-70;this.enemies.push({type,id,x,y:type==='flying'?180+(id%3)*65:CONFIG.ground-d.h,w:d.w,h:d.h,hp:d.hp,maxHP:d.hp,stats:d,hit:0,vy:0,grounded:type!=='flying',jumpWait:0.3,carried:null,retreat:0,gunTimer:1.1+(id%3)*.4,gunAim:null,special:type==='thief'&&!this.enemies.some(e=>e.special)&&!this.specialGold});}
  settleWave(){if(this.result)return this.result;if(this.boss){const clear=this.boss.spec.clearGold;this.gold+=clear;this.result={wave:"BOSS",kills:this.kills,seconds:this.time,damage:this.damageTaken,killGold:this.killGold,special:0,clear,noDamage:0,time:0,total:this.killGold+clear};this.bossResult=this.result;return this.result;}const r=WAVE_RULES,clear=r.clearGold,noDamage=this.damageTaken===0?r.noDamageGold:0,time=Math.max(0,Math.min(r.maxTimeGold,Math.floor((this.layout.waves[this.wave].bonusTime-this.time)/2)));this.gold+=clear+noDamage+time;this.result={wave:this.wave+1,kills:this.kills,seconds:this.time,damage:this.damageTaken,killGold:this.killGold,special:this.specialGold,clear,noDamage,time,total:this.killGold+this.specialGold+clear+noDamage+time};this.waveResults.push(this.result);return this.result;}
  moveEnemy(e,dt,player){const d=e.stats,r=WAVE_RULES;e.hit=Math.max(0,e.hit-dt);e.jumpWait=Math.max(0,e.jumpWait-dt);let tx=player.x,ty=player.y+CONFIG.player.height/2-e.h/2,food=null;
    if(e.type==='gunner'){this.moveGunner(e,dt,player);return;}
    if(e.type==='thief'){if(e.carried!==null&&e.retreat>0){e.retreat-=dt;tx=e.x<CONFIG.width/2?30:CONFIG.width-30;ty=CONFIG.ground-e.h;}else if(e.carried===null&&this.foods.length){food=this.foods.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-e.y-e.h/2)<=Math.hypot(b.x-e.x,b.y-e.y-e.h/2)?a:b);tx=food.x;ty=food.y-e.h/2;}}
    if(e.type!=='flying'&&e.type!=='heavy'&&ty<400&&e.y+e.h>500){const p=this.layout.platforms[e.x<CONFIG.width/2?0:2];tx=p.x+p.w/2;ty=p.y-e.h;}
    const dx=tx-e.x;if(e.type==='flying'){const dy=ty-e.y,dist=Math.hypot(dx,dy);if(dist>1){e.x+=dx/dist*Math.min(dist,d.speed*dt);e.y+=dy/dist*Math.min(dist,d.speed*dt);}e.y=Math.max(65,Math.min(CONFIG.ground-e.h,e.y));}else{e.x+=Math.sign(dx)*Math.min(Math.abs(dx),d.speed*dt);if(e.type!=='heavy'&&e.grounded&&e.jumpWait===0&&ty<e.y-45&&Math.abs(dx)<280){e.vy=-r.enemyJump;e.grounded=false;e.jumpWait=0.6;}if(e.grounded&&ty>e.y+e.h+45&&e.y+e.h<CONFIG.ground-1){e.y+=2;e.grounded=false;}const old=e.y+e.h;e.vy=Math.min(1000,e.vy+r.enemyGravity*dt);e.y+=e.vy*dt;e.grounded=false;if(e.vy>=0){let land=CONFIG.ground;if(e.type!=='heavy')for(const p of this.layout.platforms){if(old<=p.y+0.1&&e.y+e.h>=p.y&&e.x+e.w/2>p.x&&e.x-e.w/2<p.x+p.w&&p.y<land)land=p.y;}if(e.y+e.h>=land){e.y=land-e.h;e.vy=0;e.grounded=true;}}}
    e.x=Math.max(e.w/2,Math.min(CONFIG.width-e.w/2,e.x));if(food&&this.foods.includes(food)&&Math.hypot(food.x-e.x,food.y-(e.y+e.h/2))<=r.thiefGrabRange){e.carried=food.type;e.retreat=r.thiefRetreatTime;this.foods=this.foods.filter(f=>f!==food);this.float(e.x,e.y-15,'食材を奪った！','#F6B4D5');}}
  moveGunner(e,dt,p){const dx=p.x-e.x;if(e.gunAim===null&&Math.abs(dx)>330)e.x+=Math.sign(dx)*Math.min(Math.abs(dx)-330,e.stats.speed*dt);e.x=Math.max(e.w/2,Math.min(CONFIG.width-e.w/2,e.x));e.gunTimer-=dt;if(e.gunAim===null&&e.gunTimer<=.65)e.gunAim=Math.atan2(p.y+26-e.y-22,p.x-e.x);if(e.gunTimer<=0){const a=e.gunAim;this.enemyShots.push({x:e.x,y:e.y+22,vx:Math.cos(a)*340,vy:Math.sin(a)*340,r:9,life:3,damage:e.stats.shotDamage});e.gunAim=null;e.gunTimer=2.5;}}
  updateEnemyShots(dt,p,say){for(const s of this.enemyShots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-p.x)<CONFIG.player.width/2+s.r&&s.y>p.y-s.r&&s.y<p.y+CONFIG.player.height+s.r){if(this.hurt(p,s.damage,say))s.life=0;}}this.enemyShots=this.enemyShots.filter(s=>s.life>0);}
  randomType(){return this.foodIds[Math.floor(Math.random()*this.foodCount)]}
  makeFood(slot,type=this.randomType()){const p=this.slots[slot];return{x:p.x,y:p.y-15,slot,type,source:'time'};}
  nearest(player){let best=null,dist=CONFIG.combat.eatRange;for(const f of this.foods){const d=Math.hypot(f.x-player.x,f.y-(player.y+CONFIG.player.height/2));if(d<=dist){dist=d;best=f;}}return best;}
  select(player,state,say,allowPadDirect=true){let slot=Math.max(0,this.foodIds.indexOf(player.selected));if(state.pressed.prev!==state.pressed.next)slot=(slot+(state.pressed.next?1:this.foodCount-1))%this.foodCount;for(let i=0;i<this.foodCount;i++)if(state.pressed['slot'+(i+1)]||(allowPadDirect&&state.pressed['padSlot'+(i+1)]))slot=i;const index=this.foodIds[slot];if(index!==player.selected){player.selected=index;say(`${FOODS[index].name}：${player.ammo}発`);}}
  eat(player,say){const c=CONFIG.combat,f=this.nearest(player);if(!f){say('食材が近くにありません');return;}const w=FOODS[f.type],hp=Math.min(Math.round(w.heal*player.healRate),player.maxHP-player.hp),ammo=Math.min(w.ammo+player.ammoBonus,Math.floor((player.capacity-player.used)/w.weight));player.hp+=hp;player.inventory[f.type]+=ammo;this.foodEaten[f.type]++;this.foods=this.foods.filter(x=>x!==f);this.float(f.x,f.y,`HP +${hp} / 種 +${ammo}`,'#A8E59B');say(`${w.name}を食べた：HP +${hp} / 種 +${ammo}${ammo<w.ammo+player.ammoBonus?'（容量制限）':''}`);}
  aim(player,state){return state.actions.aimUp?-Math.PI/2:state.actions.aimDown?Math.PI/2:player.facing===1?0:Math.PI;}
  emit(player,w,base,mult=1,source=player.selected){for(const spread of w.spread){const a=base+spread;this.bullets.push({x:Math.max(w.radius,Math.min(CONFIG.width-w.radius,player.x+Math.cos(base)*25)),y:Math.max(60+w.radius,Math.min(CONFIG.ground-w.radius,player.y+23+Math.sin(base)*20)),source,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,life:w.life,damage:Math.round(w.damage*player.attack*mult*10)/10,r:w.radius,color:w.color,bounces:w.bounces??0,type:w.bounces?3:0,hitsLeft:w.maxHits??1,hitEnemies:new Set(),hitHistory:new Map(),repeatHitDelay:w.repeatHitDelay??.2,reflection:0,homing:w.homing??0,persistent:w.persistent??false,target:null,returnArc:null,blast:w.blast??0,blastDamage:(w.blastDamage??0)*player.attack*mult});}}
  shoot(player,state,say,mult=1,cost=1,profile=null){if(player.ammo<cost){if(state.pressed.shoot||cost>1)say('弾切れ！ 食材を食べるか弾を切り替えよう');return false;}if(player.shotCooldown>0)return false;const w=profile??FOODS[player.selected];player.inventory[player.selected]-=cost;this.seedSpent[player.selected]+=cost;this.normalSpent[player.selected]+=cost;player.shotCooldown=w.cooldown/player.fireRate;this.emit(player,w,this.aim(player,state),mult);return true;}
  combo(player,state,say){const w=RECIPES.find(r=>r.id===player.equipped&&player.recipes.has(r.id)&&r.pair.every(i=>player.foodIds.includes(i)));if(!w){say('合成弾：レシピ未装備');return false;}if(player.comboCooldown>0){say('合成弾：再使用待ち');return false;}if(w.pair.some((i,j)=>player.inventory[i]<w.cost[j])){say('合成弾：種が不足 / '+recipeCost(w));return false;}w.pair.forEach((i,j)=>{player.inventory[i]-=w.cost[j];this.seedSpent[i]+=w.cost[j];});player.comboCooldown=w.cooldown;const base=this.aim(player,state);this.emit(player,w,base,1,COMBO_SOURCE);for(let i=1;i<(w.burst??1);i++)this.bursts.push({w,base,time:i*.09});say(w.name+'！');return true;}
  charge(player,state,dt,say){
    if(!player.skills.has('charge'))return false;
    // Grape retains automatic fire. Other foods still fire on release.
    if(state.actions.shoot){
      if(state.pressed.shoot){player.chargeTime=0;player.chargeSlot=player.selected;player.grapeCredit=0;}
      if(player.chargeSlot!==null&&player.chargeSlot!==player.selected){player.chargeSlot=null;player.chargeTime=0;player.grapeCredit=0;say('弾切替：チャージ解除');}
      if(player.chargeSlot!==null){
        const hold=player.chargeSlot===1?GRAPE_CHARGE.hold:STANDARD_CHARGE_HOLD;
        const wasReady=player.chargeTime>=hold;
        player.chargeTime=Math.min(hold,player.chargeTime+dt);
        if(player.chargeSlot===1){
          const ready=player.chargeTime>=GRAPE_CHARGE.hold;
          if(ready&&!wasReady){player.shotCooldown=Math.min(player.shotCooldown,GRAPE_CHARGE.cooldown/player.fireRate);say('ブドウ：強化連射！');}
          const profile=ready?{...FOODS[1],cooldown:GRAPE_CHARGE.cooldown,maxHits:GRAPE_CHARGE.maxHits,color:GRAPE_CHARGE.color}:FOODS[1];
          const cost=player.grapeCredit>0?0:1;
          if(this.shoot(player,state,say,1,cost,profile)){
            if(cost===0){player.grapeCredit--;this.grapeSaved++;}
            else player.grapeCredit=GRAPE_CHARGE.shotsPerSeed-1;
          }
        }
      }
      return true;
    }
    if(player.chargeSlot!==null){
      const ready=player.chargeTime>=STANDARD_CHARGE_HOLD,slot=player.chargeSlot;player.chargeSlot=null;player.chargeTime=0;player.grapeCredit=0;
      if(slot!==player.selected){say('弾切替：チャージ解除');return true;}
      if(slot===1)return true; // release stops grape fire; never emit a bonus shot
      if(player.shotCooldown>0)return true;
      if(ready){if(slot===4){if(this.shoot(player,state,say,1,2,MIKAN_CHARGE))say('ミカン：執着追尾弾！');}else if(this.shoot(player,state,say,2.5,2))say('チャージショット！');}
      else this.shoot(player,{...state,pressed:{...state.pressed,shoot:true}},say);
    }
    return true;
  }
  recordDamage(e,amount,source){const boss=this.boss?.body===e?this.boss:null;if(boss?.state==='phase'){if(!this.particles.some(p=>p.text==='ARMOR'))this.float(e.x,e.y-12,'ARMOR','#FFD28A');return 0;}const floor=boss?.phase===1?boss.spec.hp*boss.spec.phaseAt:0;const actual=Math.min(Math.max(0,e.hp-floor),Math.max(0,amount));e.hp-=actual;if(boss)beginBossPhase(boss);if(Number.isInteger(source)&&source>=0&&source<=COMBO_SOURCE){this.damageByWeapon[source]+=actual;if(e.type==='boss')this.bossDamageByWeapon[source]+=actual;}return actual;}
  startDefeat(){if(!this.boss||this.defeatElapsed!==null)return false;this.defeatElapsed=0;this.bullets=[];this.bursts=[];this.blasts=[];this.enemyShots=[];this.particles=[];this.boss.shots=[];this.boss.attack=null;this.boss.state='defeated';if(this.boss.zones)this.boss.zones=[];if(this.boss.walls)this.boss.walls=[];return true;}
  updateDefeat(dt){if(this.defeatElapsed===null)return false;this.defeatElapsed=Math.min(BOSS_DEFEAT_DURATION,this.defeatElapsed+dt);return this.defeatElapsed>=BOSS_DEFEAT_DURATION;}
  explode(b,target){this.blasts.push({x:b.x,y:b.y,r:b.blast,life:.25});for(const e of this.enemies){if(e===target||e.hp<=0||Math.hypot(e.x-b.x,e.y+e.h/2-b.y)>b.blast)continue;const actual=this.recordDamage(e,b.blastDamage,b.source);if(actual>0){e.hit=.13;this.float(e.x,e.y-8,`-${Number(actual.toFixed(1))}`,b.color);}}}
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
    const actual=this.recordDamage(e,b.damage,b.source);if(actual>0){e.hit=.13;this.float(e.x,e.y-8,`-${Number(actual.toFixed(1))}`,b.color);}b.hitsLeft--;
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
    if(flipX||flipY){if(b.bounces<=0){b.life=0;return;}b.bounces--;b.reflection++;if(flipX)b.vx*=-1;if(flipY)b.vy*=-1;}
    // Ordinary/piercing shots hit each enemy once. Pumpkin persists and can
    // re-hit only after a reflection AND a minimum interval (no overlap DPS).
    for(const e of this.enemies){
      if(e.hp<=0)continue;
      if(b.type===3){const last=b.hitHistory.get(e);if(last&&(last.reflection===b.reflection||last.life-b.life<b.repeatHitDelay))continue;}
      else if(b.hitEnemies.has(e))continue;
      if(Math.abs(b.x-e.x)<=e.w/2+b.r&&b.y>=e.y-b.r&&b.y<=e.y+e.h+b.r){
        const actual=this.recordDamage(e,b.damage,b.source);if(actual>0)e.hit=.13;if(b.blast)this.explode(b,e);
        if(b.type===3)b.hitHistory.set(e,{reflection:b.reflection,life:b.life});
        else{b.hitEnemies.add(e);b.hitsLeft--;}
        if(actual>0)this.float(e.x,e.y-8,`-${Number(actual.toFixed(1))}`,b.color);
        if(b.type!==3&&b.hitsLeft<=0){b.life=0;break;}
      }
    }}
  update(dt,player,state,say){const c=CONFIG.combat,foodInterval=(this.boss?this.boss.spec.foodRespawn:c.foodRespawn)/player.foodRate;this.time+=dt;this.spawnTimer+=dt;if(this.spawnTimer>=foodInterval){this.spawnTimer-=foodInterval;const free=this.slots.map((_,i)=>i).filter(i=>!this.foods.some(f=>f.slot===i||Math.hypot(f.x-this.slots[i].x,f.y-(this.slots[i].y-15))<35));if(free.length&&this.foods.filter(f=>f.source==='time').length<c.foodLimit)this.foods.push(this.makeFood(free[Math.floor(Math.random()*free.length)]));}
    this.select(player,state,say);if(state.pressed.eat)this.eat(player,say);if(state.pressed.combo)this.combo(player,state,say);const charging=this.charge(player,state,dt,say);if(state.actions.shoot&&!charging)this.shoot(player,state,say);for(const q of this.bursts){q.time-=dt;if(q.time<=0)this.emit(player,q.w,q.base,1,COMBO_SOURCE);}this.bursts=this.bursts.filter(q=>q.time>0);for(const b of this.blasts)b.life-=dt;this.blasts=this.blasts.filter(b=>b.life>0);
    this.totalTime+=dt;this.enemyTimer+=dt;if(this.enemyTimer>=this.layout.spawnInterval&&this.enemies.length<this.layout.maxAlive&&this.queue.length){this.enemyTimer=0;this.spawnEnemy();}
    for(const e of this.enemies)if(e.type!=='boss')this.moveEnemy(e,dt,player);
    for(const b of this.bullets)this.moveBullet(b,dt);this.bullets=this.bullets.filter(b=>b.life>0);
    for(const e of this.enemies)if(e.hp<=0){const d=e.type==='boss'?this.boss.spec:ENEMY_TYPES[e.type];this.kills++;this.totalKills++;this.gold+=d.gold;this.killGold+=d.gold;this.float(e.x,e.y-30,`+${d.gold} G`,'#EFB94F');if(e.special&&!this.specialGold){this.specialGold=WAVE_RULES.specialGold;this.gold+=this.specialGold;this.float(e.x,e.y-52,`SPECIAL +${this.specialGold} G`,'#F6B4D5');}if(e.carried!==null){this.foods.push({x:e.x,y:CONFIG.ground-15,type:e.carried,source:'drop',slot:null});this.float(e.x,e.y-72,'食材を取り戻した！','#A8E59B');}else if(e.type!=='boss')this.drop(e);}this.enemies=this.enemies.filter(e=>e.hp>0);
    if(this.boss&&this.boss.body.hp>0)this.boss.update(dt,player,this,say);this.updateEnemyShots(dt,player,say);for(const e of this.enemies){if(!(e.type==='boss'&&this.boss.state==='phase')&&Math.abs(player.x-e.x)<(CONFIG.player.width+e.w)/2&&player.y<e.y+e.h&&player.y+CONFIG.player.height>e.y)this.hurt(player,e.type==='boss'?this.boss.spec.damage:e.stats.damage,say);}
    for(const p of this.particles){p.life-=dt;p.y-=30*dt;}this.particles=this.particles.filter(p=>p.life>0);}
  hurt(player,amount,say){if(player.hp<=0||player.invincible>0||(player.dashTime>0&&player.skills.has('invDash')))return false;const damage=Math.min(player.hp,amount);player.hp-=damage;this.damageTaken+=damage;this.totalDamage+=damage;player.invincible=CONFIG.combat.invincible;this.float(player.x,player.y-10,`HP -${damage}`,'#F38D8D');say(`被弾：HP -${damage}`);return true;}
  draw(ctx,player){const nearest=this.nearest(player);for(const f of this.foods){const w=FOODS[f.type];ctx.save();ctx.translate(f.x,f.y);if(f===nearest){ctx.strokeStyle='#EFB94F';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,23,0,Math.PI*2);ctx.stroke();}ctx.fillStyle=w.color;ctx.beginPath();if(f.type===0){ctx.moveTo(-15,-8);ctx.lineTo(15,-8);ctx.arc(0,-8,15,0,Math.PI);ctx.closePath();ctx.fill();ctx.strokeStyle='#6DAB66';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-8,15,0,Math.PI);ctx.stroke();}else if(f.type===1){for(const [x,y] of [[-7,-7],[7,-7],[-7,4],[7,4],[0,11]]){ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();}}else if(f.type===2){ctx.ellipse(-5,0,10,13,-0.35,0,Math.PI*2);ctx.ellipse(5,0,10,13,0.35,0,Math.PI*2);ctx.fill();}else if(f.type===4){ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFE1AD';ctx.lineWidth=2;ctx.stroke();}else{for(const x of [-8,0,8]){ctx.beginPath();ctx.ellipse(x,1,8,13,0,0,Math.PI*2);ctx.fill();}}if(f.type!==0){ctx.fillStyle='#7DA56B';ctx.fillRect(-2,-17,5,6);}ctx.restore();ctx.font='14px system-ui';ctx.fillStyle=w.color;ctx.textAlign='center';ctx.fillText(f===nearest?`${w.name}  K / A・B`:w.name,f.x,f.y-27);ctx.textAlign='left';}
    if(this.boss&&this.boss.body.hp>0){this.boss.draw(ctx);drawBossArmor(ctx,this.boss);}else if(this.boss&&this.defeatElapsed!==null)drawBossDefeat(ctx,this.boss,this.defeatElapsed);for(const e of this.enemies){if(e.type==='boss')continue;const d=ENEMY_TYPES[e.type];ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFE0BE':d.color;if(e.type==='flying'){ctx.beginPath();ctx.ellipse(0,e.h/2,e.w/2,e.h/2,0,0,Math.PI*2);ctx.fill();ctx.fillRect(-e.w/2-12,5,16,8);ctx.fillRect(e.w/2-4,5,16,8);}else if(e.type==='thief'){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(e.w/2,e.h/2);ctx.lineTo(0,e.h);ctx.lineTo(-e.w/2,e.h/2);ctx.closePath();ctx.fill();}else{ctx.fillRect(-e.w/2,0,e.w,e.h);if(e.type==='gunner'){ctx.fillStyle='#583A2A';ctx.fillRect(-18,19,36,12);ctx.fillStyle='#FFE0A3';ctx.fillRect(-8,22,16,6);}if(e.type==='heavy'){ctx.strokeStyle='#705C43';ctx.lineWidth=5;ctx.strokeRect(-e.w/2+3,3,e.w-6,e.h-6);}}ctx.fillStyle='#382D3C';ctx.fillRect(-11,10,6,6);ctx.fillRect(5,10,6,6);ctx.fillStyle='#442F42';ctx.fillRect(-e.w/2,-10,e.w,5);ctx.fillStyle=d.color;ctx.fillRect(-e.w/2,-10,e.w*Math.max(0,Math.min(1,e.hp/e.maxHP)),5);ctx.textAlign='center';ctx.font='12px system-ui';ctx.fillText((e.special?'★ ':'')+d.name,0,-16);if(e.carried!==null){ctx.fillStyle=FOODS[e.carried].color;ctx.beginPath();ctx.arc(e.w/2+6,e.h/2,10,0,Math.PI*2);ctx.fill();}ctx.restore();if(e.type==='gunner'&&e.gunAim!==null){ctx.save();ctx.strokeStyle='#FFBE73';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(e.x,e.y+22);ctx.lineTo(e.x+Math.cos(e.gunAim)*700,e.y+22+Math.sin(e.gunAim)*700);ctx.stroke();ctx.restore();}}
    for(const s of this.enemyShots){ctx.fillStyle='#FF795E';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFE5B1';ctx.lineWidth=2;ctx.stroke();}
    for(const b of this.blasts){ctx.save();ctx.globalAlpha=b.life/.25*.5;ctx.fillStyle='#FFD18F';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.restore();}for(const b of this.bullets){ctx.fillStyle=b.color;ctx.beginPath();ctx.ellipse(b.x,b.y,b.r*1.4,b.r,Math.atan2(b.vy,b.vx),0,Math.PI*2);ctx.fill();if(b.persistent){ctx.save();ctx.strokeStyle=b.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,b.r+5,0,Math.PI*2);ctx.stroke();ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillText(b.hitsLeft,b.x,b.y-16);ctx.restore();}}ctx.textAlign='center';ctx.font='bold 16px system-ui';for(const p of this.particles){ctx.globalAlpha=Math.min(1,p.life*3);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,p.y);}ctx.globalAlpha=1;ctx.textAlign='left';}
}
