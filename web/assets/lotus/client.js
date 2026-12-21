// The public client supplies its own authenticated transport and React runtime.
export function useOtter(h, player, request, getBasket, newTxn, picture, setProfile, setSpot, refresh) {
  h.useEffect(()=>{
    if(!player)return;
    let active=true,serial=null,version=0;
    let schedule=0,tickId=0,sequence=0,failed=0;
    const emit=()=>window.dispatchEvent(new Event('pond-otter-ready'));
    function resetLocation(){
      port.position=null;
      clearTimeout(schedule);clearTimeout(tickId);
      ++sequence;
      emit();
    }
    async function locate(){
      if(!active||port.moving||document.hidden)return;
      clearTimeout(schedule);clearTimeout(tickId);
      const version=++sequence,started=performance.now();
      const backoff=()=>{
        if(!active||version!==sequence)return;
        resetLocation();
        schedule=setTimeout(locate,Math.min(30000,1200*2**Math.min(5,failed++)));
      };
      tickId=setTimeout(backoff,11000);
      try{
        const result=await request("otter");
        if(!active||version!==sequence)return;
        clearTimeout(tickId);
        if(!result.ok||!Number.isFinite(result.until)||!Number.isFinite(result.server_time))return backoff();
        const ms=Math.max(250,(result.until-result.server_time)*1000-(performance.now()-started)/2+90);
        failed=0;
        port.position={present:result.present===true,spot:result.spot,here:result.here===true,until:result.until,deadline:performance.now()+ms};
        emit();
        schedule=setTimeout(()=>{resetLocation();locate()},ms);
      }catch{backoff()}
    }
    async function move(spot){
      if(!active||port.moving||serial!==null)return null;
      port.moving=true;
      resetLocation();
      let timeout;
      try{
        const result=await Promise.race([request('move',{method:'POST',body:{spot}}),new Promise((_,fail)=>{timeout=setTimeout(()=>fail(Error('timeout')),13000)})]);
        if(!active||!result?.ok||result.spot!==spot||result.profile?.player!==player)return result?.ok?null:result;
        setProfile(prev=>({...prev,...result.profile}));setSpot(spot);
        return result;
      }finally{
        clearTimeout(timeout);port.moving=false;
        if(active)locate();
      }
    }
    const wake=()=>{if(!document.hidden){resetLocation();locate()}};
    document.addEventListener('visibilitychange',wake);
    window.addEventListener('online',wake);
    window.addEventListener('pageshow',wake);

    const port={move,locate,position:null,moving:false,
      player, txn:newTxn, picture,
      async basket(){
        const res=await getBasket();
        if(!active || !res?.ok || !Array.isArray(res.bag))throw new Error('basket');
        return res.bag;
      },
      async offer(instance_id, client_txn_id){
        if(!active || (serial!==null && serial!==client_txn_id))throw new Error('busy');
        serial=client_txn_id;const requestVersion=++version;
        try {
          const res=await request("otter_feed",{method:"POST",body:{instance_id,client_txn_id}});
          if(!active || requestVersion!==version || !res || typeof res.ok!=='boolean')throw new Error('unconfirmed');
          if(res.profile?.player && res.profile.player!==player)throw new Error('profile');
          if(res.profile)setProfile(prev=>({...prev,...res.profile}));
          if(res.error==='otter_absent'){resetLocation();locate()}
          if(res.ok)refresh();
          return res;
        } finally {if(requestVersion===version)serial=null}
      }
    };
    window.pondOtter=port;locate();
    window.dispatchEvent(new Event('pond-otter-ready'));
    return ()=>{active=false;clearTimeout(schedule);clearTimeout(tickId);
      document.removeEventListener('visibilitychange',wake);
      window.removeEventListener('online',wake);
      window.removeEventListener('pageshow',wake);
      if(window.pondOtter===port){delete window.pondOtter;window.dispatchEvent(new Event('pond-otter-ready'))}};
  },[player]);
}

