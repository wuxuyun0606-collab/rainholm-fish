document.documentElement.classList.add('lotus');
// The title font is distributed under the SIL OFL. See OFL.txt.
(() => {
  'use strict';
  const root=document.getElementById('root');
  if(!root || document.getElementById('xiaota')) return;
  const base=new URL('.',document.currentScript.src), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const sel=q=>root.querySelector(q);
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x,0,1));
  const {sin,cos,PI}=Math;
  const host=document.createElement('div');
  host.id='xiaota';
  host.style.cssText='position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;z-index:7';
  const dom=host.attachShadow({mode:'open'});
  dom.innerHTML=`<style>
    :host{color-scheme:light}
    canvas{position:absolute;pointer-events:none}
    button{position:absolute;background:none;padding:0;border:0;margin:0;pointer-events:auto;touch-action:manipulation;cursor:pointer;border-radius:45%;-webkit-tap-highlight-color:transparent}
    button{outline:none;-webkit-appearance:none;appearance:none}
    button:focus-visible:after{content:'✦';position:absolute;top:-12px;right:-6px;font:22px/1 serif;color:#ffdc86;text-shadow:0 1px 3px #41220b,0 0 5px #916222}
    @media(forced-colors:active){button:focus-visible{outline:2px solid Highlight}}
    output{font:600 14px/1.4 'Songti SC','Noto Serif SC',serif;white-space:nowrap;position:absolute;left:0;transform:translate(-50%,-100%);color:#5a402b;padding:6px 13px;border-radius:14px;background:linear-gradient(#fffcf0,#ffebc1);border:1px solid #b69258;box-shadow:0 2px 9px #352b203b;pointer-events:none}
    output:after{content:'';position:absolute;left:calc(50% - 4px + var(--shift,0px));bottom:-5px;width:8px;height:8px;transform:rotate(45deg);background:#ffebc1;border:solid #b69258;border-width:0 1px 1px 0}
    output.below:after{top:-5px;bottom:auto;transform:rotate(225deg);background:#fffcf0}
  </style><canvas aria-hidden="true"></canvas><button type="button" aria-label="小水獭小塔，点一下看看它捡到了什么"></button><output aria-live="polite" hidden></output>`;
  const btn=dom.querySelector('button'), bubble=dom.querySelector('output');
  const canvas=dom.querySelector('canvas'), c=canvas.getContext('2d');
  if(!c) return;
  const art=[new Image(),new Image(),new Image()];
  const rand=(min,max)=>min+Math.random()*(max-min);
  const submerged=()=>/^spot_abyssal_trench\./.test(spot);
  let roam=null, lane=.655;
  function chooseLane(id){
    if(id==='spot_geyser_falls.jpg')return rand(.685,.743);
    if(id==='pond_bg.png')return rand(.605,.716);
    if(id==='spot_mangrove_shoal.jpg')return rand(.58,.69);
    return rand(.57,.735);
  }
  function plan(){
    const {a,b,size}=layout;
    const span=b-a;
    const way=x<(a+b)/2?1:-1;
    const end=way===1?rand(a+span*.68,b):rand(a,a+span*.32);
    const duration=clamp(Math.abs(end-x)/rand(22,45),2.8,9.5);
    const rest=rand(2.4,5.4);
    const pane=bounds(chatPanel());
    const headroom=pane&&a-size*.72<pane.right?layout.yy-pane.bottom:layout.yy;
    const canJump=span>size*.52&&layout.wide>1.12&&headroom>size*1.43;
    roam={from:x,to:end,way,rest,duration,age:0,
      jump:canJump && (!roam||Math.random()<.72) ? rand(.32,.68)*duration : -20,
      height:Math.min(rand(.93,1.19),headroom/size-.71),blink:rand(.72,1.45)};
    dir=way;
  }
  let loaded=false,loading=false,layout=null,elapsed=0,gift=-10,raf=0,last=0,prev=0,scan=0,spot='',dir=1,x=0,y=0,serial=0;
  const lines=['小塔捡了颗月亮，送你。','看，石头里有弯月牙。','今天也没偷吃鱼。','嘘，鱼在我尾巴底下。'];
  const queue=()=>{if(!scan)scan=requestAnimationFrame(sync)};
  // Measure the final open position, even while the chat drawer is sliding in.
  function bounds(el){
    if(!el)return null;
    if(!el.hasAttribute('data-chan'))return el.getBoundingClientRect();
    const left=el.offsetLeft,top=el.offsetTop,width=el.offsetWidth,height=el.offsetHeight;
    return {left,top,width,height,right:left+width,bottom:top+height};
  }
  // Keep the game's original controls mounted so the rod and line keep their measurements.
  const style=document.createElement('style');
  style.textContent=`
  #root.xt-view :is(.rod-sway,[data-cast-btn],[data-resource-bar],[data-side-menu],[data-danmaku]),
  #root.xt-view [data-spot-plate]+div:not([data-chan]),
  #root.xt-view [data-seats]>span:only-child,
  #root.xt-quiet [data-chan]{
    visibility:hidden!important;pointer-events:none!important;opacity:0!important
  }
  #root.xt-view [data-spot-plate]{top:max(8px,env(safe-area-inset-top),var(--safe-top,0px));transform-origin:top center;scale:.86}
  #root.xt-view .rod-sway{animation-play-state:paused}
  @media(max-width:639px){#root.xt-view [data-spot-plate]{top:max(22px,env(safe-area-inset-top),var(--safe-top,0px));scale:.94}}
  #xt-switch,#xt-chat{
    position:fixed;z-index:32;display:inline-flex;align-items:center;justify-content:center;gap:6px;
    cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent;
    border:1.5px solid #dbc28c;color:#fff4ce;background:linear-gradient(165deg,#30645be8,#103f3ce8);
    box-shadow:inset 0 0 0 2px #fff0bb24,0 3px 12px #102c3940;
    font:600 15px/1.2 'Songti SC','STSong',serif;letter-spacing:.08em;
    padding:0 16px;border-radius:30px;height:43px;transition:filter .2s,transform .2s;
  }
  #xt-switch[hidden],#xt-chat[hidden]{display:none!important}
  #xt-switch{right:max(18px,env(safe-area-inset-right),3vw);bottom:max(18px,calc(env(safe-area-inset-bottom) + 10px),var(--safe-bottom,0px))}
  #xt-switch[aria-expanded=true]{font-size:13px;letter-spacing:.025em;padding:0 11px;height:35px;right:calc(5% + 24px);bottom:max(6px,env(safe-area-inset-bottom));color:#62442c;background:linear-gradient(#fffaeaeF,#eed7a8f5);border-color:#c0a067}
  #xt-chat{left:0;top:9.5rem;writing-mode:vertical-rl;padding:10px 5px;height:auto;min-height:54px;line-height:1;font-size:12px;letter-spacing:.17em;border-radius:0 12px 12px 0;border-left:0;color:#704f2e;background:linear-gradient(#fffaeaeb,#f4deaff0)}
  #xt-switch:active,#xt-chat:active{transform:scale(.95)}
  #xt-switch:hover,#xt-chat:hover{filter:brightness(1.09)}
  #xt-switch:focus-visible,#xt-chat:focus-visible{outline:2px solid #eabb73;outline-offset:3px}
  @media(max-height:620px){#xt-switch[aria-expanded=true]{right:calc(5% + 16px);bottom:4px;height:32px}}
  @media(prefers-reduced-motion:no-preference){
    #root.xt-view .rod-sway,#root.xt-view [data-cast-btn],#root.xt-view [data-resource-bar],#root.xt-view [data-side-menu]{transition:opacity .21s, visibility .21s}
    #root.xt-view .rod-sway{translate:75% 15%;transition:opacity .21s,visibility .21s,translate .28s ease-in}
  }
  `;
  document.head.appendChild(style);
  const toggle=document.createElement('button'), chatTab=document.createElement('button');
  toggle.id='xt-switch';chatTab.id='xt-chat';
  toggle.type=chatTab.type='button';toggle.hidden=chatTab.hidden=true;
  chatTab.innerHTML='<span aria-hidden="true">◈</span><span>世界</span>';chatTab.setAttribute('aria-label','展开世界频道');
  const hookIcon='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="M20 2 14 8m-1.8 2L6 17m7-5 1.8 2a3.6 3.6 0 1 1-6 3l2.2.6M2 21l3-3"/><circle cx="13" cy="9" r="1.5"/></svg>';
  const waveIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 14q2.5-3 5 0t5 0 5 0 5 0M2 19q2.5-3 5 0t5 0 5 0 5 0M6 9a6 6 0 0 1 12 0"/></svg>';
  document.body.append(toggle,chatTab);
  let fishing=false,peekChat=false,hasCast=false,foldTimer=0;
  const resting=el=>!!el && el.textContent.includes('抛竿') && el.textContent.includes('长按蓄力');
  const dialog=()=>sel('.parchment.panel-scroll, #fish-card-img, [role="dialog"]');
  const chatPanel=()=>root.classList.contains('xt-quiet')?null:sel('[data-chan][aria-hidden="false"]');
  function cancelFold(){clearTimeout(foldTimer);foldTimer=0}
  function scheduleFold(){
    cancelFold();
    foldTimer=setTimeout(()=>{
      foldTimer=0;
      if(!toolsOpen&&fishing&&hasCast&&resting(sel('[data-cast-btn]'))&&!dialog()&&!document.hidden){
        fishing=false;hasCast=false;peekChat=false;queue();
      }
    },15000);
  }
  function interfaceState(allowed,idle,modal,hasOtter){
    const watching=allowed&&!fishing&&idle;
    const channelOpen=!!sel('[data-chan][aria-hidden="false"]');
    if(!channelOpen)peekChat=false;
    if(!allowed){fishing=false;hasCast=false;cancelFold()}
    if(!idle||modal)cancelFold();
    else if(fishing&&hasCast&&!foldTimer)scheduleFold();
    const hush=watching&&!peekChat&&channelOpen;
    root.classList.toggle('xt-quiet',hush);
    root.classList.toggle('xt-view',watching);
    toggle.hidden=!allowed||!idle||!!modal;
    chatTab.hidden=!hush||!!modal;
    const caption=fishing?(hasOtter?'看小塔':'赏景'):'钓鱼';
    if(toggle.textContent!==caption){
      toggle.innerHTML=(fishing?waveIcon:hookIcon)+caption;
      toggle.setAttribute('aria-expanded',String(fishing));
    }
    toggle.style.removeProperty('right');
    toggle.style.removeProperty('bottom');
    if(fishing&&!toggle.hidden){
      const castButton=sel('[data-cast-btn]');
      if(!castButton)return;
      const r=castButton.getBoundingClientRect(),t=toggle.getBoundingClientRect();
      if(t.top<r.bottom+4&&t.bottom>r.top&&t.left<r.right&&t.right>r.left){
        if(r.left>=t.width+16){
          toggle.style.setProperty('right',(innerWidth-r.left+8)+'px','important');
        }else if(r.top>=t.height+16){
          toggle.style.setProperty('bottom',(innerHeight-r.top+8)+'px','important');
        }
      }
    }
  }
  toggle.addEventListener('click',()=>{
    if(!resting(sel('[data-cast-btn]'))||dialog())return;
    cancelFold();fishing=!fishing;hasCast=false;peekChat=false;
    sync();
  });
  chatTab.addEventListener('click',()=>{peekChat=true;queue()});
  root.addEventListener('click',e=>{if(e.target.closest('[data-chan-handle]'))peekChat=true},true);
  root.addEventListener('pointerdown',e=>{
    if(!fishing)return;
    if(e.target.closest('[data-cast-btn]')){hasCast=true;cancelFold()}
    else if(foldTimer)scheduleFold();
  },true);

  // Original pond layout, kept separate from preview fixtures.
  const tools=document.createElement('button'),dismiss=document.createElement('button'),backdrop=document.createElement('button');
  tools.type=dismiss.type=backdrop.type='button';
  tools.id='classic-more';tools.innerHTML='<span>•••</span><b>更多</b>';
  dismiss.id='classic-close';dismiss.textContent='×';backdrop.id='classic-shade';
  for(const el of [dismiss,backdrop])el.setAttribute('aria-label','收起工具');
  tools.hidden=dismiss.hidden=backdrop.hidden=true;
  document.body.append(tools,dismiss,backdrop);
  let toolsOpen=false;
  const points={'月光池塘':'pond_bg.png','芦苇河':'spot_reed_river.jpg','红树林浅滩':'spot_mangrove_shoal.jpg','星河三角洲':'spot_starry_delta.jpg','深渊海沟':'spot_abyssal_trench.jpg','沉没遗迹':'spot_sunken_ruins.jpg','耳语沼泽':'spot_whispering_mire.jpg','间歇泉瀑布':'spot_geyser_falls.jpg','水晶洞':'spot_crystal_cave.jpg','浮空之湖':'spot_floating_lake.jpg','熔岩温泉':'spot_lava_spring.jpg'};
  // Observe the native game's rendered ring. This only changes presentation.
  let biteElement=null;
  const readBite=()=>{
    if(!biteElement)return;
    const [band,,ring]=biteElement.querySelectorAll('svg circle');
    if(!ring)return;
    const within=ring.getAttribute('stroke-width')==='6';
    const late=+ring.getAttribute('r') < +band.getAttribute('r') - +band.getAttribute('stroke-width')/2;
    const stage=within?'now':late?'late':'wait';
    if(stage===biteElement.dataset.timing)return;
    biteElement.dataset.timing=stage;
    const text=within?'现在提竿！':late?'错过了':'金圈进入绿环时提竿';
    const label=biteElement.querySelector('div > span');
    if(label){label.dataset.cue=text;label.setAttribute('aria-label',text)}
  };
  const biteObserver=new MutationObserver(readBite);
  function syncBite(el){
    if(el===biteElement)return;
    biteObserver.disconnect();biteElement=el;
    if(!el)return;
    biteObserver.observe(el,{subtree:true,attributes:true,attributeFilter:['r','stroke-width']});
    readBite();
  }

  function enhance(allowed,idle,modal){
    root.classList.toggle('classic',allowed);
    if(allowed)syncBite(root.querySelector('.strike-pop'));
    if(!allowed||!fishing||!idle||modal)toolsOpen=false;
    const rail=sel('[data-side-menu]');
    tools.hidden=!allowed||!fishing||!idle||toolsOpen||!!modal||!rail;
    dismiss.hidden=backdrop.hidden=!toolsOpen;
    root.classList.toggle('all-tools',toolsOpen);
    if(toolsOpen){
      cancelFold();toggle.hidden=chatTab.hidden=true;
      const r=rail.getBoundingClientRect();
      dismiss.style.left=(r.right-52)+'px';dismiss.style.top=(r.top+11)+'px';
    }
    if(!allowed)return;
    if(rail){
      for(const b of rail.querySelectorAll('button')){
        const name=b.lastElementChild?.textContent;
        if(name&&b.dataset.command!==name)b.dataset.command=name;
      }
      if(!tools.hidden){
        const r=rail.getBoundingClientRect();
        tools.style.top=(r.bottom+8)+'px';tools.style.left=(r.left+(r.width-50)/2)+'px';
      }
    }
    const panel=sel('.parchment.panel-scroll');
    if(!panel)return;
    const box=panel.parentElement;
    if(!box.classList.contains('classic-sheet')){
      box.classList.add('classic-sheet');box.dataset.title=panel.nextElementSibling.textContent;
      box.parentElement.classList.add('classic-mask');
      box.setAttribute('role','dialog');box.setAttribute('aria-label',box.dataset.title);
      box.lastElementChild.setAttribute('aria-label','关闭'+box.dataset.title);
    }
    if(box.dataset.title==='钓点')for(const row of panel.querySelectorAll(':scope > div > div.rounded-xl')){
      const spot=row.firstElementChild?.children[1]?.firstElementChild?.firstChild?.textContent?.trim();
      if(Object.hasOwn(points,spot)&&row.dataset.place!==spot){
        row.dataset.place=spot;
        row.style.setProperty('--view','url("'+imagePath(points[spot],'thumb')+'")');
      }
    }
  }
  tools.onclick=()=>{toolsOpen=true;queue()};
  backdrop.onclick=dismiss.onclick=()=>{toolsOpen=false;queue();requestAnimationFrame(()=>tools.focus({preventScroll:true}))};
  root.addEventListener('click',ev=>{
    if(toolsOpen&&ev.target.closest('[data-side-menu] button')){toolsOpen=false;queue()}
  },true);
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&toolsOpen)dismiss.click();
    else if(ev.key==='Escape')sel('.classic-sheet>button:last-child')?.click();
  });
  document.addEventListener('pond-style',()=>{queue()});

