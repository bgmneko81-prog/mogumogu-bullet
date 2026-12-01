'use strict';
// Shared phase transition: armor starts at the HP threshold, before another bullet can hit.
function beginBossPhase(boss){
 if(boss.phase!==1||boss.body.hp>boss.spec.hp*boss.spec.phaseAt||boss.body.hp<=0)return false;
 boss.phase=2;boss.pattern=0;boss.state='phase';boss.timer=boss instanceof BossBattle?1.4:1.3;boss.flash=boss.timer;boss.attack=null;boss.shots=[];if(boss.zones)boss.zones=[];if(boss.walls)boss.walls=[];boss.phaseNotice=true;return true;
}
function bossPhaseTick(boss,dt,say){
 beginBossPhase(boss);if(boss.state!=='phase')return false;
 if(boss.phaseNotice){say('PHASE 2！ '+boss.spec.name.replace('（仮）','')+'が本気を出した！',boss.timer*1000);boss.phaseNotice=false;}
 boss.timer=Math.max(0,boss.timer-dt);boss.flash=boss.timer;
 if(boss.timer<=0){boss.state='rest';boss.timer=0;}
 return true;
}
function drawBossArmor(ctx,boss){if(boss.state!=='phase')return;const e=boss.body,t=boss.timer;ctx.save();ctx.translate(e.x,e.y+e.h/2);const rx=e.w/2+18,ry=e.h/2+18;ctx.fillStyle='#FFD28A24';ctx.strokeStyle='#FFD28A';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([11,8]);ctx.lineDashOffset=-t*80;ctx.strokeStyle='#FFF2C6';ctx.beginPath();ctx.ellipse(0,0,rx+9,ry+9,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#171E29';ctx.fillRect(-82,-ry-26,164,23);ctx.fillStyle='#FFD28A';ctx.textAlign='center';ctx.font='bold 15px system-ui';ctx.fillText('SUPER ARMOR / 無敵',0,-ry-9);ctx.restore();}
const BOSS_DEFEAT_DURATION=2.6;
function drawBossDefeat(ctx,boss,t){const e=boss.body,x=e.x,y=e.y+e.h/2;ctx.save();if(t<.65){ctx.globalAlpha=1-t/.65;ctx.translate(x,y);const scale=1+.10*t/.65;ctx.scale(scale,scale);ctx.translate(-x,-y);boss.defeatDrawing=true;try{boss.draw(ctx);}finally{boss.defeatDrawing=false;}ctx.restore();ctx.save();}
 const age=Math.max(0,t-.12);if(t<1.5){const fade=Math.max(0,1-age/1.38);ctx.globalAlpha=fade;ctx.strokeStyle='#FFF0B8';ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,30+age*220,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#FFD28A';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,14+age*140,0,Math.PI*2);ctx.stroke();for(let i=0;i<32;i++){const a=i*Math.PI*2/32,dist=20+age*(100+(i%5)*43),size=5+(i%4)*3;ctx.fillStyle=i%3===0?'#FFF0B8':i%3===1?'#FFD28A':'#E98755';ctx.save();ctx.translate(x+Math.cos(a)*dist,y+Math.sin(a)*dist+age*age*45);ctx.rotate(a+age*3);ctx.fillRect(-size/2,-size/2,size,size);ctx.restore();}}
 ctx.restore();}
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
  if(bossPhaseTick(this,dt,say))return;
  this.timer-=dt;
  if(this.state==='rest'&&this.timer<=0)this.next(player);
  else if(this.state==='warn'&&this.timer<=0){this.state='attack';if(this.attack==='rush'){this.timer=BOSS_TUNING[this.phase].rushTime;this.targetX=this.dir<0?e.w/2:CONFIG.width-e.w/2;}else if(this.attack==='volley'){this.timer=this.phase===1?.32:.42+BOSS_TUNING.secondVolleyDelay;this.volley(this.phase===1?[-.20,0,.20]:[-.36,-.18,0,.18,.36]);}else{this.timer=.32;}}
  if(this.state==='attack'){
   if(this.attack==='rush'){const speed=BOSS_TUNING[this.phase].rushSpeed;e.x+=Math.sign(this.targetX-e.x)*Math.min(Math.abs(this.targetX-e.x),speed*dt);if(Math.abs(e.x-this.targetX)<1)this.timer=0;}
   else if(this.attack==='volley'&&this.phase===2&&!this.secondVolley&&this.timer<=.42){this.secondVolley=true;this.volley([-.27,-.09,.09,.27]);}
   else if(this.attack==='stomp'&&!this.stompHit){this.stompHit=true;if(Math.abs(player.x-this.targetX)<BOSS_TUNING.stompHalfWidth+CONFIG.player.width/2&&player.y+CONFIG.player.height>CONFIG.ground-BOSS_TUNING.stompHeight)combat.hurt(player,BOSS_TUNING.stompDamage,say,this.body);}
   if(this.timer<=0){this.state='rest';this.timer=BOSS_TUNING[this.phase].rest;this.attack=null;}
  }
  for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-player.x)<CONFIG.player.width/2+s.r&&s.y>player.y-s.r&&s.y<player.y+CONFIG.player.height+s.r){if(combat.hurt(player,s.damage,say,this.body))s.life=0;}}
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
 if(e.hp>0||this.defeatDrawing){ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFE0BE':this.phase===1?'#A7B875':'#D98A66';ctx.fillRect(-e.w/2,0,e.w,e.h);ctx.fillStyle='#6F523C';ctx.fillRect(-e.w/2+12,33,e.w-24,e.h-33);ctx.fillStyle='#C2D68B';for(const x of [-36,0,36]){ctx.beginPath();ctx.arc(x,10,26,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#24232C';ctx.fillRect(-25,47,12,9);ctx.fillRect(13,47,12,9);ctx.fillStyle='#FFE0BE';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(this.state==='warn'?({rush:'突進予告！',volley:this.phase===2?'二連種弾予告！':'種弾予告！',stomp:'地面攻撃予告！'}[this.attack]):this.flash>0?'PHASE 2':BOSS.name,0,-25);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots)drawHostileShot(ctx,s);ctx.restore();}
}

