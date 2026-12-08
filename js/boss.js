'use strict';
// Shared phase transition: armor starts at the HP threshold, before another bullet can hit.
function beginBossPhase(boss){
 if(boss.phase!==1||boss.body.hp>boss.spec.hp*boss.spec.phaseAt||boss.body.hp<=0)return false;
 GameAudio.se(27);boss.phase=2;boss.pattern=0;boss.state='phase';boss.timer=boss instanceof BossBattle?1.4:1.3;boss.flash=boss.timer;boss.attack=null;boss.shots=[];if(boss.zones)boss.zones=[];if(boss.walls)boss.walls=[];boss.phaseNotice=true;return true;
}
function bossPhaseTick(boss,dt,say){
 beginBossPhase(boss);if(boss.state!=='phase')return false;
 if(boss.phaseNotice){say('PHASE 2！ '+boss.spec.name+'が本気を出した！',boss.timer*1000);boss.phaseNotice=false;}
 boss.timer=Math.max(0,boss.timer-dt);boss.flash=boss.timer;
 if(boss.timer<=0){boss.state='rest';boss.timer=0;}
 return true;
}
function drawBossArmor(ctx,boss){if(boss.state!=='phase')return;const e=boss.body,t=boss.timer;ctx.save();ctx.translate(e.x,e.y+e.h/2);const rx=e.w/2+18,ry=e.h/2+18;ctx.fillStyle='#FFD28A24';ctx.strokeStyle='#FFD28A';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([11,8]);ctx.lineDashOffset=-t*80;ctx.strokeStyle='#FFF2C6';ctx.beginPath();ctx.ellipse(0,0,rx+9,ry+9,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#171E29';ctx.fillRect(-82,-ry-26,164,23);ctx.fillStyle='#FFD28A';ctx.textAlign='center';ctx.font='bold 15px system-ui';ctx.fillText('SUPER ARMOR / 無敵',0,-ry-9);ctx.restore();}
const BOSS_DEFEAT_DURATION=2.6;

// STEP19.3: presentation only, based on existing fight/phase/defeat clocks.
const BOSS_VISUALS=Object.freeze([
 {color:'#9BDC9A',light:'#E5F6C7',kind:'leaf',intro:1.0},
 {color:'#86D7D1',light:'#D7FFF2',kind:'wind',intro:1.0},
 {color:'#F3B079',light:'#FFE5BC',kind:'rock',intro:1.0},
 {color:'#B8CBDC',light:'#F1F5F9',kind:'metal',intro:1.0},
 {color:'#C4A7F0',light:'#F0E8F9',kind:'spirit',intro:1.3}
]);
function bossVisual(boss){
 return BOSS_VISUALS[boss instanceof FoxBoss?4:boss instanceof ArmadilloBoss?3:boss instanceof RockBoss?2:boss instanceof WingBoss?1:0];
}
function bossReducedMotion(){return typeof motionPreference!=='undefined'&&motionPreference.matches;}
function bossMotif(ctx,kind,s){
 ctx.beginPath();
 if(kind==='leaf'){ctx.moveTo(-s,0);ctx.quadraticCurveTo(0,-s*1.2,s,0);ctx.quadraticCurveTo(0,s*1.2,-s,0);}
 else if(kind==='wind'){ctx.moveTo(-s,s*.45);ctx.quadraticCurveTo(0,-s,s,-s*.35);ctx.quadraticCurveTo(0,-s*.12,-s,s*.45);}
 else if(kind==='rock'){ctx.moveTo(-s,-s*.25);ctx.lineTo(-s*.2,-s);ctx.lineTo(s,-s*.35);ctx.lineTo(s*.65,s*.8);ctx.lineTo(-s*.5,s);}
 else if(kind==='metal'){ctx.moveTo(0,-s);ctx.lineTo(s*.65,-s*.35);ctx.lineTo(s*.5,s);ctx.lineTo(-s*.5,s);ctx.lineTo(-s*.65,-s*.35);}
 else {ctx.moveTo(0,-s);ctx.quadraticCurveTo(s*.95,0,0,s);ctx.quadraticCurveTo(-s*.95,0,0,-s);}
 ctx.closePath();ctx.fill();
}
function drawBossArrival(ctx,boss,t){
 const v=bossVisual(boss),e=boss.body;
 if(t<0||t>=v.intro||boss.phase!==1||!['opening','rest'].includes(boss.state))return;
 const reduced=bossReducedMotion(),q=t/v.intro,x=e.x,y=e.y+e.h/2;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=(1-q)*.74;ctx.strokeStyle=v.color;ctx.lineWidth=2.5;
 const r=reduced?1:1.35-.35*q;
 ctx.beginPath();ctx.ellipse(0,0,(e.w/2+16)*r,(e.h/2+16)*r,0,0,Math.PI*2);ctx.stroke();
 if(!reduced){ctx.fillStyle=v.light;for(let i=0;i<10;i++){const a=i*Math.PI/5+q*.65;ctx.save();ctx.translate(Math.cos(a)*(e.w/2+28)*(1.3-.3*q),Math.sin(a)*(e.h/2+23)*(1.3-.3*q));ctx.rotate(a);bossMotif(ctx,v.kind,4+i%3);ctx.restore();}}
 ctx.restore();
}
function drawBossPhaseAccent(ctx,boss){
 if(boss.state!=='phase'||bossReducedMotion())return;
 const v=bossVisual(boss),e=boss.body,t=Math.max(0,Math.min(1,1-boss.timer/(boss instanceof BossBattle?1.4:1.3)));
 ctx.save();ctx.translate(e.x,e.y+e.h/2);ctx.globalAlpha=.65*(1-t);ctx.fillStyle=v.light;ctx.strokeStyle=v.color;ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(0,0,e.w/2+24+t*28,e.h/2+24+t*28,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<12;i++){const a=i*Math.PI/6+t*.6;ctx.save();ctx.translate(Math.cos(a)*(e.w/2+30+t*28),Math.sin(a)*(e.h/2+30+t*28));ctx.rotate(a+t);bossMotif(ctx,v.kind,5+i%3);ctx.restore();}
 ctx.restore();
}
function drawBossDefeat(ctx,boss,t){
 const e=boss.body,x=e.x,y=e.y+e.h/2,v=bossVisual(boss),reduced=bossReducedMotion();
 if(t<.65){ctx.save();ctx.globalAlpha=1-t/.65;if(!reduced){ctx.translate(x,y);const scale=1+.05*t/.65;ctx.scale(scale,scale);ctx.translate(-x,-y);}boss.defeatDrawing=true;try{boss.draw(ctx);}finally{boss.defeatDrawing=false;ctx.restore();}}
 const age=Math.max(0,t-.12);if(t>=1.5)return;
 const fade=Math.max(0,1-age/1.38);
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=fade*.85;ctx.strokeStyle=v.light;ctx.lineWidth=3;
 ctx.beginPath();ctx.ellipse(0,0,e.w/2+15+(reduced?0:age*85),e.h/2+15+(reduced?0:age*85),0,0,Math.PI*2);ctx.stroke();
 if(!reduced){ctx.strokeStyle=v.color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,e.w/2+5+age*50,e.h/2+5+age*50,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<24;i++){const a=i*Math.PI*2/24,dist=18+age*(65+(i%5)*23),size=4+(i%4)*2;ctx.fillStyle=i%3===0?v.light:v.color;ctx.save();ctx.translate(Math.cos(a)*dist,Math.sin(a)*dist+(v.kind==='spirit'?-28:24)*age*age);ctx.rotate(a+age*2);bossMotif(ctx,v.kind,size);ctx.restore();}}
 ctx.restore();
}
// Prototype boss: normal seed collision is shared with the regular enemies.
const BOSS = Object.freeze({name:'森の守護獣 モリガン',hp:800,w:110,h:118,damage:30,gold:100,clearGold:50,phaseAt:.5,foodRespawn:6});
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
 if(e.hp>0||this.defeatDrawing){ctx.translate(e.x,e.y);drawMorrigan(ctx,this);ctx.fillStyle='#FFE0BE';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(this.state==='warn'?({rush:'突進予告！',volley:this.phase===2?'二連種弾予告！':'種弾予告！',stomp:'地面攻撃予告！'}[this.attack]):this.flash>0?'PHASE 2':BOSS.name,0,-25);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots)drawHostileShot(ctx,s);ctx.restore();}
}

