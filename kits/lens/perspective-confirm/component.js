/* Original wide-angle visual reconstruction. Silent, no microphone or network access. */
(()=>{'use strict';const C={"kind": "delete", "tag": "braj-lens-perspective-confirm"},clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
const css=`
:host{display:block;width:min(100%,600px);font:16px Archivo,Arial,sans-serif;color:#e5e0eb}:host *{box-sizing:border-box}button,input,textarea{font:inherit}button{cursor:pointer}
.stage{position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;display:grid;place-items:center;background:transparent;perspective:650px}
.stage::before{content:'';position:absolute;inset:-25%;background:radial-gradient(circle at 50% 50%,#fa7f7250,transparent 30%);opacity:0;transition:opacity .6s ease;pointer-events:none}
.stage.engaged::before{opacity:1}.world{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:32px;transform:perspective(650px) translateZ(0) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transform-style:preserve-3d;transition:transform .48s cubic-bezier(.15,.8,.2,1.2);width:90%;min-height:240px}
.stage.engaged .world{transform:perspective(480px) translateZ(115px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));}
.label,.status{font-size:19px;color:#bcb6ca;text-align:center;font-weight:500;line-height:1.2}.status{min-height:23px}.status strong{color:#f4e4ef}
button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #ffd6c7;outline-offset:8px}
.toggle{width:186px;height:82px;border:5px solid #e5dfe7;border-radius:50px;background:#3c3447;position:relative;box-shadow:0 8px 22px #0009,inset 0 0 0 2px #9c89a4,0 0 1px 2px #121721;transition:background .28s,box-shadow .3s}
.toggle::after{content:'';position:absolute;left:3px;top:3px;width:66px;height:66px;border-radius:50%;background:radial-gradient(circle at 29% 24%,#fff,#e5dfed 65%,#aea7c8);border:2px solid #a099b0;box-shadow:0 3px 3px #2226;transition:left .42s cubic-bezier(.18,1,.3,1.35),transform .25s}
.toggle[aria-checked=true]{background:linear-gradient(145deg,#ffb098,#f36e62 65%,#e9666b);box-shadow:0 0 25px #ff7767a8,inset 0 0 8px #fff5,0 9px 20px #0009}
.toggle[aria-checked=true]::after{left:calc(100% - 69px)}.toggle:active::after{transform:scaleX(1.13)}
.box{width:80px;height:80px;border:5px solid #e6dfe8;border-radius:17px;background:#45394d;box-shadow:0 9px 17px #0008,inset 0 0 0 2px #a293af;display:grid;place-items:center;position:relative;transition:background .25s}
.box[aria-checked=true]{background:linear-gradient(145deg,#ffb5a5,#f36d69);box-shadow:0 0 22px #ff827d78}
.box span{width:64px;height:36px;border-left:13px solid #f2efff;border-bottom:13px solid #f2efff;transform:rotate(-45deg) translate(7px,-3px) scale(.2);opacity:0;filter:drop-shadow(2px 4px 1px #4b3d59);transition:transform .4s cubic-bezier(.15,.9,.26,1.4),opacity .16s}
.box[aria-checked=true] span{transform:rotate(-45deg) translate(7px,-3px) scale(1.15);opacity:1}
.rail{width:min(90%,330px);height:27px;background:#3e354a;border:3px solid #d1c8df;border-radius:30px;box-shadow:0 4px 12px #0008;position:relative}
.rail .fill{height:100%;width:calc(var(--v)*1%);border-radius:30px;background:linear-gradient(90deg,#d66268,#ffad9c);box-shadow:0 0 16px #ff756f}
.rail .thumb{position:absolute;left:calc(var(--v)*1%);top:50%;width:42px;height:42px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 28% 22%,#fff,#d8d2e5 65%,#aaa2be);border:2px solid #b9aeca;box-shadow:0 5px 12px #0006}
.rail input{position:absolute;inset:-14px 0;width:100%;height:56px;opacity:0;cursor:ew-resize;margin:0}
.action{position:relative;min-width:155px;padding:12px 25px;border-radius:10px;border:5px solid #e8e1e9;font-weight:900;font-size:32px;letter-spacing:.05em;background:linear-gradient(#efedf5,#c6bad5);color:#160f20;text-shadow:0 1px #fff;box-shadow:0 6px 0 #5f526a,0 10px 6px #0009,inset 0 0 0 3px #86768d;transition:transform .18s,box-shadow .18s,background .22s}
.action:active{transform:translateY(4px);box-shadow:0 2px 0 #5f526a,0 5px 5px #0008,inset 0 0 0 3px #76677f}
.action.delete{background:linear-gradient(#ff9f91,#de5d58);border-color:#f37d74;box-shadow:0 6px 0 #7c2c3a,0 10px 18px #0008;color:#fff1ef;text-shadow:1px 2px #5d384b;overflow:hidden}.action.delete::before{content:'';position:absolute;inset:0;width:calc(var(--hold,0)*1%);background:#ffdc9450;pointer-events:none}
.loader{height:120px;width:210px;border-radius:50%;transform:rotateX(38deg);border:9px solid #e4ddea;position:relative;box-shadow:0 18px 15px #0008,inset 0 2px 3px #9690a5}
.loader::before{content:'';width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#d6d0e2);position:absolute;top:-17px;left:calc(50% - 18px);transform-origin:50% 68px;animation:loop 1.6s linear infinite;box-shadow:0 0 24px 7px #fb7b6b}
.loader.paused::before{animation-play-state:paused}@keyframes loop{to{transform:rotate(360deg)}}
.loader-hit{border:0;background:none;padding:0;height:135px;display:grid;place-items:center}
.password{position:relative;width:300px;height:76px;border:5px solid #e1dce8;border-radius:50px;background:#44384f;box-shadow:0 6px 18px #0009;display:flex;align-items:center;gap:8px;padding:10px}
.password input{width:100%;min-width:0;color:#f6efff;background:none;border:none;outline:0;letter-spacing:8px;font-size:25px;padding-left:9px}.password button{flex:0 0 48px;height:48px;border:3px solid #e9e1ed;border-radius:50%;background:#211b35;color:#f1deeb;font-size:25px}
.face{width:126px;height:126px;border-radius:50%;background:radial-gradient(circle at 33% 22%,#fff,#ddd7e9 61%,#aaa4bd);border:7px solid #eae2eb;box-shadow:0 0 0 6px #51465f,0 9px 24px #000b;position:relative;display:grid;place-items:center}
.face::before{content:'•  •';position:absolute;top:34%;font-size:31px;letter-spacing:7px;color:#292138;animation:blink 4s infinite}
.face::after{content:'⌣';position:absolute;top:45%;font-size:39px;color:#493d53}
.face .blush{position:absolute;top:55%;height:12px;left:18px;right:18px;border-radius:8px;background:radial-gradient(circle at 10% 50%,#f49c9a,transparent 30%),radial-gradient(circle at 90% 50%,#f49c9a,transparent 30%)}
.face.working{box-shadow:0 0 0 6px #614862,0 0 20px #ff9383,0 9px 24px #000a}
@keyframes blink{0%,43%,48%,100%{transform:scaleY(1)}45%{transform:scaleY(.15)}}
.chat{width:220px;height:76px;background:linear-gradient(#ffae99,#ec786e);border:5px solid #e4ddea;border-radius:50px;box-shadow:0 0 28px #ff816c70,0 8px 15px #0009;display:flex;gap:8px;align-items:center;justify-content:center;position:relative}
.chat::before{content:'';position:absolute;bottom:-13px;left:17px;width:20px;height:17px;background:#e78979;clip-path:polygon(0 0,100% 0,0 100%)}
.chat .ball{width:49px;height:49px;background:radial-gradient(circle at 30% 24%,#fff,#dad4e8);border:2px solid #a59cb1;border-radius:50%;font-size:17px;display:grid;place-items:center;color:#302b3f;animation:bounce .95s ease-in-out infinite alternate}.chat .ball:nth-child(2){animation-delay:.2s}.chat .ball:nth-child(3){width:34px;height:34px;animation-delay:.4s}
@keyframes bounce{to{transform:translateY(-11px) scale(1.08)}}
.chat.still .ball{animation:none}
.talk{width:115px;height:115px;border-radius:50%;background:radial-gradient(circle at 27% 20%,#fff,#dbd2e7 61%,#aaa0bd);border:5px solid #eee5f4;box-shadow:0 6px 0 #4c425c,0 10px 17px #0009;font-size:49px;color:#322940}
.talk.active{background:radial-gradient(circle at 28% 20%,#ffd0b7,#ef7e73 61%,#a84b59);box-shadow:0 0 30px #ff887a}
.wavebar{height:28px;display:flex;align-items:center;gap:5px;opacity:.35}.wavebar i{width:5px;background:#e18a86;border-radius:5px;height:8px}.wavebar.active{opacity:1}.wavebar.active i{animation:wave .4s infinite alternate}.wavebar i:nth-child(2n){animation-delay:.16s}.wavebar i:nth-child(3n){animation-delay:.24s}@keyframes wave{to{height:28px}}
.send{width:131px;height:86px;border:5px solid #e3dbe8;border-radius:16px;background:linear-gradient(#ece7f0,#b7adc8);box-shadow:0 7px 0 #4d415a,0 10px 18px #0008;display:grid;place-items:center;color:#20182f}.send svg{width:61px;height:61px;filter:drop-shadow(1px 2px #8586a1);transition:transform .45s cubic-bezier(.12,.9,.2,1.3)}.send.sent{background:linear-gradient(#ffc0a6,#ed7e6f)}.send.sent svg{transform:translate(23px,-24px) scale(1.32) rotate(-10deg)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;transition-duration:.001ms!important}.stage.engaged .world{transform:none}}
`;
class LensControl extends HTMLElement{
constructor(){super();this.attachShadow({mode:'open'});this.onState=false;this.v=35;this.holding=false;this.progress=0;this.done=false;this.added=false;this.paused=false;this.state=0;this.typing=true;this.sent=false;this.secs=0;this.revealed=false;this.password='sample';this.timer=0;this.prev=0}
connectedCallback(){if(!this.shadowRoot.querySelector('.stage'))this.render()}
disconnectedCallback(){cancelAnimationFrame(this.timer)}
get value(){return C.kind==='slider'?this.v:this.onState}
set value(n){this.v=clamp(Number(n));this.render()}
emit(){this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,done:this.done,added:this.added,paused:this.paused,state:this.state,sent:this.sent}}));}
engage(){const stage=this.shadowRoot.querySelector('.stage');stage?.classList.add('engaged');clearTimeout(this.zoom);this.zoom=setTimeout(()=>stage?.classList.remove('engaged'),500)}
render(){const k=C.kind,s=this.shadowRoot;let h='';
if(k==='toggle')h='<div class="label">Airplane mode</div><button class="toggle" role="switch" aria-label="Airplane mode" aria-checked="'+this.onState+'"></button><div class="status">'+(this.onState?'On':'Off')+'</div>';
if(k==='checkbox')h='<button class="box" role="checkbox" aria-label="Remember me" aria-checked="'+this.onState+'"><span></span></button><div class="label">Remember me</div>';
if(k==='slider')h='<div class="label"><span>Volume</span> <output>'+this.v+'</output></div><div class="rail" style="--v:'+this.v+'"><div class="fill"></div><span class="thumb"></span><input type="range" min="0" max="100" value="'+this.v+'" aria-label="Volume"></div>';
if(k==='delete')h='<div class="label">draft-demo.psd</div><button class="action delete" aria-label="Hold to delete preview" style="--hold:'+this.progress+'">'+(this.done?'DONE':'DELETE')+'</button><div class="status">'+(this.done?'Deleted in demo. Press to reset.':'Hold to delete')+'</div>';
if(k==='buy')h='<div class="label">One demo ticket</div><button class="action buy" aria-pressed="'+this.added+'" aria-label="Toggle local demo ticket">'+(this.added?'ADDED':'BUY')+'</button><div class="status">'+(this.added?'Added to demo':'$12')+'</div>';
if(k==='loader')h='<button class="loader-hit" aria-label="'+(this.paused?'Resume':'Pause')+' loader"><div class="loader '+(this.paused?'paused':'')+'"></div></button><div class="status">'+(this.paused?'Paused':'Loading')+'</div>';
if(k==='password')h='<div class="label">Password</div><div class="password"><input aria-label="Demo password" type="'+(this.revealed?'text':'password')+'" value="'+this.password.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'"><button aria-label="Hold to reveal">◉</button></div><div class="status">Hold to peek</div>';
if(k==='agent')h='<button class="face '+(this.state===1?'working':'')+'" aria-label="Change agent state"><i class="blush"></i></button><div class="status">'+['Ready','Thinking','Working','Done'][this.state]+'</div>';
if(k==='typing')h='<button class="chat '+(!this.typing?'still':'')+'" aria-label="Toggle typing indicator"><span class="ball">•ᴗ•</span><span class="ball">•ᴗ•</span><span class="ball">•ᴗ•</span></button><div class="status">'+(this.typing?'Typing…':'Idle')+'</div>';
if(k==='talk')h='<button class="talk '+(this.holding?'active':'')+'" aria-label="Hold to talk, silent visual demo">●</button><div class="wavebar '+(this.holding?'active':'')+'">'+Array.from({length:9},()=>'<i></i>').join('')+'</div><div class="status">'+(this.holding?'Visual signal active':'Hold to talk · silent')+'</div>';
if(k==='send')h='<button class="send '+(this.sent?'sent':'')+'" aria-label="Send local demo"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M6 34L73 7 55 72 37 49 20 61 22 43Z" fill="#f7f2ff" stroke="#554660" stroke-width="4"/><path d="M22 43L73 7 37 49" fill="none" stroke="#554660" stroke-width="4"/></svg></button><div class="status">'+(this.sent?'Sent in demo':'Send')+'</div>';
s.innerHTML='<style>'+css+'</style><div class="stage"><div class="world">'+h+'</div><output class="sr" aria-live="polite"></output></div>';const stage=s.querySelector('.stage'),world=s.querySelector('.world'),button=s.querySelector('button');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){stage.onpointermove=e=>{const r=stage.getBoundingClientRect();world.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-10+'deg');world.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg')};stage.onpointerleave=()=>{world.style.setProperty('--rx','0deg');world.style.setProperty('--ry','0deg')}}
if(k==='toggle'||k==='checkbox'){button.onclick=()=>{this.onState=!this.onState;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='slider'){const i=s.querySelector('input'),r=s.querySelector('.rail');i.oninput=()=>{this.v=Number(i.value);r.style.setProperty('--v',this.v);s.querySelector('output').textContent=this.v;this.engage();this.emit()}}
if(k==='buy'){button.onclick=()=>{this.added=!this.added;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='loader'){button.onclick=()=>{this.paused=!this.paused;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='agent'){button.onclick=()=>{this.state=(this.state+1)%4;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='typing'){button.onclick=()=>{this.typing=!this.typing;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='send'){button.onclick=()=>{this.sent=!this.sent;this.render();this.shadowRoot.querySelector('button').focus();this.engage();this.emit()}}
if(k==='password'){const i=s.querySelector('input');i.oninput=()=>{this.password=i.value};const reveal=()=>{i.type='text';this.engage()};const hide=()=>{i.type='password'};button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);reveal()};button.onpointerup=hide;button.onpointercancel=hide;button.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();reveal()}};button.onkeyup=hide;button.onblur=hide;}
if(k==='delete'||k==='talk'){const start=()=>{if(k==='delete'&&this.done){this.done=false;this.progress=0;this.render();return}if(this.holding)return;this.holding=true;this.prev=performance.now();this.engage();if(k==='talk'){stage.classList.add('engaged');button.classList.add('active');s.querySelector('.wavebar').classList.add('active');s.querySelector('.status').textContent='Visual signal active'}else{const step=now=>{if(!this.holding)return;this.progress=clamp((now-this.prev)/12);button.style.setProperty('--hold',this.progress);if(this.progress===100){this.holding=false;this.done=true;this.render();this.engage();this.emit();return}this.timer=requestAnimationFrame(step)};this.timer=requestAnimationFrame(step)}};const stop=()=>{if(!this.holding)return;this.holding=false;this.progress=0;cancelAnimationFrame(this.timer);if(k==='talk'){button.classList.remove('active');s.querySelector('.wavebar').classList.remove('active');s.querySelector('.status').textContent='Hold to talk · silent'}else button.style.setProperty('--hold',0);this.emit()};button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);start()};button.onpointerup=stop;button.onpointercancel=stop;button.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)start()}};button.onkeyup=stop;button.onblur=stop;}
}
}
if(!customElements.get(C.tag))customElements.define(C.tag,LensControl);
})();
