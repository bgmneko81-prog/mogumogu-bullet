'use strict';
const BIND_ACTIONS=[['left','左移動'],['right','右移動'],['jump','ジャンプ'],['eat','食べる'],['shoot','射撃 / チャージ'],['combo','合成弾'],['aimUp','上照準'],['aimDown','下照準'],['drop','足場から降りる（＋ジャンプ）'],['prev','前の種'],['next','次の種'],['slot1','種枠 1'],['slot2','種枠 2'],['slot3','種枠 3'],['slot4','種枠 4'],['dash','ダッシュ'],['pause','ポーズ'],['details','入力モニター']];
const BIND_PRESETS=['標準型','アクション型','クラシック型'];
const STICK_STORAGE='mogumogu-bullet-stick-v1';
const STICK_PROFILES=[{name:'繊細',deadzone:.20,curve:1.65},{name:'標準',deadzone:.14,curve:1.30},{name:'敏感',deadzone:.09,curve:1.0}];
const BIND_STORAGE='mogumogu-bullet-keyconfig-v1';
function bindingPreset(device,index=0){const keyboard={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space'],eat:['KeyK'],shoot:['KeyJ'],combo:['KeyL'],aimUp:['KeyW','ArrowUp'],aimDown:['KeyS','ArrowDown'],drop:['KeyS','ArrowDown'],prev:['KeyQ'],next:['KeyE'],slot1:['Digit1'],slot2:['Digit2'],slot3:['Digit3'],slot4:['Digit4'],dash:['ShiftLeft','ShiftRight'],pause:['Escape'],details:['Tab']};const pad={left:['AX0-'],right:['AX0+'],jump:['B2','B3'],eat:['B0','B1'],shoot:['B7'],combo:['B6'],aimUp:['AX3-'],aimDown:['AX3+'],drop:['AX1+'],prev:['B4','AX2-'],next:['B5','AX2+'],slot1:['B12'],slot2:['B15'],slot3:['B13'],slot4:['B14'],dash:['B10'],pause:['B9'],details:['B8']};if(device==='keyboard'){if(index===1)Object.assign(keyboard,{left:['KeyA'],right:['KeyD'],aimUp:['KeyW'],aimDown:['KeyS'],drop:['KeyS'],shoot:['KeyF'],eat:['KeyE'],combo:['KeyR'],next:['KeyT']});if(index===2)Object.assign(keyboard,{left:['ArrowLeft'],right:['ArrowRight'],aimUp:['ArrowUp'],aimDown:['ArrowDown'],drop:['ArrowDown'],shoot:['KeyZ'],eat:['KeyX'],combo:['KeyC'],prev:['KeyA'],next:['KeyS']});return keyboard;}if(index===1)Object.assign(pad,{jump:['B0'],eat:['B2','B3'],dash:['B1','B10']});if(index===2)Object.assign(pad,{jump:['B0'],eat:['B1','B2'],dash:['B3','B10'],shoot:['B5'],combo:['B4'],prev:['B6','AX2-'],next:['B7','AX2+']});return pad;}
function validBinding(device,code){return typeof code==='string'&&(device==='keyboard'?/^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Arrow(?:Left|Right|Up|Down)|Space|Enter|Escape|Tab|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote|Intl(?:Ro|Yen))$/.test(code):/^(B(?:[0-9]|[1-9][0-9])|AX[0-9][+-])$/.test(code));}
function identifyPad(pad){const id=String(pad?.id||'');if(/nintendo|switch|joy[- ]?con|057e|\bpro controller\b/i.test(id))return 'switch';if(/dualsense|dualshock|playstation|sony|054c/i.test(id))return 'ps';if(/xbox|xinput|microsoft|045e/i.test(id))return 'xbox';return null;}
function bindingName(device,code,style='xbox'){if(!code)return '—';if(device==='keyboard')return ({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',ShiftLeft:'左Shift',ShiftRight:'右Shift',ControlLeft:'左Ctrl',ControlRight:'右Ctrl',AltLeft:'左Alt',AltRight:'右Alt',Escape:'Esc',Space:'Space'}[code]||code.replace(/^Key|^Digit/,''));const xbox=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','↑','↓','←','→','Home'];const play=['×','○','□','△','L1','R1','L2','R2','SHARE/CREATE','OPTIONS','L3','R3','↑','↓','←','→','PS'];const nintendo=['B','A','Y','X','L','R','ZL','ZR','−','＋','Lスティック押込','Rスティック押込','↑','↓','←','→','HOME','キャプチャー'];if(code[0]==='B')return (style==='switch'?nintendo:style==='ps'||style===true?play:xbox)[Number(code.slice(1))]||'Button '+code.slice(1);return ({'AX0-':'左スティック←','AX0+':'左スティック→','AX1-':'左スティック↑','AX1+':'左スティック↓','AX2-':'右スティック←','AX2+':'右スティック→','AX3-':'右スティック↑','AX3+':'右スティック↓'}[code]||code);}
class Input {
  constructor(){this.keys=new Set();this.taps=new Set();this.previous={};this.padIndex=null;this.pad=null;this.padWasConnected=false;this.device='KEYBOARD';this.lastButtons=[];this.rawEvents=[];this.previousRaw=new Set();this.lost=false;this.fireBlocked=false;this.fireContext=null;this.rewardMenu=false;this.preferredPadStyle='auto';this.detectedPadStyle='xbox';
    this.bindings={keyboard:bindingPreset('keyboard'),pad:bindingPreset('pad')};this.stickProfile=1;this.axisHeld=new Set();this.menuDir=null;this.menuHold=0;this.menuNext=.30;this.lastStickPad=null;try{const s=JSON.parse(localStorage.getItem(STICK_STORAGE)||'null');if([0,1,2].includes(s?.profile))this.stickProfile=s.profile;}catch(_){}this.configuring=false;this.captureKey=null;this.captureArmed=false;try{const saved=JSON.parse(localStorage.getItem(BIND_STORAGE)||'null');for(const d of ['keyboard','pad'])for(const [id] of BIND_ACTIONS){const v=saved?.[d]?.[id];if(Array.isArray(v)&&v.length>=1&&v.length<=2&&v.every(c=>validBinding(d,c)))this.bindings[d][id]=[...new Set(v)];}}catch(_){}
    this.known=new Set(['Enter','KeyA','KeyD','ArrowLeft','ArrowRight','Space','KeyS','KeyW','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL','KeyQ','KeyE','Digit1','Digit2','Digit3','Digit4','ShiftLeft','ShiftRight','Escape','Tab']);
    window.addEventListener('keydown',e=>{if(this.configuring&&this.captureArmed&&!e.repeat){e.preventDefault();this.captureKey=e.code;}if(!this.configuring&&!this.rewardMenu&&(e.target instanceof HTMLButtonElement)&&['Space','Enter','Tab'].includes(e.code))return;if(this.known.has(e.code)||validBinding('keyboard',e.code)||this.configuring){if((this.configuring&&this.captureArmed)||e.code!=='Tab'||document.activeElement===document.getElementById('game'))e.preventDefault();if(!e.repeat)this.taps.add(e.code);this.keys.add(e.code);this.device='KEYBOARD';}});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>{this.keys.clear();this.taps.clear()});
  }
  saveStick(){if(this.saveAll)return this.saveAll();try{localStorage.setItem(STICK_STORAGE,JSON.stringify({profile:this.stickProfile,aim:"legacy"}));return true;}catch(_){return false;}}
  saveBindings(){if(this.saveAll)return this.saveAll();try{localStorage.setItem(BIND_STORAGE,JSON.stringify(this.bindings));return true;}catch(_){return false;}}
  resetBindings(device,index){this.bindings[device]=bindingPreset(device,index);return this.saveBindings();}
  labels(device,id,style='xbox'){return this.bindings[device][id].map(c=>bindingName(device,c,style)).join(' / ')||'未設定';}
  // Read all visible controllers every frame, including after reconnect or a focus change.
  readPads(){
    try {const pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);this.padReadError='';return pads;}
    catch(e){this.padReadError=e?.name||'Gamepad API error';return [];}
  }
  choosePad(pads){
    const prior=this.padSamples||new Map(),next=new Map();
    let current=pads.find(p=>p.index===this.padIndex&&p.id===this.pad?.id);
    const changes=new Map();
    for(const p of pads){
      const key=p.index+':'+p.id,prev=prior.get(key);
      const buttons=Array.from(p.buttons||[],b=>!!b&&(b.pressed||b.value>.5));
      const axes=Array.from(p.axes||[],a=>Number.isFinite(a)?a:0);
      next.set(key,{buttons,axes});
      const buttonEdge=buttons.some((b,k)=>b&&!prev?.buttons[k]);
      const stickMotion=!!prev&&axes.slice(0,4).some((v,k)=>Math.abs(v)>.36&&Math.abs(v-(prev.axes[k]||0))>.18);
      changes.set(p,buttonEdge?2:stickMotion?1:0);
    }
    this.padSamples=next;
    // A newly pressed button on a different controller can take over from an idle device.
    const fresh=pads.filter(p=>changes.get(p)>0).sort((a,b)=>changes.get(b)-changes.get(a));
    if(fresh.length&&(!current||changes.get(fresh[0])>changes.get(current)))current=fresh[0];
    return current||pads.find(p=>Array.from(p.buttons||[]).some(b=>b?.pressed||b?.value>.5))||pads[0]||null;
  }
  poll(menu=false,dt=0,chargeUnlocked=false,stopped=false){
    const pads=this.readPads(),oldPad=this.pad,pad=this.choosePad(pads);
    const changed=!!oldPad&&(!pad||oldPad.index!==pad.index||oldPad.id!==pad.id);
    this.lost=!!oldPad&&!pads.some(p=>p.index===oldPad.index&&p.id===oldPad.id);
    if(changed){this.previousRaw.clear();this.axisHeld.clear();this.menuDir=null;this.menuHold=0;this.menuNext=.30;}
    this.pad=pad;this.padIndex=pad?.index??null;this.padWasConnected=!!pad;
    if(!pad&&this.device==='GAMEPAD')this.device='KEYBOARD';
    const detected=identifyPad(pad);
    this.detectedPadStyle=detected||'xbox';
    // Known physical controller takes precedence over a manually chosen display style.
    const switchMenu=(detected||(this.preferredPadStyle==='auto'?'xbox':this.preferredPadStyle))==='switch';
    const down=(...k)=>k.some(v=>this.keys.has(v)||this.taps.has(v));const b=(i)=>!!pad?.buttons?.[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>(i===6||i===7?CONFIG.triggerThreshold:0.5));const a=(i)=>Number.isFinite(pad?.axes?.[i])?pad.axes[i]:0;const settings=STICK_PROFILES[this.stickProfile];const dz=v=>Math.abs(v)>settings.deadzone?Math.sign(v)*Math.pow(Math.min(1,(Math.abs(v)-settings.deadzone)/(1-settings.deadzone)),settings.curve):0;
    const padKey=pad?pad.index+':'+pad.id:null;if(this.lastStickPad!==padKey){this.axisHeld.clear();this.menuDir=null;this.lastStickPad=padKey;}
    for(let i=0;i<(pad?.axes.length||0);i++)for(const sign of [-1,1]){const c='AX'+i+(sign>0?'+':'-');if(a(i)*sign>=(this.axisHeld.has(c)?.32:.48))this.axisHeld.add(c);else this.axisHeld.delete(c);}
    const navMode=menu||stopped;const context=menu?'menu':stopped?'stopped':'battle';
    // Menu navigation is independent of combat stick sensitivity.
    const x=a(0),y=a(1),m=Math.max(Math.abs(x),Math.abs(y));let direction=this.menuDir;
    const dominant=Math.abs(x)>=Math.abs(y)?(x<0?'Left':'Right'):(y<0?'Up':'Down');
    if(!navMode||m<.23)direction=null;
    else if(!direction)direction=m>=.36?dominant:null;
    else if(direction!==dominant){const old={Left:-x,Right:x,Up:-y,Down:y}[direction];if(old<.23||m>old+.13)direction=m>=.36?dominant:null;}
    let repeatDir=null;
    if(direction!==this.menuDir||!navMode){this.menuHold=0;this.menuNext=.30;}
    else if(direction){this.menuHold+=dt;if(this.menuHold>=this.menuNext){repeatDir=direction;this.menuNext=this.menuHold+(this.menuHold>=1.15?.09:.135);}}
    this.menuDir=direction;
    if(pad&&(pad.buttons.some((_,i)=>b(i))||pad.axes.some(v=>Math.abs(v)>Math.max(.18,settings.deadzone))))this.device='GAMEPAD';
    const strength=code=>code.startsWith('B')?Number(b(Number(code.slice(1)))):code.startsWith('AX')?Math.max(0,dz(a(Number(code.slice(2,-1))))*(code.endsWith('+')?1:-1)):0;
    const active=id=>down(...this.bindings.keyboard[id])||this.bindings.pad[id].some(c=>{if(!c.startsWith('AX'))return strength(c)>0;if(id==='drop'&&c==='AX1+'&&Math.abs(a(0))>a(1)*1.15)return false;if(((id==='prev'&&c==='AX2-')||(id==='next'&&c==='AX2+')||(id==='aimUp'&&c==='AX3-')||(id==='aimDown'&&c==='AX3+'))){if(c.startsWith('AX2')&&Math.abs(a(2))<Math.abs(a(3)))return false;if(c.startsWith('AX3')&&Math.abs(a(3))<=Math.abs(a(2)))return false;}return this.axisHeld.has(c);});
    const magnitude=id=>Math.max(Number(down(...this.bindings.keyboard[id])),0,...this.bindings.pad[id].map(strength));const move=magnitude('right')-magnitude('left');
    // RT/J is the only shooting input. Do not inherit a held trigger across menus, pause, or disconnect.
    const fire=active('shoot');
    if(changed||this.lost||(this.fireContext!==null&&context!==this.fireContext))this.fireBlocked=fire;
    if(context!=='battle'&&fire)this.fireBlocked=true;
    if(!fire)this.fireBlocked=false;
    this.fireContext=context;
    const actions={menuLeft:down('KeyA','ArrowLeft')||b(14)||direction==='Left',menuRight:down('KeyD','ArrowRight')||b(15)||direction==='Right',menuUp:down('KeyW','ArrowUp')||b(12)||direction==='Up',menuDown:down('KeyS','ArrowDown')||b(13)||direction==='Down',confirm:down('Enter'),rewardAccept:down('Enter')||b(switchMenu?1:0),rewardCancel:down('Escape')||b(switchMenu?0:1),jump:active('jump'),drop:active('drop'),eat:active('eat'),shoot:context==='battle'&&fire&&!this.fireBlocked,combo:active('combo'),prev:active('prev'),next:active('next'),dash:active('dash'),details:context==='battle'&&active('details'),pause:down('Escape')||(context==='menu'?b(9):active('pause')||(context==='stopped'&&b(9))),aimUp:active('aimUp'),aimDown:active('aimDown'),slot1:down(...this.bindings.keyboard.slot1),slot2:down(...this.bindings.keyboard.slot2),slot3:down(...this.bindings.keyboard.slot3),slot4:down(...this.bindings.keyboard.slot4),padSlot1:active('slot1')&&!down(...this.bindings.keyboard.slot1),padSlot2:active('slot2')&&!down(...this.bindings.keyboard.slot2),padSlot3:active('slot3')&&!down(...this.bindings.keyboard.slot3),padSlot4:active('slot4')&&!down(...this.bindings.keyboard.slot4)};
    const raw=new Set();if(pad){pad.buttons.forEach((_,i)=>{if(b(i))raw.add('B'+i)});pad.axes.forEach((v,i)=>{if(Math.abs(v)>CONFIG.stickThreshold)raw.add('AX'+i+(v>0?'+':'-'))});}this.rawEvents=[...raw].filter(x=>!this.previousRaw.has(x));this.previousRaw=raw;this.lastButtons=[...raw];const pressed={};for(const k in actions)pressed[k]=actions[k]&&!this.previous[k];if(repeatDir)pressed['menu'+repeatDir]=true;this.previous=actions;this.taps.clear();return{move,actions,pressed,lost:this.lost,rawEvents:this.rawEvents};
  }
  describe(){return `${this.pad?this.pad.id:'未接続'}\nMapping: ${this.pad?.mapping||'—'}\nButtons: ${this.pad?.buttons.length||0} / Axes: ${this.pad?.axes.length||0}\nGamepad: ${this.lastButtons.join(' ')||'—'}\nAxes: ${this.pad?.axes.map(x=>x.toFixed(2)).join(' / ')||'—'}\nKeyboard: ${[...this.keys].join(' ')||'—'}`;}
}