// Stage 2: a mobile airborne boss with aimed shots, a low sweep, and marked falling wind columns.
const WING_BOSS=Object.freeze({name:'疾風の翼竜 ヴェント',hp:1050,w:120,h:88,damage:32,gold:150,clearGold:80,foodRespawn:6,phaseAt:.5});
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
 if(e.hp>0||this.defeatDrawing){ctx.translate(e.x,e.y);drawVento(ctx,this);ctx.fillStyle='#E6FFF7';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(warn?({fan:'風弾予告！',sweep:'低空突進予告！',rain:'落風予告！'}[this.attack]):this.flash>0?'PHASE 2':this.spec.name,0,-18);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots)drawHostileShot(ctx,s);ctx.restore();}
}

// Stage 3: stationary artillery boss. Each danger area is shown before damage.
const ROCK_BOSS=Object.freeze({name:'岩砲の巨亀 ガルド',hp:2000,w:132,h:108,damage:48,gold:220,clearGold:120,foodRespawn:6.5,phaseAt:.5});
const ROCK_ATTACKS=Object.freeze({mortar:'迫撃砲',beam:'水平砲撃',wall:'弾幕の壁'});
const ROCK_RANGES=Object.freeze({1:Object.freeze({mortar:140,beam:85,gap:165,wall:44}),2:Object.freeze({mortar:155,beam:115,gap:150,wall:48})});
class RockBoss {
 constructor(){this.spec=ROCK_BOSS;this.body={type:'boss',x:1060,y:CONFIG.ground-108,w:132,h:108,hp:ROCK_BOSS.hp,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.6;this.pattern=0;this.attack=null;this.shots=[];this.zones=[];this.walls=[];this.flash=0;this.elapsed=0;this.beamY=0;this.beamX=0;this.beamAxis="horizontal";this.nextBeamVertical=false;this.gapY=0;this.secondGapY=0;this.wallSecond=false;this.secondBeam=false;this.moveFrom=this.body.x;this.moveTo=this.body.x;this.moveDuration=0;this.mortarRetargeted=false;}
 next(p){const seq=this.phase===1?['mortar','beam','wall']:['wall','mortar','beam'];this.attack=seq[this.pattern++%3];this.state='warn';this.timer=this.attack==='wall'?1.3:this.phase===1?.9:.85;this.elapsed=0;this.zones=[];this.wallSecond=false;this.secondBeam=false;this.mortarRetargeted=false;
  const y=p.y+CONFIG.player.height/2;this.beamY=y;this.beamX=p.x;if(this.attack==='beam'){this.beamAxis=this.nextBeamVertical?'vertical':'horizontal';this.nextBeamVertical=!this.nextBeamVertical;}this.gapY=y>490?565:420;this.secondGapY=this.gapY===565?420:565;
  if(this.attack==='mortar'){const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));this.zones.push({x:clamp(p.x,0,CONFIG.width),y:clamp(y,80,CONFIG.ground),r:ROCK_RANGES[this.phase].mortar,delay:.5,launch:0,hit:false});}
 }
 finishAttack(p){this.attack=null;this.zones=[];const shouldMove=this.phase===2||this.pattern%2===0;if(!shouldMove){this.state='rest';this.timer=.35;return;}const positions=[220,640,1060],x=this.body.x;const choices=positions.filter(v=>Math.abs(v-x)>100&&Math.abs(v-x)<=430);this.moveFrom=x;this.moveTo=choices.sort((a,b)=>Math.abs(b-p.x)-Math.abs(a-p.x))[0]??640;this.moveDuration=this.phase===1?.65:.50;this.timer=this.moveDuration;this.state='move';}
 beamRect(){const size=ROCK_RANGES[this.phase].beam;return this.beamAxis==='vertical'?[this.beamX-size/2,0,size,CONFIG.ground]:[0,this.beamY-size/2,CONFIG.width,size];}
 wall(gapY){this.walls.push({x:CONFIG.width+24,gapY,gap:ROCK_RANGES[this.phase].gap,w:ROCK_RANGES[this.phase].wall,speed:this.phase===1?430:550,hit:false});}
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
   if(this.attack==='mortar'){for(const z of this.zones){if(!z.hit&&this.elapsed>=z.delay){z.hit=true;if(this.overlapsCircle(p,z))c.hurt(p,this.phase===1?45:55,say,this.body);}}if(this.phase===2&&!this.mortarRetargeted&&this.zones[0]?.hit){this.mortarRetargeted=true;this.zones.push({x:p.x,y:Math.max(80,Math.min(CONFIG.ground,p.y+CONFIG.player.height/2)),r:ROCK_RANGES[2].mortar,launch:this.elapsed,delay:this.elapsed+.90,hit:false});}}
   else if(this.attack==='beam'){if(this.overlapsRect(p,...this.beamRect()))c.hurt(p,this.phase===1?38:47,say,this.body);}
   else if(this.attack==='wall'&&this.phase===2&&!this.wallSecond&&this.elapsed>=1.2){this.wallSecond=true;this.wall(this.secondGapY);}
   if(this.timer<=0){if(this.attack==='beam'&&this.phase===2&&!this.secondBeam){this.secondBeam=true;this.beamAxis=this.beamAxis==='vertical'?'horizontal':'vertical';this.beamX=p.x;this.beamY=p.y+CONFIG.player.height/2;this.state='warn';this.timer=.82;this.elapsed=0;}else this.finishAttack(p);}
  }
  for(const w of this.walls){w.x-=w.speed*dt;const top=w.gapY-w.gap/2,bottom=w.gapY+w.gap/2;const hit=this.overlapsRect(p,w.x-w.w/2,80,w.w,Math.max(0,top-80))||this.overlapsRect(p,w.x-w.w/2,bottom,w.w,Math.max(0,CONFIG.ground-bottom));if(hit&&!w.hit&&c.hurt(p,this.phase===1?35:43,say,this.body))w.hit=true;}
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
  ctx.translate(e.x,e.y);drawGardo(ctx,this);ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillStyle='#FFE0AD';const label=this.attack==='beam'&&this.beamAxis==='vertical'?'垂直砲撃':ROCK_ATTACKS[this.attack];ctx.fillText(warn?label+'予告！':active?label:this.state==='move'?'砲撃位置を変更中':this.flash>0?'PHASE 2':this.spec.name,0,-16);ctx.restore();
 }
}

