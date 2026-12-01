'use strict';
class Stage {
  constructor(){this.select(0);}
  select(i){this.index=i;this.platforms=STAGES[i].platforms;}
  // Runtime platform positions belong to the current Combat, never STAGES.
  update(dt,combat,player){
    this.platforms=combat.layout.platforms;
    const moving=this.platforms.find(p=>p.motion);if(!moving)return;
    const m=moving.motion;moving.prevY=moving.y;moving.clock=(moving.clock||0)+dt;
    moving.y=m.minY+(m.maxY-m.minY)*(1-Math.cos(moving.clock*Math.PI*2/m.period))/2;
    const dy=moving.y-moving.prevY;
    if(player.grounded&&player.surface===moving)player.y+=dy;
    for(const e of combat.enemies){if(e.type==='boss'||e.type==='flying'||e.type==='heavy')continue;
      e.riding=moving===e.platform||(e.grounded&&Math.abs(e.y+e.h-moving.prevY)<.15&&e.x+e.w/2>moving.x&&e.x-e.w/2<moving.x+moving.w)?moving:null;
      if(e.riding)e.y+=dy;
    }
    const slot=combat.slots.findIndex(s=>s.x>=moving.x&&s.x<=moving.x+moving.w&&s.platformIndex===this.platforms.indexOf(moving));
    if(slot>=0){combat.slots[slot].y=moving.y;for(const f of combat.foods)if(f.slot===slot)f.y=moving.y-15;}
    for(const d of combat.devices)if(d.mode==='armed'&&d.platform===moving)d.y=moving.y-10;
  }
  draw(ctx){const c=CONFIG.colors;ctx.fillStyle=this.index===4?'#242339':this.index===3?'#292D29':this.index===2?'#302620':this.index===1?'#172C32':c.background;ctx.fillRect(0,0,1280,720);ctx.strokeStyle=this.index===4?'#39354E':this.index===3?'#3D453B':this.index===2?'#49382C':this.index===1?'#26434A':c.grid;ctx.lineWidth=1;for(let x=0;x<=1280;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,640);ctx.stroke()}for(let y=0;y<=640;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1280,y);ctx.stroke()}ctx.fillStyle=c.ground;ctx.fillRect(0,640,1280,80);for(const p of this.platforms){if(p.motion){const m=p.motion;ctx.save();ctx.strokeStyle='#71898B';ctx.lineWidth=2;ctx.setLineDash([6,9]);for(const x of [p.x+14,p.x+p.w-14]){ctx.beginPath();ctx.moveTo(x,m.minY);ctx.lineTo(x,m.maxY+p.h);ctx.stroke();}ctx.restore();}ctx.fillStyle=p.motion?'#42666C':c.platform;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle=p.motion?'#71D6DA':'#8395AA';ctx.fillRect(p.x,p.y,p.w,3);if(p.motion){ctx.save();ctx.fillStyle='#B9EFEF';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('▲  LIFT  ▼',p.x+p.w/2,p.y+13);ctx.restore();}}ctx.fillStyle=c.muted;ctx.font='16px system-ui';ctx.textAlign='center';if(this.index!==3)ctx.fillText('ONE-WAY PLATFORM',640,325);ctx.fillText('GROUND',640,685);ctx.textAlign='left';}
}
