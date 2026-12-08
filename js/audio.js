'use strict';
// STEP 18.3: audio-only voice management; no game state or timing is changed.
const GameAudio=(()=>{
 const root='assets/audio/';
 const pad=n=>String(n).padStart(2,'0');
 const missing=new Set(), pools=new Map(), last=new Map(), voices=new Map();
 let music=null, track=null, unlocked=false, blocked=false, muted=false;
 let outgoing=null,fadeStart=0,fadeFrame=0,musicGain=1;const FADE_MS=450;
 try{muted=localStorage.getItem('mogumogu.audio.mute')==='1';}catch(_){}
 const defaults={master:1,bgm:.42,se:.55},levels={...defaults};
 const clamp=v=>Math.max(0,Math.min(1,v));
 try{const saved=JSON.parse(localStorage.getItem('mogumogu.audio.levels')||'null');for(const k of Object.keys(defaults))if(typeof saved?.[k]==='number'&&Number.isFinite(saved[k]))levels[k]=clamp(saved[k]);}catch(_){}
 function saveLevels(){try{localStorage.setItem('mogumogu.audio.levels',JSON.stringify(levels));return true;}catch(_){return false;}}
 function updateVolumes(){if(music)volume(music,'bgm',track,musicGain);if(outgoing)volume(outgoing.a,'bgm',outgoing.id,outgoing.gain);for(const [id,pool] of pools)for(const a of pool)volume(a,'se',id);}
 function setLevel(k,v){if(!Object.hasOwn(defaults,k)||!Number.isFinite(v))return false;levels[k]=clamp(v);updateVolumes();return saveLevels();}
 function resetLevels(){Object.assign(levels,defaults);updateVolumes();return saveLevels();}
 function dispose(a){if(!a)return;a.pause();a.removeAttribute('src');a.replaceChildren();a.load();}
 function finishFade(){if(fadeFrame)cancelAnimationFrame(fadeFrame);fadeFrame=0;if(outgoing)dispose(outgoing.a);outgoing=null;musicGain=1;updateVolumes();}
 function fadeTick(now){const p=clamp((now-fadeStart)/FADE_MS);musicGain=p;if(outgoing)outgoing.gain=outgoing.start*(1-p);updateVolumes();if(p<1)fadeFrame=requestAnimationFrame(fadeTick);else finishFade();}
 
 const cooldown={1:65,7:95,9:120,14:90,15:120,16:150,17:150,18:90,20:110};
 // Keep existing per-effect gain and cooldown. Reserve four voices for important cues.
 const MAX_VOICES=12, AMBIENT_LIMIT=8;
 const priority=id=>[23,26,27,28,29,31,32].includes(id)?3:
   [2,3,9,10,11,12,13,19,21,22,24,25,30].includes(id)?2:1;
 function stopVoice(a){a.pause();try{a.currentTime=0;}catch(_){}voices.delete(a);}
 function stopSE(...ids){for(const id of ids)for(const a of pools.get(id)||[])stopVoice(a);}
 function activeVoices(){for(const [a,v] of voices)if(a.ended||(a.paused&&!v.pending))voices.delete(a);return [...voices.entries()];}
 function makeRoom(id){
   const p=priority(id),active=activeVoices();
   if(p===1&&active.filter(([,v])=>v.priority===1).length>=AMBIENT_LIMIT)return false;
   if(active.length<MAX_VOICES)return true;
   const victim=active.filter(([,v])=>v.priority<p).sort((a,b)=>a[1].priority-b[1].priority||a[1].at-b[1].at)[0];
   if(!victim)return false;stopVoice(victim[0]);return true;
 }
 function create(kind,id){
   const key=kind+pad(id),a=new Audio();a.preload='auto';
   // SE01–06 are MP3, SE07–32 are OGG. BGM retains format fallback.
   const exts=kind==='se'?[id<=6?'mp3':'ogg']:['mp3','wav','ogg'];
   for(const ext of exts){const s=document.createElement('source');s.src=root+kind+'/'+key+'.'+ext;a.append(s);}
   a.lastElementChild.addEventListener('error',()=>{missing.add(key);}, {once:true});
   a.addEventListener('error',()=>missing.add(key),{once:true});
   return a;
 }
 function volume(a,kind,id,gain=1){a.volume=muted?0:clamp(levels.master*levels[kind]*gain*(kind==='se'&&[7,14,15,17].includes(id)?.65:1));}
 function play(a){try{const p=a.play();if(p)p.catch(e=>{if(e.name==='NotAllowedError')blocked=true;});}catch(_){} }
 function unlock(){unlocked=true;blocked=false;if(music&&music.paused&&!muted&&!document.hidden&&!missing.has('bgm'+pad(track)))play(music);}
 function bgm(id){
   if(track===id)return;
   if(fadeFrame)cancelAnimationFrame(fadeFrame);fadeFrame=0;
   if(outgoing)dispose(outgoing.a);outgoing=null;
   if(music){if(!music.paused&&unlocked&&!muted&&!document.hidden)outgoing={a:music,id:track,gain:musicGain,start:musicGain};else dispose(music);}
   track=id;music=null;
   if(id!=null&&!missing.has('bgm'+pad(id))){music=create('bgm',id);music.loop=true;musicGain=unlocked&&!muted&&!document.hidden?0:1;volume(music,'bgm',id,musicGain);if(unlocked&&!document.hidden&&!muted)play(music);}
   if(outgoing||music&&musicGain===0){fadeStart=performance.now();fadeFrame=requestAnimationFrame(fadeTick);}else finishFade();
 }
 function se(id){
   if(!unlocked||muted||document.hidden||missing.has('se'+pad(id)))return;
   const now=performance.now();if(now-(last.get(id)??-Infinity)<(cooldown[id]??70))return;
   activeVoices();
   let pool=pools.get(id);if(!pool){pool=[];pools.set(id,pool);}
   let a=pool.find(x=>!voices.has(x)&&(x.paused||x.ended));const count=[7,14,15,20].includes(id)?3:2;
   if(!a&&pool.length>=count)return;
   if(!makeRoom(id))return;
   if(!a){a=create('se',id);pool.push(a);}
   last.set(id,now);volume(a,'se',id);try{a.currentTime=0;}catch(_){}
   const voice={priority:priority(id),at:now,pending:true};voices.set(a,voice);
   try{const p=a.play();if(p)p.then(()=>{if(voices.get(a)===voice)voice.pending=false;},e=>{if(voices.get(a)===voice)voices.delete(a);if(e.name==='NotAllowedError')blocked=true;});else voice.pending=false;}
   catch(_){voices.delete(a);}
 }
 function setMuted(v){muted=v;try{localStorage.setItem('mogumogu.audio.mute',v?'1':'0');}catch(_){}if(v)finishFade();if(music){volume(music,'bgm',track,musicGain);if(v)music.pause();else unlock();}for(const [id,pool] of pools)for(const a of pool){volume(a,'se',id);if(v)stopVoice(a);}paint();}
 function paint(){const b=document.getElementById('audioToggle');if(b){b.textContent=muted?'音声 OFF':'音声 ON';b.setAttribute('aria-pressed',String(!muted));}}
 document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){finishFade();music?.pause();for(const p of pools.values())for(const a of p)stopVoice(a);}else if(unlocked&&!muted&&music&&!blocked&&!missing.has('bgm'+pad(track)))play(music);});
 document.addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('audioToggle');if(b)b.onclick=()=>setMuted(!muted);paint();});
 return {bgm,se,stopSE,unlock,gamepadUnlock(){if(!unlocked)unlock();},setMuted,setLevel,resetLevels,get levels(){return {...levels};},get status(){return {track,unlocked,blocked,muted,missing:[...missing],fading:!!fadeFrame};}};
})();