// STEP19.6.3: approved boss silhouettes, visual only. Local coordinates match existing hitboxes.
function bossArt(ctx){
 const p=(d,f,line='#3C3934',w=2.5)=>{const path=new Path2D(d);ctx.lineJoin='round';ctx.lineCap='round';ctx.fillStyle=f;ctx.fill(path);if(line){ctx.strokeStyle=line;ctx.lineWidth=w;ctx.stroke(path);}};
 const o=(x,y,rx,ry,f,line='#3C3934',w=2)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=f;ctx.fill();if(line){ctx.strokeStyle=line;ctx.lineWidth=w;ctx.stroke();}};
 return {p,o};
}
function drawMorrigan(ctx,b){ctx.save();const {p,o}=bossArt(ctx),hot=b.phase===2,hit=b.body.hit>0,wood=hit?'#FFE0BE':hot?'#92583C':'#785B3F',leaf=hot?'#D59659':'#9EBB71',light=hot?'#F2BB71':'#C5D68D',line='#494437';
 o(0,114,52,3,'#0D151C77',null);
 p('M-45 36 L-52 5 L-39 20 L-27 25 L-19 4 L-11 30 L11 30 L19 4 L27 25 L39 20 L52 5 L45 36 L31 53 L-31 53 Z',wood,line);
 p('M-34 46 Q-51 56 -54 91 Q-57 109 -45 117 L-20 117 L-10 89 L10 89 L20 117 L45 117 Q57 109 54 91 Q51 56 34 46 Z',wood,line);
 p('M-35 112 Q-53 102 -49 96 Q-42 91 -35 98 Q-28 91 -21 98 L-17 116 L-43 116 Z','#D4B17A',line);
 p('M35 112 Q53 102 49 96 Q42 91 35 98 Q28 91 21 98 L17 116 L43 116 Z','#D4B17A',line);
 p('M-35 60 Q-57 47 -44 30 Q-29 24 -22 44 L0 30 L22 44 Q29 24 44 30 Q57 47 35 60 L0 70 Z',leaf,line);
 p('M-31 52 L-16 37 L0 43 L16 37 L31 52 L27 77 L12 92 L-12 92 L-27 77 Z',hit?'#FFF0CC':'#C9A56B',line);
 p('M-31 53 L-23 41 L-9 34 L0 42 L9 34 L23 41 L31 53 L13 49 L0 57 L-13 49 Z',light,line);
 p('M-21 57 L-7 61 L-7 70 L-19 67 Z','#FFF0B0',line,2);p('M21 57 L7 61 L7 70 L19 67 Z','#FFF0B0',line,2);
 p('M-12 79 L-4 74 L4 74 L12 79 L5 85 L-5 85 Z','#423D2D',null);
 p('M0 94 L10 105 L0 117 L-10 105 Z',hot?'#FF9B55':'#FFD28A',line,2);
 ctx.restore();}