export function makeStream(h, s, toneFor, rarities, tiers, locationName, Celebration) {
  return function PondStream({feed}){
    const mount=h.useRef(null),push=h.useRef(null);
    const [flash,celebrate]=h.useState(null);
    h.useLayoutEffect(()=>{
      const layer=mount.current,root=document.getElementById('root');
      const seen=new Set(),pending=[],active=new Map();
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      let frame=0,timer=0,columns=0,width=0,step=40,paused=true,dead=false,grandTimer=0;
      const label=(s,cls='')=>{const e=document.createElement('span');e.textContent=s;e.className=cls;return e};
      const rect=sel=>{const el=root.querySelector(sel);if(!el)return null;
        const css=getComputedStyle(el);return css.visibility==='hidden'||css.opacity==='0'||css.display==='none'?null:el.getBoundingClientRect()};
      function layout(){
        frame=0;if(dead)return;
        const W=innerWidth,H=innerHeight;
        const plate=rect('[data-spot-plate]'),rail=rect('[data-side-menu]'),tab=rect('[data-chan-handle][aria-hidden=false]');
        const drawer=rect('[data-chan][aria-hidden=false]');
        const top=Math.ceil(Math.max(H*.1,plate?.bottom||0,rect('[data-resource-bar]')?.bottom||0,rect('[data-spot-plate]+div:not([data-chan])')?.bottom||0))+10;
        let l=Math.ceil(Math.max(6,(tab?.right||0)+3)),r=Math.floor(Math.min(W-6,rail?.left??W)-5);
        let bottom=Math.floor(H*.485);
        if(drawer&&drawer.bottom>top){
          if(r-drawer.right>238)l=Math.max(l,Math.ceil(drawer.right)+5);
          else bottom=Math.min(bottom,Math.floor(drawer.top)-4);
        }
        const stride=W<640?38:42;
        const count=Math.max(0,Math.min(W<640?3:4,Math.floor((bottom-top)/stride)));
        const span=Math.max(0,r-l);
        const stop=document.hidden||!plate||!count||span<160||root.classList.contains('xt-view')||!!root.querySelector('.parchment,#fish-card-img,[role="dialog"]')||root.classList.contains('all-tools');
        if(span!==width||stride!==step||count!==columns||reduced.matches!==layer.classList.contains('quiet-motion')){
          const again=[];
          for(const entry of active.values()){
            entry.anim.cancel();entry.el.remove();again.push(entry.item);
          }
          pending.unshift(...again);active.clear();clearTimeout(timer);timer=0;
        }
        width=span;columns=count;step=stride;paused=stop;
        layer.classList.toggle('quiet-motion',reduced.matches);
        Object.assign(layer.style,{top:top+'px',height:step*count+'px',left:l+'px',width:span+'px',visibility:stop?'hidden':'visible'});
        for(const entry of active.values())if(paused)entry.anim.pause();else if(entry.anim.playState==='paused')entry.anim.play();
        if(!paused)pump();
      }
      function schedule(){if(!frame&&!dead)frame=requestAnimationFrame(layout)}
      function pump(){
        if(dead||paused||timer||!pending.length)return;
        const free=Array.from({length:columns},(_,i)=>i).filter(n=>!active.has(n));
        if(!free.length)return;
        const lane=free[Math.floor(Math.random()*free.length)],item=pending.shift();
        const tone=toneFor(item.tier),junk=item.tier==='junk';
        const el=document.createElement('div');
        el.className='danmaku-bar pond-bullet font-song';el.dataset.tier=item.tier;
        el.style.top=(lane*step+3)+'px';
        el.style.setProperty('--ink',tone.accent);
        el.append(label(junk?'杂物':rarities[item.tier],'bullet-grade'),label(item.name,'bullet-who'));
        const loc=item.loc?'在'+item.loc:'';
        el.append(label(junk?loc+'捞到了杂物':loc+'钓起了'));
        if(!junk)el.append(label(item.fish,'bullet-fish'));
        layer.append(el);
        const pixels=el.getBoundingClientRect().width,chars=Array.from(el.textContent).length;
        const seconds=Math.max(10,6+chars*.30,(width+pixels+16)/Math.min(90,Math.max(40,width/7.5)));
        const still=reduced.matches;
        const frames=still?[{opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.94},{opacity:0}]:
          [{transform:'translate3d('+(width+8)+'px,0,0)'},{transform:'translate3d('+(-pixels-8)+'px,0,0)'}];
        const anim=el.animate(frames,{duration:1000*(still?Math.max(6,chars*.34):seconds),easing:'linear',fill:'both'});
        active.set(lane,{el,anim,item});
        if(tone.grand&&!item.flashed&&!still){
          item.flashed=true;celebrate({tier:item.tier,key:item.id});
          clearTimeout(grandTimer);grandTimer=setTimeout(()=>celebrate(null),1800);
        }
        anim.onfinish=()=>{
          if(dead||active.get(lane)?.anim!==anim)return;
          el.remove();active.delete(lane);pump();
        };
        timer=setTimeout(()=>{timer=0;pump()},780);
      }
      push.current=items=>{
        if(!items?.length)return;
        for(const it of items){
          if(it.type!=='cast'||typeof it.id!=='number'||it.id<=0||seen.has(it.id))continue;
          seen.add(it.id);

          const tier=it.kind==='junk'?'junk':it.kind==='fish'&&Object.hasOwn(tiers,it.rarity)?it.rarity:null;
          if(!tier)continue;
          pending.push({id:it.id,tier,loc:locationName(it.text),fish:it.fish||'神秘之鱼',name:it.name||it.player||'塘友'});
        }

        while(seen.size>512)seen.delete(seen.values().next().value);
        if(pending.length>12)pending.splice(0,pending.length-12);
        schedule();
      };
      const ro=new ResizeObserver(schedule);
      for(const el of root.querySelectorAll('[data-spot-plate],[data-resource-bar],[data-chan],[data-side-menu]'))ro.observe(el);
      const mo=new MutationObserver(changes=>{if(changes.some(v=>v.target!==layer&&!layer.contains(v.target)))schedule()});
      mo.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-hidden']});
      window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
      root.addEventListener('transitionend',schedule);reduced.addEventListener('change',schedule);
      document.fonts.ready.then(schedule);layout();
      return ()=>{dead=true;push.current=null;ro.disconnect();mo.disconnect();cancelAnimationFrame(frame);
        clearTimeout(timer);clearTimeout(grandTimer);for(const e of active.values())e.anim.cancel();layer.replaceChildren();
        window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',schedule);
        root.removeEventListener('transitionend',schedule);reduced.removeEventListener('change',schedule)};
    },[]);
    h.useEffect(()=>push.current?.(feed),[feed]);
    return s.jsxs(s.Fragment,{children:[flash&&s.jsx(Celebration,{tier:flash.tier},flash.key),s.jsx("div",{ref:mount,"data-danmaku":true,"aria-hidden":true,className:"pond-stream"})]});
  }
}
