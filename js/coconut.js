'use strict';
// Independent LAB module. All state is run-local; never touches progression or storage.
const shieldCap=p=>Math.round(p.maxHP*(shieldCapRatio(p)));
Combat.prototype.addShield=function(p,amount,barrier=null){
 amount=Math.max(0,Math.round(amount*shieldGainFactor(p)*100)/100);if(!amount)return;
 const before=p.shield,cap=shieldCap(p);
 p.shield=Math.min(cap,barrier?Math.max(before,amount):before+amount);
 if(p.shield<=0)return;
 p.shieldTime=shieldSeconds(p);
 if(barrier)p.retaliation={time:10,profile:barrier,attack:effectiveAttack(p,this)};
 const gain=Math.max(0,p.shield-before);this.buildStats.shieldGranted+=gain;
 if(gain){this.addSupplyFX("grant",p);GameAudio.se(17);this.float(p.x,p.y-35,'SHIELD +'+Number(gain.toFixed(2)),'#71D6DA');}
};
Combat.prototype.tickShield=function(p,dt){
 if(p.skills.has("regenShield")&&this.totalTime-p.lastHurt>=BUILD_TUNING.regenWait){p.regenClock+=dt;if(p.regenClock>=1){p.regenClock-=1;this.addShield(p,BUILD_TUNING.regenAmount);}}else p.regenClock=0;
 if(p.retaliation){p.retaliation.time-=dt;if(p.retaliation.time<=0)p.retaliation=null;}
 if(p.shieldTime>0){p.shieldTime=Math.max(0,p.shieldTime-dt);if(!p.shieldTime){if(p.shield>0)this.addSupplyFX("expire",p);p.shield=0;p.retaliation=null;}}
};
Combat.prototype.breakShield=function(p){
 const ret=p.retaliation;p.shield=0;p.shieldTime=0;p.retaliation=null;
 if(p.skills.has("lastStand"))p.resistUntil=this.totalTime+BUILD_TUNING.standTime;
 if(!ret)return;this.buildStats.retaliations++;
 this.deviceBlast({x:p.x,y:p.y+26,w:ret.profile,attack:ret.attack,source:COMBO_SOURCE},ret.profile.damage,ret.profile.blast,true);
 this.float(p.x,p.y-65,'会心反撃！','#FFD28A');
};
function rectDistance(e,x,y){return Math.hypot(Math.max(0,Math.abs(e.x-x)-e.w/2),Math.max(0,e.y-y,y-(e.y+e.h)));}
function nearestDeviceEnemy(enemies,x,y,max=Infinity){let closest=null,best=max;for(const e of enemies){if(e.hp<=0)continue;const d=rectDistance(e,x,y);if(d<=best){best=d;closest=e;}}return closest;}
Combat.prototype.deployCoconut=function(p,w,base,source){
 if(w.deploy==='barrier'){this.addShield(p,30,w);return;}
 const normal=source===6;
 if(normal){w={...w,damage:w.charged?w.damage:BUILD_TUNING.cocoDamage,blast:w.charged?140:BUILD_TUNING.mineRadius,life:BUILD_TUNING.mineLife};const same=this.devices.filter(d=>d.source===6);if(same.length>=BUILD_TUNING.mineCap)this.devices.splice(this.devices.indexOf(same[0]),1);}
 else this.devices=this.devices.filter(d=>d.w.id!==w.id);
 const x=Math.max(15,Math.min(CONFIG.width-15,p.x+Math.cos(base)*25));
 const y=Math.max(70,Math.min(CONFIG.ground-10,p.y+23+Math.sin(base)*20));
 this.muzzleFX(x,y,base,w.color,source,!!w.charged||source===COMBO_SOURCE);
 this.devices.push({x,y,vx:Math.cos(base)*430,vy:Math.sin(base)*320-(Math.abs(Math.cos(base))>.5?220:0),w,source,attack:effectiveAttack(p,this),life:w.life,mode:'flight',timer:0,shots:0});
 this.buildStats.deploys++;
};
Combat.prototype.deviceProfile=function(d,guaranteed=false){return {source:d.source,pair:d.w.pair??null,critRate:d.w.pair?d.w.pair.reduce((sum,i)=>sum+(i===5?BUILD_TUNING.berryRate:BUILD_TUNING.baseRate),0)/2:BUILD_TUNING.baseRate,critMultiplier:BUILD_TUNING.multiplier,guaranteed,reflection:0,critBounce:0,critAge:0,initialLife:1,life:1,color:d.w.color};};
Combat.prototype.deviceBlast=function(d,damage,radius,guaranteed=false){
 GameAudio.se(20);
 this.blasts.push({x:d.x,y:d.y,r:radius,life:.25});const profile=this.deviceProfile(d,guaranteed);
 for(const e of this.enemies){if(e.hp<=0||rectDistance(e,d.x,d.y)>radius)continue;const {actual}=this.impact(e,damage*d.attack,profile);if(actual>0)e.hit=.13;}
};
Combat.prototype.deviceShot=function(d,angle,props){
 const w={...props,pair:d.w.pair,color:d.w.color,spread:[0]};const n=this.bullets.length;
 // Emit with the original attack multiplier; place exactly at the device, not the player.
 this.emit({x:d.x,y:d.y-23,attack:d.attack},w,angle,1,COMBO_SOURCE);
 for(const b of this.bullets.slice(n)){b.x=d.x;b.y=Math.max(65,Math.min(CONFIG.ground-b.r-1,d.y-10));}
 this.muzzleFX(d.x,Math.max(65,Math.min(CONFIG.ground-w.radius-1,d.y-10)),angle,w.color,COMBO_SOURCE);
 this.buildStats.deviceShots++;
};
Combat.prototype.detonateDevice=function(d){
 this.buildStats.detonations++;this.deviceBlast(d,d.w.damage,d.w.blast);
 if(d.w.deploy==='scatter')for(const a of [-Math.PI*.9,-Math.PI*.7,-Math.PI*.5,-Math.PI*.3,-Math.PI*.1])this.deviceShot(d,a,{damage:12,speed:720,life:.9,radius:5});
 d.life=0;
};
Combat.prototype.updateDevices=function(dt,p){
 for(const d of this.devices){
  if(d.mode==='flight'){
   const oy=d.y;d.vy+=900*dt;d.x=Math.max(15,Math.min(CONFIG.width-15,d.x+d.vx*dt));d.y+=d.vy*dt;
   if(d.y<70){d.y=70;d.vy=Math.max(0,d.vy);}
   let land=CONFIG.ground-10,landPlatform=null;for(const platform of this.layout.platforms)if(d.x>=platform.x&&d.x<=platform.x+platform.w&&oy<=(platform.prevY??platform.y)-10&&d.y>=platform.y-10&&platform.y-10<land){land=platform.y-10;landPlatform=platform;}
   if(d.vy>=0&&d.y>=land){d.y=land;d.platform=landPlatform;d.mode='armed';d.timer=0;this.float(d.x,d.y-20,'設置完了',d.w.color);}continue;
  }
  d.life-=dt;if(d.life<=0)continue;
  if(d.w.deploy==='seek'){
   const target=nearestDeviceEnemy(this.enemies,d.x,d.y,d.mode==='armed'?650:Infinity);
   if(target){d.mode='seek';const dx=target.x-d.x,dy=target.y+target.h/2-d.y,len=Math.hypot(dx,dy)||1;d.x+=dx/len*Math.min(len,370*dt);d.y+=dy/len*Math.min(len,370*dt);if(rectDistance(target,d.x,d.y)<=12)this.detonateDevice(d);}continue;
  }
  if(d.w.deploy==='turret'){
   d.timer-=dt;const target=nearestDeviceEnemy(this.enemies,d.x,d.y,750);
   if(target&&d.timer<=0&&d.shots<20){const angle=Math.atan2(target.y+target.h/2-(d.y-10),target.x-d.x);this.deviceShot(d,angle,{damage:6,speed:790,life:1.05,radius:4,maxHits:3});d.timer=.3;d.shots++;}continue;
  }
  if(d.w.deploy==='bounce'){
   d.timer-=dt;if(d.timer<=0&&d.shots<5){for(const angle of [-.75,-Math.PI+.75])this.deviceShot(d,angle,{damage:15,speed:630,life:2.4,radius:7,bounces:3});d.timer=1;d.shots++;}continue;
  }
  if(nearestDeviceEnemy(this.enemies,d.x,d.y,Math.min(58,d.w.blast)))this.detonateDevice(d);
 }
 this.devices=this.devices.filter(d=>d.life>0);
};
Combat.prototype.drawDevices=function(ctx){
 for(const d of this.devices){ctx.save();ctx.translate(d.x,d.y);const active=d.mode!=='flight',isMine=['mine','scatter','heavy','seek'].includes(d.w.deploy);if(active&&isMine){ctx.strokeStyle=d.w.color;ctx.fillStyle=d.w.color+'16';ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.beginPath();ctx.arc(0,0,Math.min(58,d.w.blast),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);}ctx.fillStyle='#76583E';ctx.strokeStyle=d.w.color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,d.w.radius+3,d.w.radius*.65,0,0,Math.PI*2);ctx.fill();ctx.stroke();if(['turret','bounce'].includes(d.w.deploy)){ctx.fillStyle=d.w.color;ctx.fillRect(-7,-17,14,12);ctx.fillRect(-13,-20,26,5);}else{ctx.fillStyle=active?'#FFD28A':'#F1F5F9';ctx.beginPath();ctx.arc(0,-3,3,0,Math.PI*2);ctx.fill();}ctx.restore();if(active)combatLabel(ctx,(d.source===6?(d.w.charged?'要塞弾':'地雷'):d.w.name)+' '+Math.ceil(d.life)+'s',d.x,Math.max(84,d.y-25),d.w.color,11);}
};
Combat.prototype.drawShield=function(ctx,p){if(p.shield<=0)return;ctx.save();ctx.strokeStyle=p.retaliation?'#FFD28A':'#71D6DA';ctx.fillStyle='#71D6DA20';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y+26,36,37,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();};
