/* Independent material and motion study; all actions are local and silent. */
(()=>{ 'use strict';
const C={"kind": "recorder", "tag": "braj-object-pocket-recorder"};
const css=`
:host{display:block;width:min(100%,550px);color:#302e29;font:500 15px Arial,sans-serif}
*{box-sizing:border-box}button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.stage{height:400px;display:grid;place-items:center;position:relative;perspective:800px;isolation:isolate}
.stage:before{content:"";position:absolute;width:88%;height:28%;top:66%;border-radius:50%;background:radial-gradient(ellipse,#55412a50,transparent 68%);filter:blur(18px);z-index:-1}
.status{text-align:center;font-size:12px;letter-spacing:.13em;text-transform:uppercase;color:#6f6153;min-height:26px}
.object{position:relative;transition:transform .3s cubic-bezier(.2,.8,.2,1);border:none;isolation:isolate}
.object:focus-visible{outline:3px solid #664b30;outline-offset:8px}
.object:hover{transform:translateY(-4px) rotateX(2deg)}
.object:active{transform:translateY(2px) scale(.985)}
.metal{background:repeating-linear-gradient(0deg,#ffffff13 0 1px,transparent 1px 3px),linear-gradient(143deg,#fdfdf5,#a1a5a6 38%,#d6d9d7 52%,#83868c 85%,#f0f1e8);box-shadow:inset 0 1px 2px white,inset 0 -4px 8px #25252955,0 15px 25px #43392a30}
.recorder{width:308px;height:193px;border:1px solid #757879;border-radius:16px;padding:14px 16px;transform:rotate(-5deg);text-align:left}
.recorder:hover{transform:rotate(-2deg) translateY(-4px)}
.rec-label{font:800 12px Arial;letter-spacing:.3em;color:#33373b}
.tape-window{margin-top:15px;background:linear-gradient(35deg,#191d20,#41454b);height:104px;border-radius:6px;border:4px ridge #a0a49e;display:flex;justify-content:space-around;align-items:center;box-shadow:inset 0 0 10px black}
.reel{width:70px;height:70px;border-radius:50%;background:repeating-conic-gradient(#586266 0 28deg,#21272a 28deg 33deg);border:6px solid #879198;box-shadow:0 0 0 2px #111, inset 0 0 0 6px #363839;position:relative}
.reel:after{content:"";position:absolute;inset:22px;background:#c1c3b3;border-radius:50%;box-shadow:0 0 0 4px #101315}
.recorder.active .reel{animation:turn 1.7s linear infinite}
.rec-bottom{display:flex;justify-content:space-between;color:#292c2c;margin-top:9px;font-weight:bold;font-size:10px}.rec-bottom span:last-child{letter-spacing:.2em}
.camera{width:288px;height:205px;border-radius:20px 20px 11px 11px;background:repeating-linear-gradient(0deg,#fff4 0 1px,transparent 1px 3px),linear-gradient(#f7f6ed,#dedbd1);border:1px solid #c3bfb4;box-shadow:inset 0 2px 3px #fff,0 15px 25px #63563d50}
.camera-top{height:68px;border-bottom:2px solid #c0b9a9;display:flex;align-items:center;justify-content:space-between;padding:15px 18px}
.camera-top i{width:36px;height:24px;border-radius:4px;background:linear-gradient(130deg,#101619,#3c6a74);border:4px solid #6e7170}
.camera-top b{font-size:10px;letter-spacing:.22em;color:#aaa18f}
.camera-top em{width:27px;height:27px;background:radial-gradient(circle at 40% 35%,#ffe3a1,#b27b37);border-radius:50%;box-shadow:0 1px 3px #705320;font-style:normal}
.lens{position:absolute;left:50%;top:83px;transform:translateX(-50%);border:8px double #848885;border-radius:50%;width:90px;height:90px;background:radial-gradient(circle at 40% 38%,#75c1cb,#203741 20%,#111 23%,#46616a 36%,#0e1515 43%,#252b2f 62%,#111 75%);box-shadow:0 5px 8px #3c3c3a}
.camera-slot{position:absolute;bottom:7px;left:25px;right:25px;height:7px;background:#292722;box-shadow:0 1px 2px #fff;z-index:2}
.print{position:absolute;width:180px;height:180px;background:#fff8e8;padding:11px 11px 29px;border:1px solid #d8cbb0;left:54px;top:16px;opacity:0;transform:translateY(60px);transition:transform .95s cubic-bezier(.17,.73,.2,1),opacity .38s;z-index:-1;box-shadow:0 14px 30px #302a2450}
.print div{width:100%;height:100%;background:linear-gradient(153deg,transparent 41%,#274b44 42% 55%,transparent 56%),linear-gradient(24deg,#22353b 0 32%,transparent 33%),radial-gradient(circle at 75% 27%,#f2cb7d 0 9%,transparent 9.5%),linear-gradient(#72969c,#eecb9f 70%,#688a7e)}
.camera.active .print{transform:translateY(172px) rotate(3deg);opacity:1}
.disc-case{width:263px;height:242px;border:1px solid #82a8c0;border-radius:10px;background:linear-gradient(145deg,#a2d7f75e,#2874a94d);box-shadow:inset 0 2px 3px #fff,4px 7px 0 #387b9a44,0 19px 30px #3b587147;transform:rotate(-8deg);overflow:hidden}
.disc-case:hover{transform:rotate(-5deg) translateY(-4px)}
.disc{position:absolute;inset:20px;border-radius:50%;background:conic-gradient(#a8e0e4,#afa5cf,#f5bc89,#b4d7f5,#e6e7b6,#8bc2cc,#a8e0e4);box-shadow:inset 0 0 0 3px #d8f4f7aa,0 0 8px #173e5570;display:grid;place-items:center;transition:transform .7s}
.disc:after{content:"";width:64px;height:64px;background:#9dbcc599;border:3px solid #e6f3fa;border-radius:50%;box-shadow:0 0 0 21px #e9f4ee44}
.disc-case.active .disc{animation:turn 2s linear infinite}
.disc-label{position:absolute;top:12px;left:0;right:0;text-align:center;background:#386082d9;color:#eef9ff;font-weight:800;letter-spacing:.2em;padding:8px;font-size:10px}
.disc-slot{bottom:10px;left:60px;right:60px;height:7px;background:#193f5c90;position:absolute;border-radius:3px}
.key{width:205px;height:245px;background:none;display:grid;place-content:center;transform:rotate(-12deg);filter:drop-shadow(8px 14px 12px #53442b40)}
.key:hover{transform:rotate(-9deg)}
.keycap{z-index:5;width:151px;height:90px;transform:translateY(13px);border-radius:16px;border:1px solid #b2aa91;background:linear-gradient(125deg,#fffef1,#ece7d4);box-shadow:inset 0 2px 4px white,inset 0 -8px 4px #a9a28e,0 9px 0 #b8ad95;font-size:29px;letter-spacing:.1em;font-weight:700;display:grid;place-items:center;transition:transform .23s cubic-bezier(.2,.8,.2,1)}
.key-base{position:relative;width:151px;height:88px;background:linear-gradient(140deg,#cae3d1aa,#276e5a9c);border:3px solid #477664b0;border-radius:2px;box-shadow:0 10px 0 #365646}
.spring{position:absolute;width:37px;height:75px;left:54px;top:-7px;background:repeating-linear-gradient(0deg,#90918c 0 4px,#e4e5db 5px 8px,transparent 9px 11px);border-radius:15px;transition:transform .16s;transform-origin:bottom}
.key.down .keycap{transform:translateY(44px)}.key.down .spring{transform:scaleY(.55)}
.pack{width:195px;height:275px;border:1px solid #c8c8ba;clip-path:polygon(0 1%,4% 0,8% 1%,12% 0,16% 1%,20% 0,24% 1%,28% 0,32% 1%,36% 0,40% 1%,44% 0,48% 1%,52% 0,56% 1%,60% 0,64% 1%,68% 0,72% 1%,76% 0,80% 1%,84% 0,88% 1%,92% 0,96% 1%,100% 0,100% 100%,0 100%);background:repeating-linear-gradient(92deg,#fff1 0 2px,#2221 3px 4px),linear-gradient(105deg,#f4f6f7,#a5a5ac 18%,#f2f4f0 45%,#8e9699 73%,#fdfdf9);box-shadow:inset 0 12px 0 #888b8e66,inset 0 -12px 0 #888b8e66;position:relative;transform:rotate(-6deg)}
.pack-top{position:absolute;inset:0;display:grid;place-content:center;transition:transform .6s,opacity .4s}
.crane{display:block;width:135px;height:110px;background:linear-gradient(140deg,#a94139,#dd5b4f);clip-path:polygon(4% 66%,38% 41%,54% 12%,63% 46%,86% 31%,96% 5%,85% 71%,56% 92%,41% 68%,28% 100%,30% 68%);filter:drop-shadow(2px 3px 1px #56241d)}
.pack-label{font:900 12px Arial;letter-spacing:.2em;margin-top:18px;color:#9e2d29}
.foil-card{position:absolute;inset:25px 15px;border-radius:7px;background:linear-gradient(140deg,#accde1,#f6f0b2,#cba7d5,#86cece);border:8px solid #d0b873;box-shadow:inset 0 0 0 2px #fff7;display:grid;place-items:center;opacity:0;transform:translateY(75px) rotate(10deg);transition:transform .7s,opacity .5s}
.foil-card span{font-size:64px;color:#814a38;text-shadow:1px 1px #fff8}.foil-card b{font-size:12px;margin-top:-29px;letter-spacing:.18em}
.pack.active .pack-top{transform:translateY(-280px) rotate(20deg);opacity:0}.pack.active .foil-card{opacity:1;transform:translateY(0) rotate(0)}
.seal-board{position:relative;display:grid;place-items:center;width:330px;height:270px;background:linear-gradient(145deg,#f9f1db,#e6d7b7);box-shadow:0 12px 25px #60513b25;transform:rotate(-4deg)}
.paper-crease{position:absolute;inset:30px;border:1px solid #b6a487;opacity:.55;background:linear-gradient(30deg,transparent 49%,#b6a48744 50%,transparent 51%)}
.wax{position:absolute;top:137px;left:120px;border-radius:48% 43% 50% 45%;width:84px;height:78px;background:radial-gradient(circle at 37% 27%,#cb6b58,#a82e2d 55%,#6d1c28);box-shadow:inset 0 0 0 3px #a33132,0 3px 4px #6a312c50;display:grid;place-items:center}
.wax span{font-family:serif;font-size:43px;color:#732023;opacity:0;text-shadow:1px 1px #e08b71;transition:opacity .3s}
.stamp{background:none;border:none;width:112px;height:156px;position:absolute;left:108px;top:4px;transform:rotate(-9deg);transition:transform .35s;display:grid;justify-items:center}
.stamp-handle{width:47px;height:106px;background:linear-gradient(90deg,#76501f,#c99849 30%,#ffe5a5 51%,#a27438 78%,#62461d);border-radius:24px 24px 16px 16px;box-shadow:inset 0 2px 2px #ffe9b7,1px 3px 5px #633d1d60}
.stamp-foot{width:99px;height:41px;background:linear-gradient(90deg,#6d4816,#d4a456,#ffe6ad,#865c24);border-radius:15px;box-shadow:inset 0 2px 1px #fff6,0 7px 0 #775322}
.stamp.down{transform:translateY(44px) rotate(0)}.seal-board.active .wax span{opacity:1}.seal-board.active .stamp{transform:translate(-40px,-30px) rotate(-20deg)}
.lighter{width:122px;height:211px;border:1px solid #997339;border-radius:13px;background:repeating-linear-gradient(89deg,#fff1 0 1px,transparent 1px 3px),linear-gradient(95deg,#99723a,#dac17f 24%,#f3d898 49%,#aa7e3c 83%,#735126);box-shadow:inset 0 1px 4px #ffdeb0,3px 4px 1px #5f431b,0 19px 25px #49391657;transform:rotate(-8deg)}
.lighter-lid{position:absolute;height:70px;left:0;right:0;top:0;border-radius:12px 12px 0 0;border-bottom:2px solid #5a3a22;background:inherit;z-index:3;transform-origin:0 100%;transition:transform .42s cubic-bezier(.2,.8,.2,1)}
.lighter-top{position:absolute;left:11px;right:10px;top:22px;height:53px;background:repeating-linear-gradient(90deg,#6b6a62 0 6px,#d3d1bb 7px 10px);border-radius:7px;opacity:0;transition:opacity .2s}
.lighter.active .lighter-lid{transform:rotate(-118deg)}.lighter.active .lighter-top{opacity:1}
.flame{position:absolute;left:48px;top:-46px;width:27px;height:67px;border-radius:55% 45% 64% 36% / 70% 40% 60% 30%;background:radial-gradient(ellipse at 45% 87%,#68b5e8 4%,#fdf6b2 23%,#fdb74f 55%,#b75a2622 81%);transform-origin:bottom;opacity:0;filter:drop-shadow(0 0 12px #f5b853);pointer-events:none}
.lighter.active .flame{opacity:1;animation:flicker .26s ease-in-out infinite alternate}
.etch{position:absolute;bottom:22px;font:600 10px Arial;letter-spacing:.2em;left:0;right:0;color:#805f36}
@keyframes turn{to{transform:rotate(360deg)}}@keyframes flicker{from{transform:scaleY(.93) skewX(-5deg)}to{transform:scaleY(1.1) skewX(5deg)}}
@media(max-width:400px){.stage{height:335px;transform:scale(.85);margin:-4px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
`;
class ObjectStudy extends HTMLElement {
constructor(){super();this.attachShadow({mode:'open'});this.active=false;this.count=0;this.timer=0;this.start=0}
connectedCallback(){this.render()}
disconnectedCallback(){clearTimeout(this.timer)}
render(){const k=C.kind;
const markup={
recorder:'<button class="object metal recorder" aria-label="Toggle silent recorder" aria-pressed="'+this.active+'"><div class="rec-label">BRAJ / POCKET DECK</div><div class="tape-window"><i class="reel"></i><i class="reel"></i></div><div class="rec-bottom"><span>CASSETTE · 01</span><span>'+(this.active?'Ⅱ PAUSE':'▶ PLAY')+'</span></div></button>',
camera:'<button class="object camera" aria-label="Take sample print" aria-pressed="'+this.active+'"><div class="print"><div></div></div><div class="camera-top"><i></i><b>INSTANT / 01</b><em></em></div><i class="lens"></i><i class="camera-slot"></i></button>',
disc:'<button class="object disc-case" aria-label="Toggle silent disc rotation" aria-pressed="'+this.active+'"><div class="disc"></div><span class="disc-label">BRAJ / MICRO DISC</span><div class="disc-slot"></div></button>',
key:'<button class="object key" aria-label="Press the mechanical key"><span class="keycap">B</span><span class="key-base"><i class="spring"></i></span></button>',
pack:'<button class="object pack" aria-label="Open foil collector packet" aria-expanded="'+this.active+'"><div class="foil-card"><span>◆</span><b>ORIGAMI / 01</b></div><div class="pack-top"><i class="crane"></i><b class="pack-label">BRAJ / SERIES 01</b></div></button>',
seal:'<div class="seal-board"><div class="paper-crease"></div><div class="wax"><span>B</span></div><button class="object stamp" aria-label="Hold to press wax seal"><span class="stamp-handle"></span><span class="stamp-foot"></span></button></div>',
lighter:'<button class="object lighter" aria-label="Open or close virtual brass lighter" aria-pressed="'+this.active+'"><i class="lighter-top"></i><i class="lighter-lid"></i><i class="flame"></i><span class="etch">BRAJ / 01</span></button>'};
const messages={recorder:this.active?'Reels turning · silent':'Stopped · visual demo',camera:this.active?'Sample print ejected · tap to reset':'Ready · no camera access',disc:this.active?'Disc spinning · silent':'Disc seated · tap to spin',key:'Key presses: '+this.count,pack:this.active?'Foil card revealed · tap to reseal':'Sealed packet · tap to open',seal:this.active?'Seal imprinted · tap to reset':'Hold stamp for 1 second',lighter:this.active?'Virtual lid open · visual flame':'Virtual lid closed'};this.shadowRoot.innerHTML='<style>'+css+'</style><div class="stage">'+markup[k]+'</div><div class="status" role="status">'+messages[k]+'</div>';
const b=this.shadowRoot.querySelector('button'),status=this.shadowRoot.querySelector('.status');if(this.active){b.classList.add('active');this.shadowRoot.querySelector('.seal-board')?.classList.add('active')}
if(k==='key'||k==='seal'){const down=e=>{if(e.type==='keydown'&&![' ','Enter'].includes(e.key))return;if(e.type==='keydown')e.preventDefault();if(this.start)return;this.start=performance.now();b.classList.add('down');if(k==='seal'){if(this.active){this.active=false;this.start=0;this.render();return}this.timer=setTimeout(()=>{this.active=true;this.start=0;this.render()},1000)}else status.textContent='Pressed';};const up=e=>{if(!this.start)return;if(e.type==='keyup'&&![' ','Enter'].includes(e.key))return;clearTimeout(this.timer);this.start=0;b.classList.remove('down');if(k==='key'){this.count++;status.textContent='Key presses: '+this.count}else if(!this.active){status.textContent='Not imprinted · hold longer'}};b.addEventListener('pointerdown',e=>{b.setPointerCapture?.(e.pointerId);down(e)});b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('keydown',down);b.addEventListener('keyup',up);b.addEventListener('blur',up)}else b.addEventListener('click',()=>{this.active=!this.active;this.render();this.shadowRoot.querySelector('button').focus({preventScroll:true})});
}
}
customElements.define(C.tag,ObjectStudy);
})();
