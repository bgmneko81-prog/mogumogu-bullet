'use strict';
class Stage {
  constructor(){this.select(0);}
  select(i){this.index=i;this.platforms=STAGES[i].platforms;}
  draw(ctx){const c=CONFIG.colors;ctx.fillStyle=this.index===2?'#302620':this.index===1?'#172C32':c.background;ctx.fillRect(0,0,1280,720);ctx.strokeStyle=this.index===2?'#49382C':this.index===1?'#26434A':c.grid;ctx.lineWidth=1;for(let x=0;x<=1280;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,640);ctx.stroke()}for(let y=0;y<=640;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1280,y);ctx.stroke()}ctx.fillStyle=c.ground;ctx.fillRect(0,640,1280,80);ctx.fillStyle=c.platform;for(const p of this.platforms){ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#8395AA';ctx.fillRect(p.x,p.y,p.w,3);ctx.fillStyle=c.platform;}ctx.fillStyle=c.muted;ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('ONE-WAY PLATFORM',640,325);ctx.fillText('GROUND',640,685);ctx.textAlign='left';}
}