function drawVento(ctx,b){ctx.save();const {p,o}=bossArt(ctx),hot=b.phase===2,hit=b.body.hit>0,line='#345363',wing=hit?'#F4FFFF':hot?'#A989D4':'#72B9CC',light=hot?'#E8C9FA':'#D1F3ED',body=hot?'#8061A4':'#497E94';
 for(const sign of [-1,1]){ctx.save();ctx.scale(sign,1);p('M0 28 L23 26 L59 3 L54 28 L60 31 L49 45 L54 49 L41 60 L44 65 L23 74 L5 65 Z',wing,line);p('M12 35 L54 10 L43 30 L21 48 Z',light,line,2);p('M17 49 L46 37 L35 55 L21 64 Z',body,line,1.5);ctx.restore();}
 p('M-23 28 L-15 13 L-3 22 L0 11 L9 22 L18 14 L25 30 L24 59 L12 74 L0 86 L-12 74 L-24 59 Z',body,line);
 p('M-20 35 L-13 27 L0 34 L13 27 L20 35 L14 54 L0 67 L-14 54 Z',light,line,2);
 p('M-20 36 L-5 39 L-6 47 L-17 44 Z','#FFD28A',line,2);p('M20 36 L5 39 L6 47 L17 44 Z','#FFD28A',line,2);
 p('M-6 46 L0 42 L6 46 L0 57 Z','#F1B65C',line,1.5);p('M0 65 L10 74 L0 84 L-10 74 Z',wing,line,2);
 ctx.restore();}