// The starry delta only. All motion uses the water renderer's clock.
function makeMeteorSky(c){
 const {sin,cos,min,max,pow,PI,exp}=Math,rand=(a,b)=>a+(b-a)*Math.random();
 let time,next,fire,shower,stars,rocks;
 const clamp=x=>max(0,min(1,x)),ramp=x=>clamp(x)**2*(3-2*clamp(x));
 const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
 function reset(){
  time=0; next=.66;fire=.66;shower=0;rocks=[];
  stars=Array.from({length:44},()=>({x:rand(0,1),y:rand(.018,.82),v:rand(.55,1.4),phase:rand(0,2*PI),r:rand(.35,1.16)}));
 }
 function glow(x,y,r,tone,opacity,scaleY=1){
  if(opacity<.003||r<=0)return;
  c.save();c.translate(x,y);c.scale(1,scaleY);
  const glow=c.createRadialGradient(0,0,0,0,0,r);
  glow.addColorStop(0,rgba(tone,opacity));glow.addColorStop(.16,rgba(tone,.66*opacity));glow.addColorStop(.44,rgba(tone,.22*opacity));glow.addColorStop(1,rgba(tone,0));
  c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 function spawn(bright,W,H,U,delay=0,second=false){
   const right=bright||Math.random()<.77, sign=right?-1:1;
   const dy=H*(bright?rand(.48,.56):rand(.24,.43));
   const distance=max(1,min(W*.64,dy*rand(1.78,3.05)));
   const start=bright?rand(.06,.145)*W:rand(.04,.56)*W;
   const x=right?W-start:start;
   const dx=sign*min(distance,right?x-W*.055:W*.945-x);
   const y=H*(bright?.208:rand(.018,.35));
   const L=Math.hypot(dx,dy),dur=bright?rand(1.32,1.59):rand(.72,1.24);
   const hue=bright?'121,255,222':Math.random()<.45?'174,207,255':'255,212,171';
   const size=U*(bright?1.7:second?.58:rand(.66,1.06));
   const sparks=Array.from({length:bright?26:7},()=>({u:rand(.26,.88),drift:rand(-10,10),drag:rand(.035,.155),age:rand(.21,.57),k:rand(.27,1.08)}));
   rocks.push({x,y,dx,dy,L,dur,hue,size,sparks,bright,angle:Math.atan2(dy,dx),birth:time+delay});
 }
 function tail(L,rgb,width,intensity){
   const color=c.createLinearGradient(-L,0,0,0);
   color.addColorStop(0,rgba(rgb,0));color.addColorStop(.5,rgba(rgb,.19*intensity));color.addColorStop(.85,rgba(rgb,.64*intensity));color.addColorStop(1,rgba(rgb,intensity));
   c.fillStyle=color;c.beginPath();c.moveTo(-L,0);c.quadraticCurveTo(-L*.27,-width*.38,0,-width*.5);
   c.lineTo(0,width*.5);c.quadraticCurveTo(-L*.27,width*.38,-L,0);c.fill()
 }
 function draw(dt,w,h,hz,unit,inside){
  time+=dt;
  const sky=h*max(.045,hz-.066),u=unit*min(1,sky/130);
  if(sky<46)return;
  if(time>=next){
   const big=time>=fire;
   spawn(big,w,sky,u);
   if(big){fire=time+rand(13.5,19);shower=2}
   if((big||Math.random()<.19)&&rocks.length<3)spawn(false,w,sky,u,rand(.42,.83),true);
   next=time+(shower>0?rand(2.1,3.65):rand(3.1,5.35));if(shower>0)shower--;
  }
  c.save();c.globalCompositeOperation='lighter';
  for(const star of stars){
   const a=pow(.5+.5*sin(time*star.v+star.phase),5);
   if(a<.065)continue;
   const x=w*star.x,y=sky*star.y,r=u*star.r;
   glow(x,y,r*5,'180,213,255',a*.29);
   c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=rgba('248,250,255',a*.78);c.fill()
  }
  for(let i=rocks.length-1;i>=0;i--){
   const m=rocks[i],age=time-m.birth;
   if(age<0)continue;
   if(age>m.dur+1.42){rocks.splice(i,1);continue}
   const z=clamp(age/m.dur),p=z*(1.10-.10*z);
   const x=m.x+m.dx*p,y=m.y+m.dy*p,r=m.size;
   const flare=exp(-((z-.697)**2)/.005),ampl=ramp(z/.18)*ramp((1-z)/.25);
   const burn=ampl*(m.bright?.79+.2*flare:.76);
   const span=min(m.L*p,m.L*(m.bright?.72:.6));
   c.save();c.translate(x,y);c.rotate(m.angle);
   if(burn>.001){
    tail(span,m.hue,r*7.4,burn*.12);
    tail(span*.99,m.hue,r*3.25,burn*.41);
    tail(span*.9,'250,250,239',r*1.13,burn*.96);
    tail(span*.38,'255,255,245',r*.92,burn);
    glow(-r,0,r*(14+flare*7),m.hue,.47*burn,.65);
    glow(-r*.7,0,r*5.6,m.hue,.9*burn);
    glow(0,0,r*2.7,'255,252,222',.99*burn);
    c.fillStyle=rgba('255,255,245',burn);
    c.beginPath();c.ellipse(0,0,r*(1.64+flare),r*(.83+flare*.53),0,0,2*PI);c.fill();
   }
   for(const s of m.sparks){
     const a=age-m.dur*s.u;
     if(a<0||a>s.age)continue;
     const k=a/s.age,d=m.L*(s.u*(1.1-.1*s.u)-p+s.drag*k*.26);
     const opacity=s.k*sin(PI*k)*.85;
     glow(d,s.drift*k*r*.73,r*1.48,m.hue,opacity);
     c.fillStyle=rgba('255,244,219',opacity);
     c.beginPath();c.arc(d,s.drift*k*r*.73,r*s.k*.53,0,PI*2);c.fill()
   }
   c.restore();
   if(m.bright){
    const trail=ramp((age-.44)/.8)*exp(-max(0,age-m.dur*.81)*3.5);
    if(trail>.01){
     for(let j=0;j<22;j++){
      const d=j/21*.62+.22;
      if(d>=p)break;
      const sx=m.x+m.dx*d,sy=m.y+m.dy*d;
      const t=max(0,age-d*m.dur);
      glow(sx+t*2,sy+sin(d*10+age*.9)*t*2.1,unit*(2+t*4),m.hue,.13*trail*sin(j/21*PI));
     }
    }
   }
   // A mirrored path is broken into horizontal glints by the waves.
   const mirror=hz*h+(hz*h-y)*.76;
   if(burn>.01&&inside(x,mirror)){
    glow(x,mirror,r*16,m.hue,burn*.23,.38);
    for(let j=0;j<25;j++){
     const k=j/25,tx=x-m.dx*k*min(p,.36)+unit*5*sin(2.3*j+time*4),ty=mirror+m.dy*k*.29+unit*5*sin(j*6.82+time*2.2);
     if(!inside(tx,ty))continue;
     const v=(.5+.5*sin(j*2.76+time*7.5))*(1-k)*burn;
     glow(tx,ty,(4+8*v)*unit,m.hue,v*.49,.18);
    }
   }
  }
  c.restore()
 }
 return {reset,draw}
}

// Local rendering only. Image-space shore profiles are measured against each original map.
function makeWater(root,reduce) {
 const oldMap={
  sunken_ruins:[.175,.425,0,0,.60,[4,41,17,36,30,32,39,21,46,20,50,23,48,36,68,34,78,32,77,39,81,45,76,57,74,68,70,82,57,93,33,96,23,78,17,70,15,58,13,47]],
  pond_bg:[.38,.478,0,0,1, [14,42, 28,40, 44,39, 62,40, 81,42, 91,51, 83,60, 74,65, 69,83, 30,84, 32,76, 21,67, 9,62]],
  starry_delta:[.395,.499,1,0,.9,[0,46, 17,46, 31,42, 49,41, 62,44, 79,45, 70,50, 83,54, 100,57, 95,74, 87,86, 69,97, 26,95, 12,79, 8,67, 19,58, 8,53]],
  reed_river:[.305,.534,0,1,.96,[17,45, 28,36, 51,31, 72,34, 78,41, 72,52, 82,57, 91,78, 89,94, 27,98, 19,83, 10,80, 20,55, 12,52]],
  mangrove_shoal:[.25,.45,0,.33,.82,[12,25, 41,23, 64,25, 88,34, 99,43, 89,66, 78,89, 64,96, 25,96, 11,72, 27,51, 19,36]],
  floating_lake:[.34,.55,0,0,.65,[15,49, 34,37, 70,38, 82,48, 95,63, 87,81, 63,96, 26,96, 11,78]],
  lava_spring:[.30,.55,0,1,.88,[18,39, 37,30, 57,30, 60,41, 94,54, 85,77, 78,89, 28,89, 7,69, 31,49]],
  whispering_mire:[.31,.565,.83,0,.63,[36,34, 67,33, 81,38, 74,52, 86,62, 69,92, 25,92, 21,62, 41,55, 26,46]],
  crystal_cave:[.37,.57,.66,0,.7,[18,42, 49,37, 71,41, 99,51, 89,81, 55,96, 21,89, 13,58]],
  geyser_falls:[.54,.52,0,0,1.23,[18,68, 46,56, 70,59, 88,67, 82,78, 87,87, 30,97, 14,79, 5,77]]
 };
 const S={
  sunken_ruins:[.175,.425,0,0,.60,[4,41,17,36,30,32,39,21,46,20,50,23,48,36,68,34,78,32,77,39,81,45,76,57,74,68,70,82,57,93,33,96,23,78,17,70,15,58,13,47]],
  pond_bg:[.37,.443,0,0,.91,[16,42,27,39,40,37,56,39,72,41,89,44,81,50,84,58,72,62,69,70,69,81,29,81,33,73,31,65,22,64,16,58]],
  starry_delta:[.388,.50,1,0,.87,[5,46,23,45,31,43,42,41,49,40,55,43,69,44,78,44,71,49,85,54,96,56,90,70,80,84,67,96,27,94,13,77,7,67,20,56,12,51]],
  reed_river:[.27,.532,0,1,.94,[18,45,27,36,44,31,52,28,65,31,78,35,73,41,69,50,78,56,87,62,83,86,60,94,32,90,28,76,15,67,27,53,18,49]],
  mangrove_shoal:[.19,.33,0,.31,.83,[33,21,51,24,64,24,61,31,84,35,73,42,86,53,85,64,63,86,38,91,18,79,21,66,16,59,32,48,34,39,24,30]],
  floating_lake:[.338,.65,0,0,.67,[16,47,31,41,35,36,61,35,73,42,88,46,86,59,90,71,72,87,62,92,32,93,21,82,13,71]],
  lava_spring:[.285,.55,0,1,.88,[18,40,35,32,43,29,63,31,57,40,72,46,95,56,88,65,91,74,74,85,54,95,22,85,9,66,30,51]],
  whispering_mire:[.306,.553,.83,0,.63,[42,34,57,31,63,33,71,38,61,48,69,59,82,61,72,76,66,92,31,92,22,77,28,61,47,52,51,45,37,41]],
  crystal_cave:[.351,.545,.66,0,.74,[37,38,54,35,66,40,75,45,92,52,86,77,64,92,34,92,16,82,11,57,22,48,27,42]],
  geyser_falls:[.53,.52,0,0,1.17,[23,60,35,59,43,55,52,59,63,57,77,61,87,68,83,79,90,90,71,96,25,98,15,87,9,81,31,70]]
 };
 const tall={
  sunken_ruins:[.14,.455,0,0,.58,[4,27,25,23,37,21,42,15,48,15,49,25,56,26,74,25,85,26,96,29,98,48,84,54,79,61,71,65,69,77,56,88,45,91,34,83,27,71,18,68,15,63,2,57]],
  pond_bg:[.37,.37,0,0,.91,[9,40,28,38,36,36,46,38,81,39,95,42,99,55,88,64,80,71,74,81,71,84,29,84,25,78,25,73,12,68,6,61,1,54]],
  starry_delta:[.315,.495,1,0,.87,[0,43,16,40,10,36,31,35,44,34,49,32,55,34,80,36,70,38,93,40,100,43,100,69,92,77,84,81,84,84,64,88,39,88,24,83,13,79,1,76]],
  reed_river:[.304,.527,0,1,.94,[14,43,25,36,43,32,51,31,67,33,84,37,80,41,68,45,88,50,96,58,92,75,83,86,65,92,40,86,23,79,15,72,8,64,15,52]],
  mangrove_shoal:[.25,.41,0,.31,.83,[27,32,35,26,46,25,58,28,75,30,65,34,79,36,74,40,87,44,97,51,95,68,86,74,90,80,73,88,52,94,38,91,28,83,24,80,13,72,3,68,8,51,28,44,27,39,36,37]],
  floating_lake:[.35,.63,0,0,.67,[20,46,38,40,42,36,59,35,66,40,87,42,97,45,100,69,89,77,81,84,62,94,47,98,25,90,14,79,1,69,1,56,19,50]],
  lava_spring:[.27,.56,0,1,.88,[18,35,33,30,42,28,55,27,67,29,57,32,69,35,96,39,100,42,100,72,87,76,80,85,64,88,52,95,42,92,30,88,21,81,1,73,0,45,19,42,29,38]],
  whispering_mire:[.302,.513,.83,0,.63,[40,32,61,31,75,33,83,36,67,40,85,46,89,51,98,57,87,71,81,80,68,86,61,93,34,91,19,77,9,68,3,56,15,47,29,43,35,37,28,35]],
  crystal_cave:[.354,.528,.66,0,.74,[0,44,20,41,32,37,49,36,61,37,79,41,99,44,99,71,84,82,69,90,58,96,37,96,21,88,9,82,0,75]],
  geyser_falls:[.404,.51,0,0,1.17,[24,44,41,43,46,41,54,42,62,41,83,44,90,46,77,49,87,52,80,55,100,60,100,77,79,83,78,89,61,95,42,96,35,91,20,89,14,81,0,77,0,54,22,51,32,49]]
 };
 let lastSrc="";
 const plain=document.createElement('canvas'),fx=document.createElement('canvas');
 plain.className='xt-water';fx.className='xt-spray';
 for(const el of [plain,fx]) el.setAttribute('aria-hidden','true');
 const c=fx.getContext('2d'), pi=Math.PI, {min,max,sin,cos,exp}=Math,rand=(a,b)=>a+(b-a)*Math.random();
 const cut=document.createElement('canvas');cut.width=768;cut.height=432;
 const ctx=cut.getContext('2d',{willReadFrequently:true});
 let map='',active=false,under=false,pic,holder,light,tex=[],gl,pr,loc={},poly=[],cover,mask,w,h,hz,unit;
 let now=0,last=0,frame=0,nextDimple=0,nextBeat=0,bob=null,actor=null,lastLanding=-3,emitted=0,interval=33;
 const meteors=makeMeteorSky(c);
 const waves=[],spray=[],ribbon=[],shine=[],hits=new Float32Array(24);
 const slope=y=>.22+.25*y/h;
 function inside(x,y){
   if(!mask||x<0||y<0||x>w||y>h)return false;
   const i=Math.floor((.5+(x/w-.5)*cover[0])*768),j=Math.floor((.5+(y/h-.5)*cover[1])*432);
   return mask[(j*768+i)*4]>145;
 }
 function bind(id,source){
   gl.activeTexture(gl.TEXTURE0+id);
   if(!tex[id])tex[id]=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,tex[id]);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,id===2?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(id===2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
 }
 let offline=false;
 function init(){
   if(offline)return;
   try{
    gl=plain.getContext('webgl',{alpha:false,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl){offline=true;return}
    pr=gl.createProgram();
    function stage(type,src){
      const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr,sh);gl.deleteShader(sh);
    }
    stage(gl.VERTEX_SHADER,'attribute vec2 xy;varying vec2 st;uniform float start;void main(){st=vec2(xy.x*.5+.5,start+(.5-.5*xy.y)*(1.-start));gl_Position=vec4(xy,0.,1.);}');
    stage(gl.FRAGMENT_SHADER,"precision highp float;\nuniform sampler2D art,shore,noiseTex;\nuniform vec2 size,cover;\nuniform float t,horizon,lightX,night,warm,rough;\nuniform vec4 pulses[6];\nvarying vec2 st;\n// Smooth, periodic and non-repeating in practice at this scale.\nvec2 noise(vec2 p){return texture2D(noiseTex,p*(1.0/128.0)).rg*2.0-1.0;}\nvoid main(){\n vec2 uv=(st-.5)*cover+.5;\n // The shoreline is only a wave weight. No mask alpha reaches the compositor.\n vec3 baseColor=texture2D(art,uv).rgb;\n float edge=smoothstep(.05,.96,texture2D(shore,uv).r);\n if(edge<.0001){gl_FragColor=vec4(baseColor,1.);return;}\n float farY=max(.0,(st.y-horizon)/(1.0-horizon));\n float depth=mix(.23,1.0,smoothstep(0.,.97,farY));\n float wscale=clamp(size.y/760.,.64,1.6);\n vec2 world=(st-vec2(.5,horizon))*size/wscale;\n float persp=1./(1.+max(0.,world.y)*.0033);\n vec2 p=vec2(world.x*persp,log(1.0+max(world.y,0.)*.0033)*1400.);\n vec2 swell=noise(p*vec2(.008,.011)+vec2(-t*.21,t*.125));\n vec2 a=noise(p*vec2(.036,.055)+swell*1.32+vec2(.48*t,-.42*t));\n vec2 b=noise(p*vec2(.059,.144)+a*.56+vec2(-.38*t,-.71*t));\n vec2 c=noise(p*vec2(.18,.275)+swell*.53+a*.52+vec2(.58*t,.92*t));\n float w1=sin(p.y*.066+p.x*.013+2.1*swell.r-1.48*t);\n float w2=sin(p.y*.136-p.x*.007+1.95*a.r+t*1.91);\n float w3=sin(p.y*.034-p.x*.022+swell.g+1.03*t);\n vec2 grad=vec2(.38*a.g+.15*b.x+.11*w3,.52*w1+.3*w2+.24*w3+.38*b.g+.19*c.r);\n float wind=(.66+.3*swell.g+.15*w3)*rough;\n vec2 delta=grad*vec2(1.95,2.8)*wind*(.36+.74*depth);\n float trace=0.;\n for(int i=0;i<6;i++){\n  vec4 hit=pulses[i];\n  if(hit.w<=0.)continue;\n  vec2 d=(st-hit.xy)*size/wscale;\n  float aspect=mix(.22,.47,clamp(hit.y,0.,1.));\n  d.y/=aspect;\n  float r=length(d)+.01;\n  float age=hit.z;\n  float reach=age*(92.+22.*hit.w);\n  float q=r-reach+(.5*b.x+1.1*swell.r)*min(1.,r*.04);\n  float breadth=6.+age*8.;\n  float train=q/(q>0.?breadth*.57:breadth*2.65);\n  float amp=hit.w*exp(-1.2*train*train-1.25*age)*smoothstep(0.,7.,r);\n  float theta=q*(.68-.17*age)+age*1.4;\n  delta+=vec2(d.x,d.y*.63)/r*amp*sin(theta)*6.;\n  trace+=amp*(.13*cos(theta)+.29*pow(max(0.,cos(theta)),5.))*(.68+.36*b.g+.16*a.g);\n }\n vec2 offset=delta*edge*wscale*cover/size;\n vec3 rgb=texture2D(art,uv+offset).rgb;\n // The path of reflected sky widens toward the near bank.\n float along=(uv.x-lightX+.014*swell.r+.008*w1)/(.024+.094*depth);\n float cone=exp(-along*along);\n float brightness=dot(rgb,vec3(.24,.62,.14));\n float sun=cone*(.64+.36*swell.g);\n vec2 flakes=noise(p*vec2(.087,.085)+vec2(.23*t,-.24*t)+swell*.94);\n float streak=sin(.036*p.x+.251*p.y+.86*t+2.45*b.y+.91*swell.x);\n float crest=.46+.115*w1+.11*w2+.17*b.r+.139*c.g+.14*a.r+.125*streak+.13*flakes.g;\n float glimmer=smoothstep(.64,.965,crest)*smoothstep(.14,.87,.5+.5*c.x+.19*flakes.g)*(.16+.67*sun+.31*brightness);\n float gleam=smoothstep(.80,1.035,crest+.113*c.x)*(.13+sun);\n vec3 pearl=mix(vec3(1.,.99,.80),vec3(1.,.75,.37),warm);\n pearl=mix(pearl,vec3(.68,.87,1.),night);\n vec3 sky=mix(vec3(.38,.74,.74),vec3(.34,.46,1.),night);\n rgb+=sky*(.038*grad.y+.022*swell.g+.029*w3)*rough;\n rgb+=pearl*(.29*glimmer+.42*gleam+.049*sun)+trace*mix(pearl,vec3(1.),.5);\n rgb+=vec3(.14,.35,.32)*.055*max(0.,a.x-w3);\n gl_FragColor=vec4(mix(baseColor,rgb,edge),1.);\n}\n");
    gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const att=gl.getAttribLocation(pr,'xy');gl.enableVertexAttribArray(att);gl.vertexAttribPointer(att,2,gl.FLOAT,false,0,0);
    for(const n of ['size','cover','t','start','horizon','lightX','night','warm','rough','pulses[0]'])loc[n]=gl.getUniformLocation(pr,n);
    ['art','shore','noiseTex'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(pr,n),i));
    const noise=new Uint8Array(128*128*4);for(let i=0;i<noise.length;i++)noise[i]=Math.random()*256;
    bind(2,noise);
   }catch(err){console.warn('Water renderer fallback',String(err).slice(0,160));offline=true;gl=null}
 }
 function resize(){
   if(!pic||!pic.naturalWidth||!active)return;
   w=innerWidth;h=innerHeight;unit=max(.64,min(1.6,h/760));
   const scale=max(w/pic.naturalWidth,h/pic.naturalHeight);
   cover=[w/(pic.naturalWidth*scale),h/(pic.naturalHeight*scale)];
   const d=min(devicePixelRatio||1,1.6,Math.sqrt(1500000/(w*h)));
   fx.width=Math.round(w*d);fx.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);
   hz=under?0:(.5+(light[0]-.5)/cover[1]);
   const start=0;
   const res=min(2.4,devicePixelRatio||1,Math.sqrt(1720000/(w*(h-start))));
   plain.width=Math.round(w*res);plain.height=Math.round((h-start)*res);
   plain.style.top=start+'px';plain.style.height=(h-start)+'px';
   meteors.reset();
   waves.length=ribbon.length=spray.length=shine.length=0;actor=null;
   if(under)return;
   const coords=light[5],path=new Path2D();
   for(let i=0;i<coords.length;i+=2)path.lineTo(coords[i]*7.68,coords[i+1]*4.32);
   path.closePath();ctx.fillStyle='black';ctx.fillRect(0,0,768,432);
   ctx.fillStyle='white';ctx.fill(path);
   // Three separable box kernels approximate a Gaussian without relying on Safari canvas filters.
   const raw=ctx.getImageData(0,0,768,432); mask=raw.data;
   const a=new Float32Array(768*432),b=new Float32Array(a.length);
   for(let i=0;i<a.length;i++)a[i]=mask[i*4];
   function blur(src,dst,n,rows,step,stride,r){
     for(let j=0;j<rows;j++){
       const base=j*stride;
       let sum=src[base]*(r+1);
       for(let i=1;i<=r;i++)sum+=src[base+i*step];
       for(let i=0;i<n;i++){
         dst[base+i*step]=sum/(2*r+1);
         sum+=src[base+min(n-1,i+r+1)*step]-src[base+max(0,i-r)*step];
       }
     }
   }
   for(let pass=0;pass<3;pass++){blur(a,b,768,432,1,768,8);blur(b,a,432,768,768,1,6)}
   for(let i=0;i<a.length;i++)mask[i*4]=mask[i*4+1]=mask[i*4+2]=a[i];
   ctx.putImageData(raw,0,0);
   const sx=w*(.5+(light[1]-.5)/cover[0]);
   for(let i=0;i<280;i++){
    const y=rand(max(0,hz*h),h),depth=max(0,(y-h*hz)/(h-h*hz));
    const x=i%2?rand(0,w):sx+(Math.random()-Math.random())*(.08+.33*depth)*max(w,h);
    if(inside(x,y))shine.push({x,y,k:rand(0,6.28),v:rand(.62,1.67),len:rand(1.5,7.5),s:i%3===1,d:depth});
   }
   if(gl){
     try{
      gl.viewport(0,0,plain.width,plain.height);bind(0,pic);bind(1,cut);
      gl.uniform2f(loc.size,w,h);gl.uniform2fv(loc.cover,cover);
      gl.uniform1f(loc.start,start/h);gl.uniform1f(loc.horizon,hz);
      gl.uniform1f(loc.lightX,light[1]);gl.uniform1f(loc.night,light[2]);gl.uniform1f(loc.warm,light[3]);gl.uniform1f(loc.rough,light[4]);
     }catch(err){offline=true;gl=null}
   }
   plain.hidden=!gl;
   if(gl)renderGPU();
 }
 function hit(x,y,power,drops=0,forced=false){
   if(!active||under||reduce.matches||(!forced&&!inside(x,y)))return;
   waves.push({x,y,born:now,power,k:rand(0,6.28)});
   if(waves.length>10)waves.shift();
   for(let i=0;i<drops;i++){
    const k=rand(0,pi*2),v=rand(16,74)*power*unit;
    spray.push({x,y,dx:cos(k)*v,dy:sin(k)*v*.32,up:rand(40,113)*unit*Math.sqrt(power),born:now+rand(0,.09),r:rand(.65,1.7)*unit});
   }
   if(spray.length>95)spray.splice(0,spray.length-95);
 }
 function renderGPU(){
   if(!gl||under)return;
   hits.fill(0);
   for(let i=0;i<min(6,waves.length);i++){
    const q=waves[waves.length-1-i];hits.set([q.x/w,q.y/h,now-q.born,q.power],4*i);
   }
   gl.uniform4fv(loc['pulses[0]'],hits);gl.uniform1f(loc.t,now);
   gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }
 function arc(x,y,rx,ry,a,b,k,strength,weight){
   c.lineCap='round';c.lineJoin='round';c.lineWidth=weight;
   const n=max(6,Math.ceil((b-a)*rx/5));
   c.beginPath();
   for(let j=0;j<=n;j++){
     const angle=a+j*(b-a)/n;
     const f=1+.014*sin(angle*5+k)+.012*cos(9*angle+k*1.3);
     const X=x+cos(angle)*rx*f,Y=y+sin(angle)*ry*f+.49*sin(angle*13+k);
     if(j===0)c.moveTo(X,Y);else c.lineTo(X,Y);
   }
   c.save();c.translate(0,1.45);c.strokeStyle='rgba(9,66,75,'+strength*.52+')';c.stroke();c.restore();
   c.strokeStyle='rgba(255,254,223,'+strength+')';c.stroke();
 }
 function waveFX(){
   for(const q of waves){
    const age=now-q.born;
    const radius=age*(92+22*q.power)*unit;
    for(let j=0;j<3;j++){
      const r=radius-j*(9+age*7)*unit;if(r<1)continue;
      const amp=(gl?.52:.92)*min(1.2,q.power)*min(1,r/8)*exp(-age*1.28-j*.49);
      for(let i=0;i<6;i++){
        const a=q.k+i*1.047+.1*sin(q.k+j*3+i+age*1.1);
        const alpha=amp*(.6+.36*sin(i*2.4+age*2+j));
        if(alpha>.025)arc(q.x,q.y,r,r*slope(q.y),a,a+.56+.33*cos(q.k+age*2+i),q.k+age*2,alpha,1.05*unit);
      }
    }
   }
   for(let i=spray.length-1;i>=0;i--){
    const q=spray[i],a=now-q.born;
    if(a<0)continue;
    const altitude=a*(q.up-202*unit*a);
    if(altitude<0){spray.splice(i,1);continue}
    const x=q.x+q.dx*a,y=q.y+q.dy*a-altitude;
    c.beginPath();c.ellipse(x,y,q.r,q.r*1.46,Math.atan2(-q.dx,404*unit*a-q.up),0,pi*2);
    c.fillStyle='rgba(228,252,255,.86)';c.fill();
   }
 }
 function wake(){
   if(!actor||now-actor.at>.27||actor.air)return;
   const {x,iw,dir,swim,depth}=actor;
   const y=actor.y-iw*.035;
   if(depth>.85)return;
   if(swim){
    if(now-emitted>.09){
     ribbon.push({x:x-dir*iw*.34,y,born:now,dir,iw});emitted=now;
    }
    for(const side of [-1,1]){
     for(let j=0;j<2;j++){
      const back=x-dir*iw*(.53+j*.18);
      c.beginPath();c.moveTo(x+dir*iw*.4,y);
      c.quadraticCurveTo(x+dir*iw*.31,y+side*iw*.061,back,y+side*iw*(.10+j*.042));
      for(let i=ribbon.length-1;i>=0;i--){
       const q=ribbon[i],a=now-q.born;if(q.dir!==dir||a>1.75)break;
       c.lineTo(q.x-dir*iw*(.19+.18*j)-dir*a*iw*.16,q.y+side*(iw*(.10+.042*j)+a*iw*.083)+1.4*sin(a*7+j));
      }
      const fade=c.createLinearGradient(x,0,x-dir*iw*1.15,0);
      fade.addColorStop(0,'rgba(240,255,246,'+((j?.28:.58)*(1-depth))+')');fade.addColorStop(1,'rgba(213,245,253,0)');
      c.strokeStyle=fade;c.lineWidth=(j?.9:1.5)*unit;c.stroke();
     }
    }
   }

 }
 function lightFX(){
   if(under){
    for(let i=0;i<25;i++){
     const f=(now*(.02+.003*(i%7))+i*.618)%1;
     const x=(.5+.45*sin(94.7*i))*w+sin(i+f*8)*11;
     c.beginPath();c.arc(x,h*(1-f),(.7+i%4*.48)*unit,0,pi*2);
     c.strokeStyle='rgba(201,250,255,'+.37*sin(pi*f)+')';c.stroke();
    }
    return;
   }
   const tint=light[2]?'211,240,255':light[3]?'255,237,164':'255,255,232';
   for(const q of shine){
     const z=.5+.5*sin(q.v*now+q.k+.5*sin(.51*now+q.d*12)),p=z**7;
     if(p<.02)continue;
     const x=q.x+unit*4*sin(q.k+now*.62),y=q.y+1.4*cos(now+q.k);
     const len=q.len*(.65+q.d)*(.55+.45*z)*unit;
     c.strokeStyle='rgba('+tint+','+p*(q.s?.77:.53)+')';
     c.lineWidth=unit*(.65+q.d*.85);c.lineCap='round';
     c.beginPath();c.moveTo(x-len,y+.25);c.quadraticCurveTo(x,y-.5,x+len,y);c.stroke();
     if(q.s&&p>.67){
       const a=(p-.67)*3;
       c.fillStyle='rgba('+tint+','+a*.72+')';
       c.beginPath();c.moveTo(x-1.5,y);c.lineTo(x,y-4*a);c.lineTo(x+1.5,y);c.lineTo(x,y+4*a);c.fill();
     }
   }
 }
 function draw(stamp){
   frame=0;if(!active||document.hidden||reduce.matches)return;
   frame=requestAnimationFrame(draw);
   if(stamp-last<interval-1.4)return;
   const dt=last?min(.12,(stamp-last)/1000):.016;
   last=stamp;now+=dt;
   if(!under&&now>nextDimple){
     for(let i=0;i<9;i++){
       let x=rand(w*.07,w*.93),y=rand(max(.48,hz+.04)*h,.79*h);
       if(inside(x,y)){hit(x,y,rand(.26,.48));break}
     }
     nextDimple=now+rand(3.3,7.5);
   }
   if(bob&&now>nextBeat){
     hit(bob.x,bob.y,bob.bite?.59:.34,0,true);nextBeat=now+rand(.85,1.45);
   }
   while(waves.length&&now-waves[0].born>2.4)waves.shift();
   while(ribbon.length&&now-ribbon[0].born>1.9)ribbon.shift();
   c.clearRect(0,0,w,h);
   renderGPU();lightFX();
   if(map==='starry_delta')meteors.draw(dt,w,h,hz,unit,inside);
   if(!under){waveFX();wake()}
 }
 function stop(){
   cancelAnimationFrame(frame);frame=0;active=false;last=0;actor=null;bob=null;
   holder?.classList.remove('water-present');
   plain.remove();fx.remove();pic=null;
 }
 function sync(img,allowed){
   if(!allowed||!img||!img.complete||!img.naturalWidth||!c||reduce.matches||document.hidden||root.querySelectorAll('img[alt="寻霖塘"]').length!==1){
     if(active)stop();return;
   }
   const id=img.src.split('/').pop().split('.')[0].replace(/^spot_/,'');
   if(pic!==img||map!==id||lastSrc!==img.currentSrc||w!==innerWidth||h!==innerHeight){
     if(active)stop();
     pic=img;map=id;holder=img.parentElement;lastSrc=img.currentSrc;
     const hi=lastSrc.includes(illustrations);
     light=(hi?(img.naturalHeight>img.naturalWidth?tall:S):oldMap)[map];under=!light;
     holder.classList.toggle('rainholm-starry-delta',map==='starry_delta');
     active=true;holder.classList.add('water-present');
     if(!gl&&!offline&&!under)init();
     if(!under&&gl)img.insertAdjacentElement('afterend',plain);
     holder.appendChild(fx);resize();nextDimple=now+rand(1.35,3.8);lastLanding=now-5;
     if(!frame)frame=requestAnimationFrame(draw);
   }
   const mark=holder.querySelector('.bobber-float,.bobber-bite,.bobber-nibble');
   if(mark){
     const r=mark.parentElement.getBoundingClientRect(),bite=mark.classList.contains('bobber-bite');
     if(!bob){hit(r.left,r.top+4,1.15,13,true);nextBeat=now+.92}
     else if(bite&&!bob.bite)hit(r.left,r.top+4,.95,7,true);
     bob={x:r.left,y:r.top+4,bite};
   }else bob=null;
 }
 function motion(x,y,iw,dir,swim,air,depth){
   if(!active||under)return;
   if(actor&&actor.air&&!air&&now-lastLanding>.7){hit(x,y,1.32,21,true);lastLanding=now}
   if(actor&&!actor.air&&air)hit(x,y,.76,8,true);
   if(!actor&&depth>.57)hit(x,y,.66,0,true);
   actor={x,y,iw,dir,swim,air,depth,at:now};
 }
 let lastTouch=-1;
 document.addEventListener('pointerdown',ev=>{
   if(!active||!ev.isPrimary||ev.button!==0||now-lastTouch<.16||under||!ev.target.closest('#root')||
      ev.target.closest('button,input,select,[data-chan],[data-side-menu],[data-cast-btn],[data-spot-plate],[role="dialog"],.classic-mask,[data-seats]')||
      root.querySelector('.parchment,.all-tools,[role="dialog"]'))return;
   hit(ev.clientX,ev.clientY,.86,4);lastTouch=now;
 },{passive:true});
 plain.addEventListener('webglcontextlost',ev=>{ev.preventDefault();gl=null;offline=true;plain.hidden=true});
 plain.addEventListener('webglcontextrestored',()=>{offline=false;pr=null;tex=[];init();resize()});
 // Intersect three horizontal sections of the painted water under the otter.
 function swimPath(img,yy,size,left,right){
   const key=img.src.split('/').pop().split('.')[0].replace(/^spot_/,'');
   const profile=(img.currentSrc.includes(illustrations)?(img.naturalHeight>img.naturalWidth?tall:S):oldMap)[key];
   let intervals=[[left,right]];
   if(!profile){
     if(!img.currentSrc.includes(illustrations))return intervals;
     const portrait=img.naturalHeight>img.naturalWidth;
     const bounds=(portrait?[.21,.83]:[.286,.975]);
     const span=max(innerWidth,innerHeight*img.naturalWidth/img.naturalHeight);
     return [[max(left,innerWidth/2+(bounds[0]-.5)*span),min(right,innerWidth/2+(bounds[1]-.5)*span)]];
   }
   const v=profile[5],W=innerWidth,H=innerHeight,k=max(W/img.naturalWidth,H/img.naturalHeight);
   const dx=img.naturalWidth*k/100,dy=img.naturalHeight*k/100;
   for(const y of [yy-.095*size,yy,yy+.05*size]){
     const at=(y-H/2)/dy+50,xs=[];
     for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
       if((v[i+1]>at)===(v[j+1]>at))continue;
       const xp=v[i]+(at-v[i+1])*(v[j]-v[i])/(v[j+1]-v[i+1]);
       xs.push(W/2+(xp-50)*dx);
     }
     xs.sort((a,b)=>a-b);
     const parts=[];
     for(let i=0;i+1<xs.length;i+=2)for(const [a,b] of intervals){
       const l=max(a,xs[i]),r=min(b,xs[i+1]);
       if(r>l)parts.push([l,r]);
     }
     intervals=parts;
   }
   return intervals;
 }
 return {sync,motion,swimPath,leave(){actor=null;ribbon.length=0}};
}

  const water=makeWater(root,reduce);
  const illustrations=new URL('maps/',base).href;
  const format=()=>innerHeight>innerWidth*1.04?'phone':'wide';
  const imagePath=(id,version)=>illustrations+version+'/'+id.replace(/\.(jpg|png)$/,'.webp');
  function setIllustrations(pictures,allowed){
    if(!allowed)return;
    const version=format();
    for(const im of pictures){
      const id=(im.getAttribute('src')||'').split('/').pop().split('?')[0];
      if(!/^(pond_bg\.png|spot_[a-z0-9_]+\.jpg)$/.test(id))continue;
      const path=imagePath(id,version);
      if(im.dataset.artRequest===path)continue;
      if(!im.dataset.artRequest)im.addEventListener('error',()=>{if(im.hasAttribute('srcset'))im.removeAttribute('srcset')});
      im.dataset.artRequest=path;
      im.setAttribute('srcset',path);
    }
  }

  function decorateGauge(scope){
    const wave=scope.querySelector('svg[viewBox="0 0 60 8"]');
    const track=wave?.parentElement?.parentElement;
    const face=track?.parentElement, box=face?.parentElement;
    if(!box||!face.firstElementChild?.textContent.includes('控鱼力度'))return;
    if(!box.hasAttribute('data-pond-gauge')){
      box.dataset.pondGauge='';box.setAttribute('role','group');box.setAttribute('aria-label','控鱼力度');
      track.dataset.pondTrack='';
      face.children[1].lastElementChild.setAttribute('role','meter');
      face.children[1].lastElementChild.setAttribute('aria-label','鱼儿体力');
      face.children[1].lastElementChild.setAttribute('aria-valuemin','0');
      face.children[1].lastElementChild.setAttribute('aria-valuemax','100');
    }
    const value=face.children[1].firstElementChild.lastElementChild.textContent.trim().replace('%','');
    const meter=face.children[1].lastElementChild;
    if(meter.getAttribute('aria-valuenow')!==value)meter.setAttribute('aria-valuenow',value);
    const state=face.children[3].textContent.trim();
    if(box.dataset.state!==state)box.dataset.state=state;
  }

  const feedButton=document.createElement('button');
  feedButton.id='otter-feed';feedButton.type='button';feedButton.hidden=true;
  feedButton.setAttribute('aria-haspopup','dialog');feedButton.setAttribute('aria-label','投喂小塔');
  feedButton.innerHTML='<img alt="" src="/tang-web/assets/fish/moonscale_carp.png"><span>投喂</span>';
  const tray=document.createElement('dialog');
  tray.id='otter-tray';tray.setAttribute('aria-labelledby','otter-title');
  tray.innerHTML=`<div class="feed-body">
    <button type="button" class="feed-x" aria-label="关闭投喂">×</button>
    <div class="feed-portrait" aria-hidden="true"><i></i><b>♥</b></div>
    <header><h2 id="otter-title">投喂小塔</h2><p class="feed-hint"></p></header>
    <div class="feed-list"></div>
    <div class="feed-tip" role="status" aria-live="polite"></div>
    <div class="feed-ctas"><button class="feed-primary" type="button"></button><button class="feed-back" type="button"></button></div>
    <small class="feed-foot"></small></div>`;
  document.body.append(feedButton,tray);
  const inTray=q=>tray.querySelector(q);
  const list=inTray('.feed-list'),hint=inTray('.feed-hint'),title=inTray('#otter-title'),tip=inTray('.feed-tip');
  const approve=inTray('.feed-primary'),back=inTray('.feed-back'),closeTray=inTray('.feed-x');
  const rank={common:'常见',uncommon:'少见',rare:'稀有',epic:'史诗',legendary:'传说',mythic:'神话'};
  const itemArt=new Set(['basic_worm','glow_bait','golden_lure','oxygen']);
  let port=null,chosen=null,unsettled=null,reader=0,thanks='',busy=false;
  const validSession=()=>port && port===window.pondOtter && tray.open;
  async function withTimeout(promise){
    let timeout;
    try{return await Promise.race([promise,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),14000)})])}
    finally{clearTimeout(timeout)}
  }
  function updateFeeding(allowed,idle,modal){
    const can=allowed&&idle&&!modal&&!toolsOpen&&!fishing&&!!window.pondOtter;
    feedButton.hidden=!can;
    // A mode change must not dismiss a purchase in flight. A different
    // signed-in player must never inherit the previous player's receipt.
    if(tray.open&&(port!==window.pondOtter||(!can&&!busy&&!['reward','away'].includes(tray.dataset.view))))tray.close();
    if(unsettled&&unsettled.port!==window.pondOtter)unsettled=null;
    if(delivered&&delivered.tx.port!==window.pondOtter)delivered=null;
  }
  window.addEventListener('pond-otter-ready',queue);
  const make=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;if(value!=null)el.textContent=value;return el};
  function imageFor(path,alt){
    const badge=make('div','feed-square');
    const fallback=()=>badge.replaceChildren(make('span','feed-gem',alt));
    if(path){
      const img=new Image();img.alt='';img.draggable=false;img.onerror=fallback;img.src=path;
      badge.append(img);
    }else fallback();
    return badge;
  }
  function setup(stage,heading,sub){
    tray.dataset.view=stage;
    title.textContent=heading;hint.textContent=sub;
    list.replaceChildren();list.scrollTop=0;tip.textContent='';
    approve.hidden=back.hidden=true;approve.onclick=back.onclick=null;
    approve.disabled=false;closeTray.disabled=false;
    tray.removeAttribute('aria-busy');
    inTray('.feed-foot').textContent='消耗一条鱼 · 灵玉最高 666，鱼饵 1–3 份';
  }
  function action(button,text,fn){button.hidden=false;button.textContent=text;button.onclick=fn}
  function fail(text,uncertain){
    setup('error',uncertain?'回礼还没确认':'暂时喂不了',text);
    if(uncertain)tip.textContent='重试会核对同一次投喂。';
    action(approve,uncertain?'核对这次投喂':'刷新鱼篓',uncertain?give:loadBasket);
    action(back,'先回塘边',()=>tray.close());
  }
  async function loadBasket(){
    if(!validSession()||busy)return;
    chosen=null;
    if(unsettled)return fail('上一次投喂还没收到回执。',true);
    const token=++reader;
    setup('loading','投喂小塔','正在翻鱼篓…');
    try{
      const bag=await withTimeout(port.basket());
      if(token!==reader||!validSession())return;
      const fishes=bag.filter(f=>f&&f.instance_id!=null&&String(f.instance_id).length&&f.name);
      if(!fishes.length){
        setup('empty','鱼篓空啦','钓到鱼再来找我吧！');
        action(approve,'去钓鱼',()=>{tray.close();if(!fishing)toggle.click()});
        return;
      }
      setup('choose','投喂小塔','回礼 · 六成得灵玉，四成得鱼饵');
      list.setAttribute('aria-label','鱼篓里的渔获');
      action(approve,'先选一条鱼',give);approve.disabled=true;
      tip.textContent='鱼篓里有 '+fishes.length+' 条渔获';
      const wrap=document.createDocumentFragment();
      for(const f of fishes){
        const row=make('button','feed-fish');row.type='button';row.setAttribute('aria-pressed','false');
        const label=make('div','feed-name');
        const tag=Object.hasOwn(rank,f.rarity)?f.rarity:'common';
        const name=make('strong','',f.name);
        const rarity=make('em','',rank[tag]);rarity.dataset.grade=tag;
        const stats=make('span','',[(f.size!=null?f.size+' cm':''),f.value!=null?'可卖 '+f.value+' 灵玉':''].filter(Boolean).join(' · '));
        label.append(name,rarity,stats);
        row.append(imageFor(port.picture(f.fish_id),'鱼'),label,make('i','feed-check','✓'));
        row.onclick=()=>{
          if(busy||unsettled)return;
          const last=list.querySelector('[aria-pressed=true]');if(last)last.setAttribute('aria-pressed','false');
          row.setAttribute('aria-pressed','true');chosen=f;
          tip.textContent='将消耗 1 条'+(tag==='common'||tag==='uncommon'?'':rank[tag])+'「'+f.name+'」';
          approve.disabled=false;approve.textContent='喂给小塔';
        };
        wrap.append(row);
      }
      list.append(wrap);
    }catch{
      if(token===reader&&validSession())fail('没能打开鱼篓，请稍后再试。',false);
    }
  }
  function receipt(r,fish){
    if(r.otter_feed!==true||r.fish?.instance_id!==fish.instance_id)throw new Error('receipt');const gift=r.reward;
    if(!gift||typeof gift!=='object')throw new Error('receipt');
    const jade=gift.type==='jade',n=jade?gift.amount:gift.qty;
    if(!Number.isSafeInteger(n)||n<1||(jade&&n>666)||(!jade&&(gift.type!=='item'||!gift.name)))throw new Error('receipt');
    const name=jade?'灵玉':gift.name;
    const badge=imageFor(!jade&&itemArt.has(gift.id)?'/tang-web/assets/shop/'+gift.id+'.png':null,jade?'玉':'礼');
    const prize=make('div','feed-prize');
    prize.append(badge,make('strong','',jade?'+'+n+' 灵玉':name+' × '+n));
    const total=jade?r.profile?.points:r.profile?.bait?.[gift.id];
    return {prize,detail:(Number.isFinite(total)?(jade?'灵玉余额 '+total:'背包里有 '+total+' 份'+name):'已收到回礼')+'  ·  '+fish.name+' −1',
      thanks:jade?'这颗送你，亮不亮？':'给你，下次再一起钓！'};
  }
  let delivered=null;
  function showPrize(result,tx){
    const reward=receipt(result,tx.fish);
    unsettled=null;chosen=null;thanks=reward.thanks;
    setup('reward',result.reward.jackpot?'小塔的头奖！':'小塔的回礼',typeof result.line==='string'&&result.line?result.line:'谢谢你的'+tx.fish.name+'！');
    list.append(reward.prize);tip.textContent=reward.detail;
    action(approve,'收好回礼',()=>tray.close());action(back,'再喂一条',loadBasket);
    approve.focus({preventScroll:true});
  }
  async function give(){
    if(!validSession()||busy||(!chosen&&!unsettled))return;
    const tx=unsettled||{fish:chosen,id:port.txn(),port};
    unsettled=tx;busy=true;
    setup('giving','小塔接住啦','正在给你挑回礼…');tray.setAttribute('aria-busy','true');closeTray.disabled=true;
    list.append(imageFor(port.picture(tx.fish.fish_id),'鱼'));
    try{
      const [result]=await Promise.all([withTimeout(port.offer(tx.fish.instance_id,tx.id)),new Promise(ok=>setTimeout(ok,660))]);
      if(tx.port!==window.pondOtter||unsettled!==tx)return;
      if(!validSession()||tx.port!==port){
        if(result.ok)receipt(result,tx.fish);
        unsettled=null;
        if(result.ok)delivered={tx,result};
        return;
      }
      if(!result.ok){
        unsettled=null;
        if(result.error==='otter_absent'){
          setup('away','小塔游走啦','这次没扣鱼，留着下次见面再喂吧。');
          action(approve,'回到塘边',()=>tray.close());return;
        }
        fail(result.error==='fish_missing'?'这条鱼已不在鱼篓里了。':'这次没有投喂成功，请刷新鱼篓。',false);return;
      }
      showPrize(result,tx);
    }catch{
      if(validSession()&&tx.port===port)fail('没收到完整回执，请核对后再喂。',true);
    }finally{busy=false}
  }
  feedButton.onclick=()=>{
    if(feedButton.hidden||busy||!window.pondOtter||tray.open)return;
    port=window.pondOtter;thanks='';
    tray.showModal();
    if(delivered?.tx.port===port){
      const {tx,result}=delivered;delivered=null;showPrize(result,tx);
    }else loadBasket();
  };
  tray.addEventListener('cancel',ev=>{if(busy)ev.preventDefault()});
  closeTray.onclick=()=>{if(!busy)tray.close()};
  tray.addEventListener('click',ev=>{if(!busy&&ev.target===tray)tray.close()});
  tray.addEventListener('close',()=>{
    reader++;
    if(thanks&&port===window.pondOtter)present(thanks);
    thanks='';chosen=null;port=null;list.replaceChildren();queue();
  });

  // One independent draw per visit, unchanged by modal, resize or render events.
  let lastVisit='';
  let retryTimer=0,failures=0;
  function resumeSprites(){
    clearTimeout(retryTimer);retryTimer=0;failures=0;queue();
  }
  window.addEventListener('online',resumeSprites);
  function encounter(allowed,id,ready){
    if(!ready||!allowed||!id)return false;
    const active=window.pondOtter;
    const spot=id==='pond_bg.png'?'moonlit_pond':id.replace(/^spot_/,'').replace(/\.jpg$/,'');
    const pos=active?.position;
    const visit=(active?.player||'')+'|'+spot;
    if(lastVisit!==visit){
      lastVisit=visit;clearTimeout(retryTimer);retryTimer=0;failures=0;
    }
    return !!(pos&&pos.present&&pos.here&&pos.spot===spot&&pos.deadline>performance.now()&&!active.moving);
  }
  function sync(){
    if(scan)cancelAnimationFrame(scan);scan=0;
    const maps=root.querySelectorAll('img[alt="寻霖塘"]');
    const bg=maps[maps.length-1],cast=sel('[data-cast-btn]');
    const id=bg?.getAttribute('src')?.split('/').pop().split('?')[0];
    const idle=resting(cast);
    decorateGauge(root);
    const allowed=!!bg && !!window.pondOtter?.player;
    const modal=dialog();
    setIllustrations(maps,allowed);
    const lucky=encounter(allowed,id,maps.length===1&&bg?.complete&&bg.naturalWidth>0);
    interfaceState(allowed,idle,modal,lucky&&loaded);
    enhance(allowed,idle,modal);
    updateFeeding(lucky&&loaded,idle,modal);
    water.sync(bg,allowed);
    if(!lucky || toolsOpen || document.hidden || !allowed || !idle || maps.length!==1 || !bg.complete || !bg.naturalWidth ||
        !/^(pond_bg\.png|spot_[a-z0-9_]+\.jpg)$/.test(id)||modal)return hide();
    if(!loaded){
      if(loading||retryTimer||failures>=5)return;
      loading=true;
      art[0].src=new URL('xiaota-idle-84b0488bd1.webp',base);
      art[1].src=new URL('xiaota-swim-db380d138a.webp',base);
      art[2].src=new URL('xiaota-leap-a865f7c335.webp',base);
      Promise.all(art.map(i=>i.decode())).then(()=>{
        loading=false;loaded=true;failures=0;queue();
      },()=>{
        loading=false;hide();
        for(let i=0;i<art.length;i++)if(!art[i].naturalWidth)art[i]=new Image();
        if(++failures<5)retryTimer=setTimeout(()=>{retryTimer=0;queue()},700*2**(failures-1));
      });
      return;
    }
    const first=!layout||spot!==id;
    if(first)lane=chooseLane(id);
    const w=innerWidth,h=innerHeight;
    const obstacles=[toggle,feedButton.hidden?null:feedButton,fishing?cast:null,fishing?sel('[data-side-menu]'):null,chatPanel(),sel('[data-seats]:not(.invisible)'),sel('[data-spot-plate]')].filter(Boolean).map(bounds);
    // Fit the whole excursion in a free strip. Keep the dock and rod clear.
    let path=null,best=-1;
    // A single physical size per viewport. If swimming won't fit, float instead.
    const size=Math.round(.90*clamp(Math.min(w*.247,h*.177),64,138));
    const rail=fishing?bounds(sel('[data-side-menu]')):null;
    const rod=fishing?sel('.rod-sway'):null;
    const right=Math.min(w-8,rail&&rail.width?rail.left-4:w*.94);
    for(const yfrac of [lane,.655,.70,.605,.745,.78,.56,.81,.63,.725,.76,.68,.585]){
      const yy=h*yfrac,top=yy-size-6;
      if(top<h*.34)continue;
      let ranges=water.swimPath(bg,yy,size,Math.max(6,w*.065),right);
      for(const r of obstacles){
        if(r.bottom<top-3||r.top>yy+9||!r.width)continue;
        ranges=ranges.flatMap(([a,b])=>[[a,Math.min(b,r.left-5)],[Math.max(a,r.right+5),b]]).filter(([a,b])=>b>a);
      }
      for(const [start,end] of ranges){
        if(end-start<size+2)continue;
        // Prefer lanes entirely clear of the diagonal rod; keep a fallback for narrow screens.
        const pole=rod&&rod.offsetWidth?rod:null;
        const at=y=>pole.offsetLeft+pole.offsetWidth*(.23+clamp((y-pole.offsetTop)/pole.offsetHeight,0,1)*.70);
        const candidates=pole?[[start,Math.min(end,at(top)-6),0],[Math.max(start,at(yy)+6),end,0],[start,end,70]]:[[start,end,0]];
        for(const [l,r,penalty] of candidates){
          if(r-l<size+2)continue;
          const wide=r-l>=size*1.44+8?1.44:1;
          const half=size*wide/2+1;
          const a=l+half,b=r-half;
          const score=100+Math.min(40,(b-a)/w*100)+(wide>1?22:0)-Math.abs(yfrac-lane)*126-penalty;
          if(score>best){best=score;path={a,b,yy,size,wide}}
        }
      }
    }
    if(!path)return hide();
    if(!first && JSON.stringify(path)===JSON.stringify(layout)){
      if(!bubble.hidden)placeBubble();
      return;
    }
    layout=path;spot=id;delete bubble.dataset.draw;
    if(first){elapsed=0;gift=-10;last=0;roam=null;stationary=false}
    x=first?rand(path.a,path.b):clamp(x,path.a,path.b);y=path.yy;
    plan();
    const dpr=Math.min(2.5,devicePixelRatio||1),unit=path.size;
    canvas.width=Math.round(unit*3*dpr);canvas.height=Math.round(unit*2.7*dpr);
    canvas.style.cssText='width:'+unit*3+'px;height:'+unit*2.7+'px;left:'+(-1.5*unit)+'px;top:'+(-2.05*unit)+'px';
    c.setTransform(dpr,0,0,dpr,unit*1.5*dpr,unit*2.05*dpr);
    if(!host.isConnected)document.body.appendChild(host);
    if(!raf)raf=requestAnimationFrame(tick);
  }
  function hide(){
    feedButton.hidden=true;
    water.leave();
    cancelAnimationFrame(raf);raf=0;layout=null;host.remove();bubble.hidden=true;
  }
  function present(thanks){
    if(!layout || (!thanks && elapsed-gift<.65))return;
    gift=elapsed;plan();
    bubble.textContent=thanks||lines[serial++%lines.length];
    if(!raf)raf=requestAnimationFrame(tick);
  }
  btn.addEventListener('click',()=>present());
  // Equal visual head widths: the idle head occupies 368/384 of a frame
  // versus about 268/456 of a swimming frame drawn at 1.44x.
  const restScale=.87;
  function placeBubble(){
    const w=innerWidth, h=innerHeight, size=layout.size*(submerged()?1:restScale);
    bubble.style.fontSize=w<360?'12px':'14px';
    const pane=bounds(chatPanel());
    const narrow=pane&&pane.bottom>y-size-50&&x>pane.right&&w-pane.right<265;
    bubble.style.whiteSpace=narrow?'normal':'nowrap';
    bubble.style.width=narrow?Math.max(46,Math.min(100,w-pane.right-79))+'px':'max-content';
    bubble.style.padding=narrow?'5px 6px':'6px 13px';
    bubble.style.textAlign='center';
    const half=bubble.offsetWidth/2+6;
    const center=narrow?clamp(x,pane.right+half,w-48-half):clamp(x,half,w-half);
    const chat=bounds(chatPanel());
    const rect=fishing?sel('[data-cast-btn]')?.getBoundingClientRect():toggle.getBoundingClientRect();
    const belowRoom=rect&&y+60>=rect.top?rect.left-4:w;
    const below=!!(!narrow && chat && center-half<chat.right+4 && y-size-54<chat.bottom+5 && y+60<h && 2*half<belowRoom);
    const crowded=!narrow && chat && !below && center-half<chat.right+4 && y-size-54<chat.bottom+5;
    const safe=below?clamp(center,half,belowRoom-half):crowded?clamp(chat.right+half+6,half,w-half):center;
    bubble.classList.toggle('below',below);
    bubble.style.top=(below?bubble.offsetHeight+14:-size-12)+'px';
    bubble.style.left=(safe-x)+'px';
    bubble.style.setProperty('--shift',clamp(x-safe,-half+20,half-20)+'px');
    if(crowded&&safe-half<chat.right)bubble.style.visibility='hidden';
    else bubble.style.visibility='visible';
  }
  let stationary=false;
  btn.addEventListener('pointerdown',()=>{stationary=true});
  for(const evt of ['pointerup','pointercancel','pointerleave'])btn.addEventListener(evt,()=>{stationary=false});
  // Deep scenes have no surface. Use full-body cels throughout, including turns and gifts.
  const deepArt=["dive-rest.webp", "dive-swim.webp"].map(src=>{const i=new Image();i.src=new URL(src,base);return i});
  let wet=false,turn=0,lastWet=0;
  function renderDive(u,wide,still,swim,show,g,dt,moving,progress,yy,t) {
    const ready=deepArt.every(im=>im.complete&&im.naturalWidth);
    const going=swim&&ready;
    const artNow=going?deepArt[1]:deepArt[0];
    const useFrame=going?Math.floor(Math.max(moving,0)*6)%6:show?(g<.4?1:g<1.38?2:g<2.55?3:2):still?0:[0,1,0,1,0,0][Math.floor(t*.93)%6];
    const lift=still?0:Math.sin(t*1.55)*u*.075+Math.sin(t*.67)*u*.088;
    const kick=going?u*.14*Math.sin(progress*Math.PI*2):0;
    if(!wet||still||elapsed<lastWet){turn=going?1:0;wet=true}
    lastWet=elapsed;
    turn+=((going?1:0)-turn)*(1-Math.exp(-dt*9));
    const width=going?u*Math.min(1.52,wide):u*.86;
    const height=going?width*132/280:width*274/162;
    const cy=yy-.52*u+lift+kick;
    y=cy+height/2;
    host.style.transform='translate3d('+x.toFixed(2)+'px,'+cy.toFixed(2)+'px,0)';
    const hitw=Math.max(44,width),hith=Math.max(44,height);
    const key='d'+width+'/'+height;
    if(btn.dataset.w!==key){
      btn.dataset.w=key;btn.style.cssText='width:'+hitw+'px;height:'+hith+'px;left:'+(-hitw/2)+'px;top:'+(-hith/2)+'px';
    }
    bubble.hidden=!show||g<.24||g>3.95;
    if(!bubble.hidden){
      if(bubble.dataset.draw!==String(gift)){placeBubble();bubble.dataset.draw=String(gift)}
      bubble.style.top=(bubble.classList.contains('below')?bubble.offsetHeight+height*.5+12:-height*.5-11)+'px';
    }
    c.setTransform(canvas.width/(3*u),0,0,canvas.height/(2.7*u),canvas.width/2,canvas.height/2);
    canvas.style.top=(-1.35*u)+'px';
    c.clearRect(-1.51*u,-1.36*u,3.02*u,2.72*u);
    c.save();
    if(going)c.scale(dir,1);
    if(!still)c.rotate(going?.085*Math.cos(progress*2*Math.PI):.053*Math.sin(t*1.55));
    if(ready){
      const cols=going?3:2,cw=artNow.naturalWidth/cols,ch=artNow.naturalHeight/2;
      c.drawImage(artNow,(useFrame%cols)*cw,Math.floor(useFrame/cols)*ch,cw,ch,-width/2,-height/2,width,height)
    }else{
      c.drawImage(art[2],0,0,art[2].width/2,art[2].height/2,-u*.58,-u*.58,u*1.16,u*1.16)
    }
    c.globalCompositeOperation='source-atop';
    const wash=c.createLinearGradient(0,-height/2,0,height/2);
    wash.addColorStop(0,'rgba(155,233,255,.16)');wash.addColorStop(.45,'rgba(57,162,215,.025)');wash.addColorStop(1,'rgba(11,90,165,.21)');
    c.fillStyle=wash;c.fillRect(-width,-height,width*2,height*2);c.restore();
    if(!still)for(let j=0;j<6;j++){
      const p=(t*.33+j*.17)%1;
      const bx=(going?dir*(width*.30-p*u*.96):u*(.29+.2*p)*(j%2?1:-1))+Math.sin(p*5.8+j)*u*.066;
      const by=-(going?.08:.26)*u-p*u*.89;
      const r=u*(.009+.021*p+.007*(j%3));
      c.globalAlpha=(1-p)*.76;
      c.beginPath();c.arc(bx,by,r,0,Math.PI*2);c.strokeStyle='#a9e4ff';c.lineWidth=.8;c.stroke();
      c.beginPath();c.arc(bx-r*.28,by-r*.4,r*.29,0,Math.PI*2);c.fillStyle='#f2ffff';c.fill();c.globalAlpha=1;
    }
    if(!still||show)raf=requestAnimationFrame(tick);
  }

  function tick(now){
    raf=0;if(!layout)return;
    if(now-prev<32){raf=requestAnimationFrame(tick);return}
    const dt=last?Math.min(.085,(now-last)/1000):0;
    last=prev=now;elapsed+=dt;
    const {a,b,yy,size:u,wide}=layout;
    const g=elapsed-gift,show=g<4.4,still=reduce.matches;
    if(!still&&!show&&!stationary&&!btn.matches(':focus-visible')){
      roam.age+=dt;
      if(roam.age>roam.rest+roam.duration+.47)plan();
    }
    const moving=roam.age-roam.rest;
    const travel=clamp(moving/roam.duration,0,1);
    if(!still&&!show)x=roam.from+(roam.to-roam.from)*ease(travel);
    const waterBelow=submerged();
    const swim=!still&&!show&&moving>=0&&moving<roam.duration&&wide>1.1;
    if(waterBelow){renderDive(u,wide,still,swim,show,g,dt,moving,travel,yy,still?0:elapsed);return}
    wet=false;
    const leap=swim?moving-roam.jump:-20;
    const inAir=leap>-.43 && leap<.43;
    const t=still?0:elapsed;
    const bob=still?0:sin(t*2.45)*1.65+sin(t*1.8)*1.1;
    y=yy+bob;
    let depth=still?0:Math.max(1-ease(t/.63),show?.26*(1-ease(g/.3)):0);
    if(!still&&!show&&wide>1.1){
      depth=Math.max(depth,1-ease(Math.min(Math.abs(moving),Math.abs(moving-roam.duration))/.39));
      if(!inAir)depth=Math.max(depth,1-ease((Math.abs(leap)-.43)/.24));
    }
    const frame=swim?(t%3.3>3.13?3:[0,1,2,0][Math.floor(t*3.5)%4]):
      show?(g<.38?1:g<1.1?2:g<2.45?3:2):still?1:roam.age<roam.blink?0:
      roam.age<roam.rest*.67?1:roam.age<roam.rest-.28?2:3;
    const img=art[+swim],sw=img.width/2,sh=img.height/2,iw=u*(swim?wide:restScale),ih=iw*sh/sw;
    const cx=frame%2*sw,cy=(frame>>1)*sh;
    const bottom=ih*depth,vis=ih-bottom;
    water.motion(x,y,iw,dir,swim,inAir,depth);
    host.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    const hitWidth=swim?iw:u,hitHeight=Math.max(44,swim?ih:u);
    if(btn.dataset.w!==String(hitWidth)||btn.dataset.pose!==(swim?'swim':'rest')){
      btn.dataset.w=String(hitWidth);btn.dataset.pose=swim?'swim':'rest';
      btn.style.cssText='left:'+(-hitWidth/2)+'px;top:'+(-hitHeight+4)+'px;width:'+hitWidth+'px;height:'+hitHeight+'px';
    }
    bubble.hidden=!show || g<.24 || g>3.95;
    if(!bubble.hidden && bubble.dataset.draw!==String(gift)){placeBubble();bubble.dataset.draw=String(gift)}
    c.clearRect(-1.55*u,-2.06*u,3.1*u,2.74*u);
    if(inAir){
      const phase=(leap+.43)/.86;
      const j=phase<.37?0:phase<.52?1:phase<.67?2:3;
      const jump=art[2],side=jump.width/2;
      const len=u*Math.min(1.36,wide);
      const high=1-4*(phase-.5)**2;
      const mid=waterBelow?-.24*u-high*.68*u:len*.5-high*(len*.5+u*roam.height);
      c.save();c.scale(dir,1);
      if(!waterBelow){c.beginPath();c.rect(-len,-2.05*u,len*2,2.05*u);c.clip()}
      c.drawImage(jump,(j%2)*side,(j>>1)*side,side,side,-len/2,mid-len/2,len,len);
      c.restore();
      btn.style.transform='translateY('+Math.min(0,mid+ih*.45)+'px)';
    }else{
    btn.style.transform='';
    c.save();if(swim&&dir<0)c.scale(-1,1);
    if(vis>.1){
      // A lifted, rippling meniscus hides the straight bottom of each frame.
      const emerge=ease((1-depth)*3.7);
      const sway=swim?.65:1,edgeUnit=swim?u:iw;
      const cut=(frac)=>{
        const edge=frac*frac;
        const ripple=sin(frac*6.2+2.3*t)+.54*sin(frac*13-3.7*t+.33)+.30*sin(frac*19+4.1*t);
        return edgeUnit*(-.034 - edge*.05*sway + .010*ripple + .007*cos(2.6*t));
      };
      function surface(start,end,offset){
        c.beginPath();
        for(let n=0;n<=36;n++){
          const f=start+(end-start)*n/36;
          c.lineTo(f*iw*.5,cut(f)+offset);
        }
      }
      c.drawImage(img,cx,cy,sw,sh,-iw/2,-vis,iw,ih);
      c.globalCompositeOperation='destination-out';
      // Fade just the last few strands into the actual water behind the sprite.
      for(const [off,opacity] of [[-.019,.14],[-.01,.29],[0,.55],[.009,1]]){
        surface(-1.08,1.08,off*u);
        c.lineTo(iw*.54,ih+1);c.lineTo(-iw*.54,ih+1);
        c.globalAlpha=opacity;c.fill();
      }
      c.globalCompositeOperation='source-over';
      if(emerge>0){
        const reach=(swim?.96:.84)*(.44+.56*emerge);
        const light=c.createLinearGradient(-iw*.53,0,iw*.53,0);
        light.addColorStop(0,'#eaffff00');light.addColorStop(.13,'#ecffffb8');
        light.addColorStop(.38,'#ecffff77');light.addColorStop(.53,'#eaffff37');
        light.addColorStop(.77,'#f5ffffae');light.addColorStop(1,'#faffff00');
        c.globalAlpha=emerge;c.strokeStyle=light;c.lineWidth=Math.max(1,u*.014);c.lineCap='round';
        surface(-reach-.14,reach+.14,0);c.stroke();
        for(const side of [-1,1]){
          const z=.5+.5*sin(3*t+side*2.7);
          surface(side*reach*(.48+.12*z),side*(reach+.15),u*(.024+.008*z));
          c.globalAlpha=emerge*(.6+.4*z);c.lineWidth=Math.max(.75,u*.01);c.stroke();
        }
      }
    }
    c.restore();
    }
    if(show&&!still&&g<2){
      const sparkleUnit=u*restScale;
      for(let i=0;i<7;i++){
        const z=clamp((g-.09*i)/1.18,0,1);
        if(z===0||z===1)continue;
        const dx=(i%2?-1:1)*sparkleUnit*(.34+.33*z+.07*sin(i*7)),dy=-sparkleUnit*(.13+z*(.65+.25*cos(i)));
        c.save();c.translate(dx,dy);c.scale(1,1.45);c.fillStyle='#fff5af';
        const r=sin(PI*z)*sparkleUnit*.059;
        c.beginPath();for(let a=0;a<8;a++){const angle=a*PI/4,l=a%2?r*.29:r;c.lineTo(l*cos(angle),l*sin(angle))}c.fill();c.restore();
      }
    }
    if(!still||show)raf=requestAnimationFrame(tick);
  }
  // No observer on our own shadow tree. Only idle changes or real layout changes matter.
  const mo=new MutationObserver(queue);
  mo.observe(root,{subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:['src','aria-hidden']});
  root.addEventListener('load',queue,true);
  window.addEventListener('resize',queue);
  document.addEventListener('visibilitychange',()=>document.hidden?hide():queue());
  reduce.addEventListener('change',()=>{queue();if(!raf&&layout)raf=requestAnimationFrame(tick)});
  queue();
})();
