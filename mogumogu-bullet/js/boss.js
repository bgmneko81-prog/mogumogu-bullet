'use strict';
// Prototype boss: normal seed collision is shared with the regular enemies.
const BOSS = Object.freeze({name:'大樹の番人（仮）',hp:600,w:110,h:118,damage:18,gold:100,clearGold:50,phaseAt:.5});
class BossBattle {
 constructor(){this.body={type:'boss',x:1080,y:CONFIG.ground-BOSS.h,w:BOSS.w,h:BOSS.h,hp:BOSS.hp,hit:0,carried:null};this.phase=1;this.state='rest';this.timer=1.5;this.pattern=0;this.attack=null;this.targetX=0;this.targetY=0;this.dir=-1;this.shots=[];this.flash=0;this.stompHit=false;}
 next(player){const choices=this.phase===1?['rush','volley']:['rush','volley','stomp'];this.attack=choices[this.pattern++%choices.length];this.state='warn';this.timer=this.phase===1?1.05:.75;this.targetX=player.x;this.targetY=player.y+CONFIG.player.height/2;this.dir=this.targetX<this.body.x?-1:1;this.stompHit=false;}
 update(dt,player,combat,say){const e=this.body;e.hit=Math.max(0,e.hit-dt);this.flash=Math.max(0,this.flash-dt);if(e.hp<=0)return;
  if(this.phase===1&&e.hp<=BOSS.hp*BOSS.phaseAt){this.phase=2;this.pattern=0;this.state='rest';this.timer=1.4;this.attack=null;this.flash=1.4;this.shots=[];say('PHASE 2！ 番人が本気を出した');}
  this.timer-=dt;
  if(this.state==='rest'&&this.timer<=0)this.next(player);
  else if(this.state==='warn'&&this.timer<=0){this.state='attack';if(this.attack==='rush'){this.timer=this.phase===1?1.25:1.35;this.targetX=this.dir<0?e.w/2:CONFIG.width-e.w/2;}else if(this.attack==='volley'){this.timer=.32;const y=e.y+32,base=Math.atan2(this.targetY-y,this.targetX-e.x),angles=this.phase===1?[-.20,0,.20]:[-.36,-.18,0,.18,.36];for(const a of angles)this.shots.push({x:e.x,y,vx:Math.cos(base+a)* (this.phase===1?350:430),vy:Math.sin(base+a)*(this.phase===1?350:430),r:12,life:3});}else{this.timer=.32;}}
  if(this.state==='attack'){
   if(this.attack==='rush'){const speed=this.phase===1?650:870;e.x+=Math.sign(this.targetX-e.x)*Math.min(Math.abs(this.targetX-e.x),speed*dt);if(Math.abs(e.x-this.targetX)<1)this.timer=0;}
   else if(this.attack==='stomp'&&!this.stompHit){this.stompHit=true;if(Math.abs(player.x-this.targetX)<110+CONFIG.player.width/2&&player.y+CONFIG.player.height>CONFIG.ground-135)combat.hurt(player,22,say);}
   if(this.timer<=0){this.state='rest';this.timer=this.phase===1?1.15:.72;this.attack=null;}
  }
  for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.x<0||s.x>CONFIG.width||s.y<60||s.y>CONFIG.ground)s.life=0;if(s.life>0&&Math.abs(s.x-player.x)<CONFIG.player.width/2+s.r&&s.y>player.y-s.r&&s.y<player.y+CONFIG.player.height+s.r){if(combat.hurt(player,this.phase===1?12:15,say))s.life=0;}}
  this.shots=this.shots.filter(s=>s.life>0);
 }
 draw(ctx){const e=this.body;ctx.save();if(this.state==='warn'){ctx.fillStyle='#F5A15B';ctx.strokeStyle='#FFD18F';ctx.lineWidth=2;ctx.setLineDash([10,7]);if(this.attack==='rush'){const x=this.dir<0?0:e.x,w=this.dir<0?e.x:CONFIG.width-e.x;ctx.globalAlpha=.19;ctx.fillRect(x,CONFIG.ground-e.h,w,e.h);ctx.globalAlpha=.8;ctx.strokeRect(x,CONFIG.ground-e.h,w,e.h);}else if(this.attack==='volley'){ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(e.x,e.y+32);ctx.lineTo(this.targetX,this.targetY);ctx.stroke();ctx.beginPath();ctx.arc(this.targetX,this.targetY,24,0,Math.PI*2);ctx.stroke();}else{ctx.globalAlpha=.22;ctx.fillRect(this.targetX-110,CONFIG.ground-135,220,135);ctx.globalAlpha=.9;ctx.strokeRect(this.targetX-110,CONFIG.ground-135,220,135);}ctx.setLineDash([]);ctx.globalAlpha=1;}
 if(this.state==='attack'&&this.attack==='stomp'){ctx.fillStyle='#F6A16D88';ctx.fillRect(this.targetX-110,CONFIG.ground-135,220,135);}
 if(e.hp>0){ctx.translate(e.x,e.y);ctx.fillStyle=e.hit?'#FFE0BE':this.phase===1?'#A7B875':'#D98A66';ctx.fillRect(-e.w/2,0,e.w,e.h);ctx.fillStyle='#6F523C';ctx.fillRect(-e.w/2+12,33,e.w-24,e.h-33);ctx.fillStyle='#C2D68B';for(const x of [-36,0,36]){ctx.beginPath();ctx.arc(x,10,26,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#24232C';ctx.fillRect(-25,47,12,9);ctx.fillRect(13,47,12,9);ctx.fillStyle='#FFE0BE';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(this.state==='warn'?({rush:'突進予告！',volley:'種弾予告！',stomp:'地面攻撃予告！'}[this.attack]):this.flash>0?'PHASE 2':BOSS.name,0,-25);ctx.translate(-e.x,-e.y);}
 for(const s of this.shots){ctx.fillStyle='#FF9273';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFD18F';ctx.stroke();}ctx.restore();}
}