// Stage 2: a mobile airborne boss with aimed shots, a low sweep, and marked falling wind columns.
const WING_BOSS=Object.freeze({name:'疾風の翼獣（仮）',hp:1050,w:120,h:88,damage:32,gold:150,clearGold:80,foodRespawn:6,phaseAt:.5});
class WingBoss {
 constructor(){this.spec=WING_BOSS;this.body={type:'boss',x:1040,y:410,w:120,h:88,hp:1050,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.5;this.pattern=0;this.attack=null;this.shots=[];this.columns=[];this.targetX=0;this.targetY=0;this.flash=0;this.clock=0;this.struck=false;this.second=false;this.sweepY=410;}
 next(p){const seq=this.phase===1?['fan','sweep','rain']:['rain','sweep','fan'];this.attack=seq[this.pattern++%seq.length];this.state='warn';this.timer=this.phase===1?1.05:.85;this.targetX=p.x;this.targetY=p.y+26;this.sweepY=Math.max(300,Math.min(500,p.y));this.columns=[p.x];if(this.phase===2)this.columns=[p.x-195,p.x,p.x+195].filter(x=>x>=0&&x<=CONFIG.width);this.struck=false;this.second=false;}
 volley(angles,p){const e=this.body,base=Math.atan2(this.targetY-e.y-44,this.targetX-e.x);for(const a of angles)this.shots.push({x:e.x,y:e.y+44,vx:Math.cos(base+a)*(this.phase===1?410:510),vy:Math.sin(base+a)*(this.phase===1?410:510),life:3,r:11,damage:this.phase===1?24:29});}
 update(dt,p,c,say){const e=this.body;if(e.hp<=0)return;this.clock+=dt;e.hit=Math.max(0,e.hit-dt);this.flash=Math.max(0,this.flash-dt);if(bossPhaseTick(this,dt,say))return;this.timer-=dt;
 if(this.state==='rest'){e.y+=(410+Math.sin(this.clock*2)*38-e.y)*Math.min(1,dt*3);if(this.timer<=0)this.next(p);}
 else if(this.state==='warn'){if(this.attack==='sweep')e.y+=(this.sweepY-e.y)*Math.min(1,dt*8);if(this.timer<=0){this.state='attack';if(this.attack==='fan'){this.timer=this.phase===1?.38:.8;this.volley(this.phase===1?[-.26,0,.26]:[-.44,-.22,0,.22,.44],p);}else if(this.attack==='sweep'){e.y=this.sweepY;this.targetX=e.x<640?CONFIG.width-e.w/2:e.w/2;this.timer=1.9;}else this.timer=.42;}}
 if(this.state==='attack'){if(this.attack==='sweep'){const speed=this.phase===1?680:900;e.x+=Math.sign(this.targetX-e.x)*Math.min(Math.abs(this.targetX-e.x),speed*dt);if(Math.abs(e.x-this.targetX)<1)this.timer=0;}
 else if(this.attack==='fan'&&this.phase===2&&!this.second&&this.timer<=.38){this.second=true;this.volley([-.33,-.11,.11,.33],p);}
 else if(this.attack==='rain'&&!this.struck){this.struck=true;if(this.columns.some(x=>Math.abs(p.x-x)<65+CONFIG.player.width/2))c.hurt(p,this.phase===1?30:38,say,this.body);}
 if(this.timer<=0){this.state='rest';this.timer=this.phase===1?1.05:.65;this.attack=null;}}
 for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-p.x)<CONFIG.player.width/2+s.r&&s.y>p.y-s.r&&s.y<p.y+CONFIG.player.height+s.r){if(c.hurt(p,s.damage,say,this.body))s.life=0;}}this.shots=this.shots.filter(s=>s.life>0);
 }
 draw(ctx){const e=this.body;ctx.save();const warn=this.state==='warn',active=this.state==='attack';if(warn||active){ctx.lineWidth=3;ctx.strokeStyle='#FFD28A';if(warn)ctx.setLineDash([10,7]);if(this.attack==='rain'){for(const x of this.columns){ctx.fillStyle=warn?'#F5A15B30':'#B2F5ED55';ctx.fillRect(x-65,60,130,580);ctx.strokeRect(x-65,60,130,580);if(active){ctx.fillStyle='#D7FFF2';for(let j=0;j<3;j++){const xx=x-43+j*43;ctx.beginPath();ctx.moveTo(xx-10,60);ctx.lineTo(xx+10,60);ctx.lineTo(xx,640);ctx.fill();}}}}else if(warn&&this.attack==='sweep'){ctx.fillStyle='#F5A15B30';ctx.fillRect(0,this.sweepY,1280,e.h);ctx.strokeRect(0,this.sweepY,1280,e.h);}else if(warn&&this.attack==='fan'){ctx.beginPath();ctx.moveTo(e.x,e.y+44);ctx.lineTo(this.targetX,this.targetY);ctx.stroke();ctx.beginPath();ctx.arc(this.targetX,this.targetY,24,0,Math.PI*2);ctx.stroke();}ctx.setLineDash([]);}
 if(e.hp>0||this.defeatDrawing){ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFFFFF':this.phase===1?'#86D7D1':'#D9A1ED';ctx.beginPath();ctx.moveTo(-60,35);ctx.lineTo(-60,0);ctx.lineTo(-52,65);ctx.lineTo(-32,72);ctx.lineTo(0,88);ctx.lineTo(32,72);ctx.lineTo(52,65);ctx.lineTo(60,0);ctx.lineTo(60,35);ctx.lineTo(0,8);ctx.closePath();ctx.fill();ctx.strokeStyle='#E5FFF6';ctx.stroke();ctx.fillStyle='#18363F';ctx.fillRect(-26,34,15,10);ctx.fillRect(11,34,15,10);ctx.fillStyle='#E6FFF7';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(warn?({fan:'風弾予告！',sweep:'低空突進予告！',rain:'落風予告！'}[this.attack]):this.flash>0?'PHASE 2':this.spec.name,0,-18);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots)drawHostileShot(ctx,s);ctx.restore();}
}

// Stage 3: stationary artillery boss. Each danger area is shown before damage.
const ROCK_BOSS=Object.freeze({name:'岩殻の砲獣（仮）',hp:1600,w:132,h:108,damage:42,gold:220,clearGold:120,foodRespawn:6.5,phaseAt:.5});
const ROCK_ATTACKS=Object.freeze({mortar:'迫撃砲',beam:'水平砲撃',wall:'弾幕の壁'});
const ROCK_RANGES=Object.freeze({1:Object.freeze({mortar:140,beam:85,gap:165,wall:44}),2:Object.freeze({mortar:155,beam:115,gap:150,wall:48})});
class RockBoss {
 constructor(){this.spec=ROCK_BOSS;this.body={type:'boss',x:1060,y:CONFIG.ground-108,w:132,h:108,hp:ROCK_BOSS.hp,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.6;this.pattern=0;this.attack=null;this.shots=[];this.zones=[];this.walls=[];this.flash=0;this.elapsed=0;this.beamY=0;this.beamX=0;this.beamAxis="horizontal";this.nextBeamVertical=false;this.gapY=0;this.secondGapY=0;this.wallSecond=false;this.secondBeam=false;this.moveFrom=this.body.x;this.moveTo=this.body.x;this.moveDuration=0;this.mortarRetargeted=false;}
 next(p){const seq=this.phase===1?['mortar','beam','wall']:['wall','mortar','beam'];this.attack=seq[this.pattern++%3];this.state='warn';this.timer=this.attack==='wall'?1.3:this.phase===1?.9:.85;this.elapsed=0;this.zones=[];this.wallSecond=false;this.secondBeam=false;this.mortarRetargeted=false;
  const y=p.y+CONFIG.player.height/2;this.beamY=y;this.beamX=p.x;if(this.attack==='beam'){this.beamAxis=this.nextBeamVertical?'vertical':'horizontal';this.nextBeamVertical=!this.nextBeamVertical;}this.gapY=y>490?565:420;this.secondGapY=this.gapY===565?420:565;
  if(this.attack==='mortar'){const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));this.zones.push({x:clamp(p.x,0,CONFIG.width),y:clamp(y,80,CONFIG.ground),r:ROCK_RANGES[this.phase].mortar,delay:.5,launch:0,hit:false});}
 }
 finishAttack(p){this.attack=null;this.zones=[];const shouldMove=this.phase===2||this.pattern%2===0;if(!shouldMove){this.state='rest';this.timer=.45;return;}const positions=[220,640,1060],x=this.body.x;const choices=positions.filter(v=>Math.abs(v-x)>100&&Math.abs(v-x)<=430);this.moveFrom=x;this.moveTo=choices.sort((a,b)=>Math.abs(b-p.x)-Math.abs(a-p.x))[0]??640;this.moveDuration=this.phase===1?.72:.58;this.timer=this.moveDuration;this.state='move';}
 beamRect(){const size=ROCK_RANGES[this.phase].beam;return this.beamAxis==='vertical'?[this.beamX-size/2,0,size,CONFIG.ground]:[0,this.beamY-size/2,CONFIG.width,size];}
 wall(gapY){this.walls.push({x:CONFIG.width+24,gapY,gap:ROCK_RANGES[this.phase].gap,w:ROCK_RANGES[this.phase].wall,speed:this.phase===1?390:500,hit:false});}
 overlapsRect(p,x,y,w,h){return p.x+CONFIG.player.width/2>x&&p.x-CONFIG.player.width/2<x+w&&p.y+CONFIG.player.height>y&&p.y<y+h;}
 overlapsCircle(p,z){const x=Math.max(p.x-CONFIG.player.width/2,Math.min(z.x,p.x+CONFIG.player.width/2));const y=Math.max(p.y,Math.min(z.y,p.y+CONFIG.player.height));return (x-z.x)**2+(y-z.y)**2<z.r*z.r;}
 update(dt,p,c,say){const e=this.body;if(e.hp<=0)return;e.hit=Math.max(0,e.hit-dt);this.flash=Math.max(0,this.flash-dt);
  if(bossPhaseTick(this,dt,say))return;
  this.timer-=dt;
  if(this.state==='move'){const t=Math.max(0,Math.min(1,1-this.timer/this.moveDuration));e.x=this.moveFrom+(this.moveTo-this.moveFrom)*t;if(this.timer<=0){e.x=this.moveTo;this.next(p);}}
  else if(this.state==='rest'&&this.timer<=0)this.next(p);
  else if(this.state==='warn'&&this.timer<=0){this.state='attack';this.elapsed=0;this.timer=this.attack==='mortar'?(this.phase===1?.82:1.77):this.attack==='beam'?.42:this.phase===1?3.45:3.90;if(this.attack==='wall')this.wall(this.gapY);}
  if(this.state==='attack'){
   this.elapsed+=dt;
   if(this.attack==='mortar'){for(const z of this.zones){if(!z.hit&&this.elapsed>=z.delay){z.hit=true;if(this.overlapsCircle(p,z))c.hurt(p,this.phase===1?40:49,say,this.body);}}if(this.phase===2&&!this.mortarRetargeted&&this.zones[0]?.hit){this.mortarRetargeted=true;this.zones.push({x:p.x,y:Math.max(80,Math.min(CONFIG.ground,p.y+CONFIG.player.height/2)),r:ROCK_RANGES[2].mortar,launch:this.elapsed,delay:this.elapsed+.90,hit:false});}}
   else if(this.attack==='beam'){if(this.overlapsRect(p,...this.beamRect()))c.hurt(p,this.phase===1?34:42,say,this.body);}
   else if(this.attack==='wall'&&this.phase===2&&!this.wallSecond&&this.elapsed>=1.2){this.wallSecond=true;this.wall(this.secondGapY);}
   if(this.timer<=0){if(this.attack==='beam'&&this.phase===2&&!this.secondBeam){this.secondBeam=true;this.beamAxis=this.beamAxis==='vertical'?'horizontal':'vertical';this.beamX=p.x;this.beamY=p.y+CONFIG.player.height/2;this.state='warn';this.timer=.82;this.elapsed=0;}else this.finishAttack(p);}
  }
  for(const w of this.walls){w.x-=w.speed*dt;const top=w.gapY-w.gap/2,bottom=w.gapY+w.gap/2;const hit=this.overlapsRect(p,w.x-w.w/2,80,w.w,Math.max(0,top-80))||this.overlapsRect(p,w.x-w.w/2,bottom,w.w,Math.max(0,CONFIG.ground-bottom));if(hit&&!w.hit&&c.hurt(p,this.phase===1?31:38,say,this.body))w.hit=true;}
  this.walls=this.walls.filter(w=>w.x+w.w/2>0);
 }
 drawCircle(ctx,z,active){const age=this.elapsed-z.delay;if(active&&age>.32)return;const burst=active&&age>=0;ctx.save();ctx.lineWidth=burst?5:3;ctx.strokeStyle=burst?'#FFF1C5':'#FFB85E';ctx.fillStyle=burst?'#FF874C99':'#FFAA5529';ctx.setLineDash(burst?[]:[9,6]);ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(z.x-12,z.y);ctx.lineTo(z.x+12,z.y);ctx.moveTo(z.x,z.y-12);ctx.lineTo(z.x,z.y+12);ctx.stroke();if(burst){ctx.fillStyle='#FFE1A3';ctx.beginPath();ctx.arc(z.x,z.y,z.r*(.2+.55*Math.min(1,age/.32)),0,Math.PI*2);ctx.fill();}else if(active){const t=Math.max(0,Math.min(1,(this.elapsed-(z.launch||0))/(z.delay-(z.launch||0)))),x=this.body.x+(z.x-this.body.x)*t,y=this.body.y+34+(z.y-this.body.y-34)*t-190*Math.sin(Math.PI*t);ctx.fillStyle='#FFF1C5';ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();}ctx.restore();}
 drawWall(ctx,x,gapY,preview=false,gap=ROCK_RANGES[this.phase].gap,w=ROCK_RANGES[this.phase].wall){const top=gapY-gap/2,bottom=gapY+gap/2;ctx.save();ctx.lineWidth=3;ctx.strokeStyle=preview?'#FFD28A':'#FFF0B8';ctx.fillStyle=preview?'#FFAA5538':'#F5844CD9';if(preview)ctx.setLineDash([9,6]);for(const [y,h] of [[80,Math.max(0,top-80)],[bottom,Math.max(0,CONFIG.ground-bottom)]])if(h>0){ctx.fillRect(x-w/2,y,w,h);ctx.strokeRect(x-w/2,y,w,h);if(!preview){ctx.fillStyle='#FFD28A';for(let yy=y+8;yy<y+h-4;yy+=24){ctx.fillRect(x-w/2+5,yy,w-10,5);}ctx.fillStyle='#F5844CD9';}}ctx.setLineDash([]);ctx.strokeStyle='#9BDC9A';ctx.beginPath();ctx.moveTo(x-w/2-7,top);ctx.lineTo(x+w/2+7,top);ctx.moveTo(x-w/2-7,Math.min(bottom,CONFIG.ground));ctx.lineTo(x+w/2+7,Math.min(bottom,CONFIG.ground));ctx.stroke();ctx.restore();}
 draw(ctx){const e=this.body,warn=this.state==='warn',active=this.state==='attack';ctx.save();ctx.lineWidth=3;
  if(this.attack==='mortar'&&(warn||active))for(const z of this.zones)this.drawCircle(ctx,z,active);
  if(this.attack==='beam'&&(warn||active)){const rect=this.beamRect(),vertical=this.beamAxis==='vertical';ctx.fillStyle=warn?'#FFAA5538':'#FF874CD9';ctx.fillRect(...rect);ctx.strokeStyle=warn?'#FFD28A':'#FFF0B8';ctx.setLineDash(warn?[10,7]:[]);ctx.strokeRect(...rect);ctx.setLineDash([]);if(active){ctx.fillStyle='#FFE7AD';if(vertical)ctx.fillRect(this.beamX-7,0,14,CONFIG.ground);else ctx.fillRect(0,this.beamY-7,CONFIG.width,14);}}
  if(this.attack==='wall'&&(warn||(active&&this.phase===2&&!this.wallSecond))){const g=warn?this.gapY:this.secondGapY;this.drawWall(ctx,CONFIG.width-30,g,true);ctx.fillStyle='#9BDC9A';ctx.font='bold 16px system-ui';ctx.textAlign='right';ctx.fillText('← 安全な隙間',CONFIG.width-65,g);}
  for(const w of this.walls)this.drawWall(ctx,w.x,w.gapY,false,w.gap,w.w);
  if(this.state==='move'){ctx.save();ctx.strokeStyle='#FFD28A';ctx.setLineDash([7,5]);ctx.strokeRect(this.moveTo-e.w/2,CONFIG.ground-e.h,e.w,e.h);ctx.setLineDash([]);ctx.fillStyle='#FFD28A';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText('次の砲撃位置',this.moveTo,CONFIG.ground-e.h-12);ctx.restore();}
  ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFF1D9':this.phase===1?'#B68B64':'#D96C48';ctx.beginPath();ctx.moveTo(-66,108);ctx.lineTo(-66,42);ctx.lineTo(-44,9);ctx.lineTo(0,0);ctx.lineTo(44,9);ctx.lineTo(66,42);ctx.lineTo(66,108);ctx.closePath();ctx.fill();ctx.strokeStyle='#FFE0AD';ctx.stroke();ctx.fillStyle='#624439';ctx.fillRect(-38,38,76,28);ctx.fillStyle='#FFD28A';ctx.fillRect(-20,44,40,15);ctx.fillStyle='#38281F';ctx.fillRect(-28,76,13,10);ctx.fillRect(15,76,13,10);ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillStyle='#FFE0AD';const label=this.attack==='beam'&&this.beamAxis==='vertical'?'垂直砲撃':ROCK_ATTACKS[this.attack];ctx.fillText(warn?label+'予告！':active?label:this.state==='move'?'砲撃位置を変更中':this.flash>0?'PHASE 2':this.spec.name,0,-16);ctx.restore();
 }
}
