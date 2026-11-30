'use strict';
// Prototype boss: normal seed collision is shared with the regular enemies.
const BOSS = Object.freeze({name:'大樹の番人（仮）',hp:800,w:110,h:118,damage:30,gold:100,clearGold:50,phaseAt:.5,foodRespawn:6});
const BOSS_TUNING = Object.freeze({
  1:{warn:1.05,rest:1.0,rushSpeed:700,rushTime:1.45,shotSpeed:380,shotDamage:20},
  2:{warn:.75,rest:.55,rushSpeed:950,rushTime:1.35,shotSpeed:480,shotDamage:25},
  stompHalfWidth:135,stompHeight:135,stompDamage:35,secondVolleyDelay:.42
});
class BossBattle {
 constructor(){this.spec=BOSS;this.body={type:'boss',x:1080,y:CONFIG.ground-BOSS.h,w:BOSS.w,h:BOSS.h,hp:BOSS.hp,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.5;this.pattern=0;this.attack=null;this.targetX=0;this.targetY=0;this.dir=-1;this.shots=[];this.flash=0;this.stompHit=false;this.secondVolley=false;}
 next(player){const choices=this.phase===1?['rush','volley']:['rush','volley','stomp'];this.attack=choices[this.pattern++%choices.length];this.state='warn';this.timer=BOSS_TUNING[this.phase].warn;this.targetX=player.x;this.targetY=player.y+CONFIG.player.height/2;this.dir=this.targetX<this.body.x?-1:1;this.stompHit=false;this.secondVolley=false;}
 volley(angles){const e=this.body,y=e.y+32,base=Math.atan2(this.targetY-y,this.targetX-e.x),t=BOSS_TUNING[this.phase];for(const a of angles)this.shots.push({x:e.x,y,vx:Math.cos(base+a)*t.shotSpeed,vy:Math.sin(base+a)*t.shotSpeed,r:12,life:3,damage:t.shotDamage});}
 update(dt,player,combat,say){const e=this.body;e.hit=Math.max(0,e.hit-dt);this.flash=Math.max(0,this.flash-dt);if(e.hp<=0)return;
  if(this.phase===1&&e.hp<=BOSS.hp*BOSS.phaseAt){this.phase=2;this.pattern=0;this.state='rest';this.timer=1.4;this.attack=null;this.flash=1.4;this.shots=[];say('PHASE 2！ 番人が本気を出した');}
  this.timer-=dt;
  if(this.state==='rest'&&this.timer<=0)this.next(player);
  else if(this.state==='warn'&&this.timer<=0){this.state='attack';if(this.attack==='rush'){this.timer=BOSS_TUNING[this.phase].rushTime;this.targetX=this.dir<0?e.w/2:CONFIG.width-e.w/2;}else if(this.attack==='volley'){this.timer=this.phase===1?.32:.42+BOSS_TUNING.secondVolleyDelay;this.volley(this.phase===1?[-.20,0,.20]:[-.36,-.18,0,.18,.36]);}else{this.timer=.32;}}
  if(this.state==='attack'){
   if(this.attack==='rush'){const speed=BOSS_TUNING[this.phase].rushSpeed;e.x+=Math.sign(this.targetX-e.x)*Math.min(Math.abs(this.targetX-e.x),speed*dt);if(Math.abs(e.x-this.targetX)<1)this.timer=0;}
   else if(this.attack==='volley'&&this.phase===2&&!this.secondVolley&&this.timer<=.42){this.secondVolley=true;this.volley([-.27,-.09,.09,.27]);}
   else if(this.attack==='stomp'&&!this.stompHit){this.stompHit=true;if(Math.abs(player.x-this.targetX)<BOSS_TUNING.stompHalfWidth+CONFIG.player.width/2&&player.y+CONFIG.player.height>CONFIG.ground-BOSS_TUNING.stompHeight)combat.hurt(player,BOSS_TUNING.stompDamage,say);}
   if(this.timer<=0){this.state='rest';this.timer=BOSS_TUNING[this.phase].rest;this.attack=null;}
  }
  for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-player.x)<CONFIG.player.width/2+s.r&&s.y>player.y-s.r&&s.y<player.y+CONFIG.player.height+s.r){if(combat.hurt(player,s.damage,say))s.life=0;}}
  this.shots=this.shots.filter(s=>s.life>0);
 }
 drawStomp(ctx){
  // Visual only: match the existing hit area, duration and timing exactly.
  const w=BOSS_TUNING.stompHalfWidth*2,h=BOSS_TUNING.stompHeight;
  const left=this.targetX-w/2,bottom=CONFIG.ground,top=bottom-h;
  const elapsed=Math.max(0,.32-this.timer),rise=.84+.16*Math.min(1,elapsed/.055);
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  // A visible active-area outline is present even on the first impact frame.
  ctx.fillStyle='#9D452B38';ctx.fillRect(left,top,w,h);
  ctx.strokeStyle='#FFBC70';ctx.lineWidth=4;ctx.strokeRect(left+2,top+2,w-4,h-4);
  const gradient=ctx.createLinearGradient(0,bottom,0,top);
  gradient.addColorStop(0,'#7C3327');gradient.addColorStop(.55,'#E06A35');gradient.addColorStop(1,'#FFD28A');
  const peaks=[.78,.94,1,.88,.97,.8];
  for(let i=0;i<peaks.length;i++){
   const x=left+(i+.5)*w/peaks.length,base=w/peaks.length*.55,tip=x+(i%2?7:-7),y=bottom-h*peaks[i]*rise;
   ctx.beginPath();ctx.moveTo(x-base,bottom);ctx.lineTo(x-base*.66,bottom-h*.43*rise);ctx.lineTo(tip,y);ctx.lineTo(x+base*.65,bottom-h*.41*rise);ctx.lineTo(x+base,bottom);ctx.closePath();
   ctx.fillStyle=gradient;ctx.fill();ctx.strokeStyle='#FFE3AC';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
   ctx.beginPath();ctx.moveTo(x-2,bottom-5);ctx.lineTo(x+1,bottom-h*.43*rise);ctx.lineTo(tip,y+8);ctx.strokeStyle='#71372B';ctx.lineWidth=2;ctx.stroke();
  }
  // Bright ground seam and small moving fragments reinforce the upward motion.
  ctx.fillStyle='#FFD28A';ctx.fillRect(left,bottom-5,w,5);
  ctx.fillStyle='#FFDE9C';for(let i=0;i<12;i++){
   const x=left+12+i*(w-24)/11+Math.sin(i*2.4)*4;
   const y=bottom-8-Math.min(h-12,elapsed*(170+(i%4)*38)+(i%3)*9);
   ctx.globalAlpha=Math.max(.25,1-elapsed*1.9);ctx.save();ctx.translate(x,y);ctx.rotate(i*.9+elapsed*3);ctx.fillRect(-3,-3,6,6);ctx.restore();
  }
  ctx.restore();
 }
 draw(ctx){const e=this.body;ctx.save();if(this.state==='warn'){ctx.fillStyle='#F5A15B';ctx.strokeStyle='#FFD18F';ctx.lineWidth=2;ctx.setLineDash([10,7]);if(this.attack==='rush'){const x=this.dir<0?0:e.x,w=this.dir<0?e.x:CONFIG.width-e.x;ctx.globalAlpha=.19;ctx.fillRect(x,CONFIG.ground-e.h,w,e.h);ctx.globalAlpha=.8;ctx.strokeRect(x,CONFIG.ground-e.h,w,e.h);}else if(this.attack==='volley'){ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(e.x,e.y+32);ctx.lineTo(this.targetX,this.targetY);ctx.stroke();ctx.beginPath();ctx.arc(this.targetX,this.targetY,24,0,Math.PI*2);ctx.stroke();}else{ctx.globalAlpha=.22;ctx.fillRect(this.targetX-BOSS_TUNING.stompHalfWidth,CONFIG.ground-BOSS_TUNING.stompHeight,BOSS_TUNING.stompHalfWidth*2,BOSS_TUNING.stompHeight);ctx.globalAlpha=.9;ctx.strokeRect(this.targetX-BOSS_TUNING.stompHalfWidth,CONFIG.ground-BOSS_TUNING.stompHeight,BOSS_TUNING.stompHalfWidth*2,BOSS_TUNING.stompHeight);}ctx.setLineDash([]);ctx.globalAlpha=1;}
 if(this.state==='attack'&&this.attack==='stomp')this.drawStomp(ctx);
 if(e.hp>0){ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFE0BE':this.phase===1?'#A7B875':'#D98A66';ctx.fillRect(-e.w/2,0,e.w,e.h);ctx.fillStyle='#6F523C';ctx.fillRect(-e.w/2+12,33,e.w-24,e.h-33);ctx.fillStyle='#C2D68B';for(const x of [-36,0,36]){ctx.beginPath();ctx.arc(x,10,26,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#24232C';ctx.fillRect(-25,47,12,9);ctx.fillRect(13,47,12,9);ctx.fillStyle='#FFE0BE';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(this.state==='warn'?({rush:'突進予告！',volley:this.phase===2?'二連種弾予告！':'種弾予告！',stomp:'地面攻撃予告！'}[this.attack]):this.flash>0?'PHASE 2':BOSS.name,0,-25);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots){ctx.fillStyle='#FF9273';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFD18F';ctx.stroke();}ctx.restore();}
}

// Stage 2: a mobile airborne boss with aimed shots, a low sweep, and marked falling wind columns.
const WING_BOSS=Object.freeze({name:'疾風の翼獣（仮）',hp:1050,w:120,h:88,damage:32,gold:150,clearGold:80,foodRespawn:6,phaseAt:.5});
class WingBoss {
 constructor(){this.spec=WING_BOSS;this.body={type:'boss',x:1040,y:410,w:120,h:88,hp:1050,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.5;this.pattern=0;this.attack=null;this.shots=[];this.columns=[];this.targetX=0;this.targetY=0;this.flash=0;this.clock=0;this.struck=false;this.second=false;this.sweepY=410;}
 next(p){const seq=this.phase===1?['fan','sweep','rain']:['rain','sweep','fan'];this.attack=seq[this.pattern++%seq.length];this.state='warn';this.timer=this.phase===1?1.05:.85;this.targetX=p.x;this.targetY=p.y+26;this.sweepY=Math.max(300,Math.min(500,p.y));this.columns=[p.x];if(this.phase===2)this.columns=[p.x-195,p.x,p.x+195].filter(x=>x>=0&&x<=CONFIG.width);this.struck=false;this.second=false;}
 volley(angles,p){const e=this.body,base=Math.atan2(this.targetY-e.y-44,this.targetX-e.x);for(const a of angles)this.shots.push({x:e.x,y:e.y+44,vx:Math.cos(base+a)*(this.phase===1?410:510),vy:Math.sin(base+a)*(this.phase===1?410:510),life:3,r:11,damage:this.phase===1?24:29});}
 update(dt,p,c,say){const e=this.body;if(e.hp<=0)return;this.clock+=dt;e.hit=Math.max(0,e.hit-dt);this.flash=Math.max(0,this.flash-dt);if(this.phase===1&&e.hp<=this.spec.hp/2){this.phase=2;this.state='rest';this.timer=1.3;this.pattern=0;this.attack=null;this.shots=[];this.flash=1.3;say('PHASE 2！ 疾風が強まった');}this.timer-=dt;
 if(this.state==='rest'){e.y+=(410+Math.sin(this.clock*2)*38-e.y)*Math.min(1,dt*3);if(this.timer<=0)this.next(p);}
 else if(this.state==='warn'){if(this.attack==='sweep')e.y+=(this.sweepY-e.y)*Math.min(1,dt*8);if(this.timer<=0){this.state='attack';if(this.attack==='fan'){this.timer=this.phase===1?.38:.8;this.volley(this.phase===1?[-.26,0,.26]:[-.44,-.22,0,.22,.44],p);}else if(this.attack==='sweep'){e.y=this.sweepY;this.targetX=e.x<640?CONFIG.width-e.w/2:e.w/2;this.timer=1.9;}else this.timer=.42;}}
 if(this.state==='attack'){if(this.attack==='sweep'){const speed=this.phase===1?680:900;e.x+=Math.sign(this.targetX-e.x)*Math.min(Math.abs(this.targetX-e.x),speed*dt);if(Math.abs(e.x-this.targetX)<1)this.timer=0;}
 else if(this.attack==='fan'&&this.phase===2&&!this.second&&this.timer<=.38){this.second=true;this.volley([-.33,-.11,.11,.33],p);}
 else if(this.attack==='rain'&&!this.struck){this.struck=true;if(this.columns.some(x=>Math.abs(p.x-x)<65+CONFIG.player.width/2))c.hurt(p,this.phase===1?30:38,say);}
 if(this.timer<=0){this.state='rest';this.timer=this.phase===1?1.05:.65;this.attack=null;}}
 for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-p.x)<CONFIG.player.width/2+s.r&&s.y>p.y-s.r&&s.y<p.y+CONFIG.player.height+s.r){if(c.hurt(p,s.damage,say))s.life=0;}}this.shots=this.shots.filter(s=>s.life>0);
 }
 draw(ctx){const e=this.body;ctx.save();const warn=this.state==='warn',active=this.state==='attack';if(warn||active){ctx.lineWidth=3;ctx.strokeStyle='#FFD28A';if(warn)ctx.setLineDash([10,7]);if(this.attack==='rain'){for(const x of this.columns){ctx.fillStyle=warn?'#F5A15B30':'#B2F5ED55';ctx.fillRect(x-65,60,130,580);ctx.strokeRect(x-65,60,130,580);if(active){ctx.fillStyle='#D7FFF2';for(let j=0;j<3;j++){const xx=x-43+j*43;ctx.beginPath();ctx.moveTo(xx-10,60);ctx.lineTo(xx+10,60);ctx.lineTo(xx,640);ctx.fill();}}}}else if(warn&&this.attack==='sweep'){ctx.fillStyle='#F5A15B30';ctx.fillRect(0,this.sweepY,1280,e.h);ctx.strokeRect(0,this.sweepY,1280,e.h);}else if(warn&&this.attack==='fan'){ctx.beginPath();ctx.moveTo(e.x,e.y+44);ctx.lineTo(this.targetX,this.targetY);ctx.stroke();ctx.beginPath();ctx.arc(this.targetX,this.targetY,24,0,Math.PI*2);ctx.stroke();}ctx.setLineDash([]);}
 if(e.hp>0){ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFFFFF':this.phase===1?'#86D7D1':'#D9A1ED';ctx.beginPath();ctx.moveTo(-60,35);ctx.lineTo(-60,0);ctx.lineTo(-52,65);ctx.lineTo(-32,72);ctx.lineTo(0,88);ctx.lineTo(32,72);ctx.lineTo(52,65);ctx.lineTo(60,0);ctx.lineTo(60,35);ctx.lineTo(0,8);ctx.closePath();ctx.fill();ctx.strokeStyle='#E5FFF6';ctx.stroke();ctx.fillStyle='#18363F';ctx.fillRect(-26,34,15,10);ctx.fillRect(11,34,15,10);ctx.fillStyle='#E6FFF7';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(warn?({fan:'風弾予告！',sweep:'低空突進予告！',rain:'落風予告！'}[this.attack]):this.flash>0?'PHASE 2':this.spec.name,0,-18);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots){ctx.fillStyle='#B1F5E9';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFFFFF';ctx.stroke();}ctx.restore();}
}