function drawGardo(ctx,b){ctx.save();const {p,o}=bossArt(ctx),hot=b.phase===2,hit=b.body.hit>0,line='#443B37',skin=hit?'#FFF1D9':hot?'#E59A55':'#E6BB69',shell=hit?'#EBD6C5':hot?'#A45E48':'#8F7464',facet=hot?'#D38B62':'#B99A83',shade=hot?'#73433E':'#67554D';
 o(0,104,63,3,'#0D151C77',null);
 p('M44 79 Q57 81 65 72 Q65 86 50 94 Z',skin,line);
 for(const x of [-31,34]){o(x,92,16,14,skin,line,2.5);for(const dx of [-5,4])p(`M${x+dx-3} 104 Q${x+dx} 96 ${x+dx+3} 104 Z`,'#F6DDB1',line,1);}
 p('M-36 82 Q-42 52 -24 37 Q-8 24 20 29 Q47 34 57 60 L58 78 Q52 93 25 94 L-17 94 Z',shell,line,3);
 p('M-28 49 L-14 34 L3 32 L13 48 L6 64 L-15 65 Z',facet,line,2);p('M13 48 L26 34 L42 42 L49 57 L35 69 L17 63 Z',facet,line,2);p('M-12 67 L5 65 L18 78 L11 91 L-9 91 L-20 79 Z',shade,line,2);p('M20 77 L37 69 L54 75 L45 88 L29 92 Z',facet,line,2);
 // Cannon stays within the old body height. Its visual angle follows attack telegraphs only.
 ctx.save();ctx.translate(10,33);ctx.rotate(b.attack==='mortar'||(b.attack==='beam'&&b.beamAxis==='vertical')?.65:.16);
 p('M-28 -13 L16 -13 Q23 -11 23 0 Q23 11 16 13 L-28 13 Z',hot?'#8A6261':'#77747A',line,2.5);p('M1 -13 L10 -13 L10 13 L1 13 Z','#C3A99E',line,1.5);o(-28,0,7,13,'#A9A1A1',line,2.5);o(-29,0,3.8,8,hot?'#FFBD69':'#332F35',line,1.2);ctx.restore();
 p('M-30 61 Q-40 49 -53 55 Q-65 61 -65 74 Q-63 90 -44 91 L-31 86 Q-23 80 -29 71 Z',skin,line,2.5);
 p('M-45 65 L-32 62 L-36 73 L-43 74 Z','#392E2C',null);o(-60,73,1.7,1.7,line,null);p('M-58 84 Q-50 79 -45 84 L-48 86 Z',line,null);
 if(hot){p('M-7 37 L-2 47 L-7 54 L4 62 L1 49 L8 42 Z','#FFD28A',null);p('M29 40 L24 51 L34 59 L29 49 Z','#FFD28A',null);}
 ctx.restore();}
