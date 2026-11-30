'use strict';
class Input {
  constructor(){this.keys=new Set();this.taps=new Set();this.previous={};this.padIndex=null;this.pad=null;this.padWasConnected=false;this.device='KEYBOARD';this.lastButtons=[];this.rawEvents=[];this.previousRaw=new Set();this.lost=false;this.fireBlocked=false;this.fireContext=null;this.rewardMenu=false;
    this.known=new Set(['Enter','KeyA','KeyD','ArrowLeft','ArrowRight','Space','KeyS','KeyW','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL','KeyQ','KeyE','Digit1','Digit2','Digit3','Digit4','ShiftLeft','ShiftRight','Escape','Tab']);
    window.addEventListener('keydown',e=>{if(!this.rewardMenu&&(e.target instanceof HTMLButtonElement)&&['Space','Enter','Tab'].includes(e.code))return;if(this.known.has(e.code)){if(e.code!=='Tab'||document.activeElement===document.getElementById('game'))e.preventDefault();if(!e.repeat)this.taps.add(e.code);this.keys.add(e.code);this.device='KEYBOARD';}});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>{this.keys.clear();this.taps.clear()});
  }
  poll(menu=false,dt=0,chargeUnlocked=false,stopped=false){const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);let pad=pads.find(p=>p.index===this.padIndex);this.lost=this.padWasConnected&&!pad;if(!pad)pad=pads.find(p=>p.buttons.some(b=>b.pressed)||p.axes.some(a=>Math.abs(a)>CONFIG.stickThreshold))||pads[0];this.pad=pad||null;this.padIndex=pad?.index??null;this.padWasConnected=!!pad;
    const down=(...k)=>k.some(v=>this.keys.has(v)||this.taps.has(v));const b=(i)=>!!pad?.buttons[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>(i===6||i===7?CONFIG.triggerThreshold:0.5));const a=(i)=>pad?.axes[i]||0;const dz=v=>Math.abs(v)>CONFIG.deadzone?Math.sign(v)*(Math.abs(v)-CONFIG.deadzone)/(1-CONFIG.deadzone):0;
    if(pad&&(pad.buttons.some((_,i)=>b(i))||pad.axes.some(v=>Math.abs(v)>CONFIG.stickThreshold)))this.device='GAMEPAD';
    const left=down('KeyA','ArrowLeft'),right=down('KeyD','ArrowRight');const digital=Number(right)-Number(left);const move=left||right?digital:dz(a(0));
    // RT/J is the only shooting input. Do not inherit a held trigger across menus, pause, or disconnect.
    const context=menu?'menu':stopped?'stopped':'battle';const fire=down('KeyJ')||b(7);
    if(this.lost||(this.fireContext!==null&&context!==this.fireContext))this.fireBlocked=fire;
    if(context!=='battle'&&fire)this.fireBlocked=true;
    if(!fire)this.fireBlocked=false;
    this.fireContext=context;
    const actions={menuLeft:down('KeyA','ArrowLeft')||b(14)||a(0)<-CONFIG.stickThreshold,menuRight:down('KeyD','ArrowRight')||b(15)||a(0)>CONFIG.stickThreshold,menuUp:down('KeyW','ArrowUp')||b(12)||a(1)<-CONFIG.stickThreshold,menuDown:down('KeyS','ArrowDown')||b(13)||a(1)>CONFIG.stickThreshold,confirm:down('Enter'),rewardAccept:down('Enter')||b(0),rewardCancel:down('Escape')||b(1),jump:down('Space')||b(2)||b(3),drop:down('KeyS','ArrowDown')||a(1)>CONFIG.stickThreshold,eat:down('KeyK')||b(0)||b(1),shoot:context==='battle'&&fire&&!this.fireBlocked,combo:down('KeyL')||b(6),prev:down('KeyQ')||b(4)||a(2)<-CONFIG.stickThreshold,next:down('KeyE')||b(5)||a(2)>CONFIG.stickThreshold,dash:down('ShiftLeft','ShiftRight')||b(10),details:down('Tab')||b(8),pause:down('Escape')||b(9),aimUp:down('KeyW','ArrowUp')||a(3)<-CONFIG.stickThreshold,aimDown:down('KeyS','ArrowDown')||a(3)>CONFIG.stickThreshold,slot1:down('Digit1'),slot2:down('Digit2'),slot3:down('Digit3'),slot4:down('Digit4'),padSlot1:b(12),padSlot2:b(15),padSlot3:b(13),padSlot4:b(14)};
    const raw=new Set();if(pad){pad.buttons.forEach((_,i)=>{if(b(i))raw.add('B'+i)});pad.axes.forEach((v,i)=>{if(Math.abs(v)>CONFIG.stickThreshold)raw.add('AX'+i+(v>0?'+':'-'))});}this.rawEvents=[...raw].filter(x=>!this.previousRaw.has(x));this.previousRaw=raw;this.lastButtons=[...raw];const pressed={};for(const k in actions)pressed[k]=actions[k]&&!this.previous[k];this.previous=actions;this.taps.clear();return{move,actions,pressed,lost:this.lost,rawEvents:this.rawEvents};
  }
  describe(){return `${this.pad?this.pad.id:'未接続'}\nMapping: ${this.pad?.mapping||'—'}\nButtons: ${this.pad?.buttons.length||0} / Axes: ${this.pad?.axes.length||0}\nGamepad: ${this.lastButtons.join(' ')||'—'}\nAxes: ${this.pad?.axes.map(x=>x.toFixed(2)).join(' / ')||'—'}\nKeyboard: ${[...this.keys].join(' ')||'—'}`;}
}
