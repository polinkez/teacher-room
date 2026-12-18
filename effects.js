(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const symbols = '↗↖∗✳◈/×+·°⌗';
  let started = false;
  const clamp = (n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  function boot() {
    if (started || !document.querySelector('.hero__nav')) return;
    started = true;
    // Fixed-width glyph scramble: never touch arrow glyphs or layout geometry.
    document.querySelectorAll('[data-scramble], [data-morph]').forEach(node => {
      const original=node.textContent.trim();
      if(!original) return;
      const safeOriginal=[...original];
      const isAnchor=node.matches('a');
      node.setAttribute('aria-label',original);
      const fixedWidth=node.getBoundingClientRect().width;
      if(fixedWidth>0){node.style.display='inline-block';node.style.width=Math.ceil(fixedWidth)+'px';node.style.whiteSpace='nowrap';}
      let raf=0;
      let lastTick=0;
      const play=()=>{
        if(reduced.matches) return;
        cancelAnimationFrame(raf);
        const start=performance.now();
        const duration=isAnchor?430:480;
        const loop=(time)=>{
          const p=clamp((time-start)/duration);
          if(time-lastTick>32 || p===1){
            lastTick=time;
            const locked=Math.floor(p*safeOriginal.length);
            node.textContent=safeOriginal.map((l,i)=>l===' '||l==='\u00a0'||i<locked?l:symbols[Math.floor(Math.random()*symbols.length)]).join('');
          }
          if(p<1)raf=requestAnimationFrame(loop);
          else node.textContent=original;
        };
        raf=requestAnimationFrame(loop);
      };
      const reset=()=>{cancelAnimationFrame(raf);node.textContent=original;};
      (isAnchor?node:node.closest('button')||node).addEventListener('mouseenter',play);
      (isAnchor?node:node.closest('button')||node).addEventListener('mouseleave',reset);
      node.addEventListener('focusin',play);
      node.addEventListener('focusout',reset);
    });
    // Kinetic typography: words rise individually out of masks, following the reference videos.
    // Never use a clip-path on the heading itself; it clips tall glyphs and overflows.
    const revealEls=[...document.querySelectorAll('[data-reveal], [data-copy-reveal]')];
    if(!reduced.matches){
      revealEls.forEach(el=>{
        let count=0;
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        const textNodes=[];
        while(walker.nextNode()) textNodes.push(walker.currentNode);
        textNodes.forEach(node=>{
          const str=node.nodeValue||'';
          if(!str.trim())return;
          const fragment=document.createDocumentFragment();
          for(const token of str.split(/(\s+)/)){
            if(!token)continue;
            if(/^\s+$/.test(token)){fragment.append(document.createTextNode(token));continue;}
            const outer=document.createElement('span');outer.className='word-reveal-mask';
            const inner=document.createElement('span');inner.className='word-reveal';
            inner.style.setProperty('--word-i',String(count++));inner.textContent=token;
            outer.append(inner);fragment.append(outer);
          }
          node.replaceWith(fragment);
        });
      });
    }
    const obs='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');obs.unobserve(e.target);}});
    },{threshold:.08,rootMargin:'0px 0px -3% 0px'}):null;
    revealEls.forEach(el=>obs?obs.observe(el):el.classList.add('in-view'));
    const checkReveals=()=>revealEls.forEach(el=>{
      if(el.classList.contains('in-view'))return;
      const r=el.getBoundingClientRect();
      if(r.top<innerHeight*.95 && r.bottom>0)el.classList.add('in-view');
    });
    window.addEventListener('scroll',checkReveals,{passive:true});
    window.addEventListener('resize',checkReveals);
    requestAnimationFrame(checkReveals);

    // Create a static mosaic from each chapter's ORIGINAL image. Scroll reveal
    // progressively enlarges the image and fades the mosaic: no hard swap.
    document.querySelectorAll('.chapter__image').forEach(box=>{
      const img=box.querySelector('img');
      if(!img||reduced.matches)return;
      const cv=document.createElement('canvas');cv.className='media-mosaic';cv.setAttribute('aria-hidden','true');box.append(cv);
      let width=0,height=0;
      const draw=()=>{
        const w=Math.round(box.clientWidth),h=Math.round(box.clientHeight);
        if(!w||!h||!img.naturalWidth)return;
        if(w===width&&h===height)return;
        width=w;height=h;cv.width=w;cv.height=h;
        const tiny=document.createElement('canvas');
        tiny.width=Math.max(2,Math.round(w/24));tiny.height=Math.max(2,Math.round(h/24));
        const tinyCtx=tiny.getContext('2d',{alpha:true});
        tinyCtx.drawImage(img,0,0,tiny.width,tiny.height);
        const ctx=cv.getContext('2d',{alpha:true});
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(tiny,0,0,w,h);
      };
      img.addEventListener('load',draw);
      if(img.complete)draw();
      window.addEventListener('resize',()=>{width=0;draw();},{passive:true});
    });

    // Smooth particle field following cursor across the icon's ALPHA footprint.
    // No harsh circular mask; translucent small squares decay individually.
    document.querySelectorAll('.pixel-hover').forEach(box=>{
      const img=box.querySelector('img');
      if(!img||reduced.matches)return;
      const canvas=document.createElement('canvas');
      canvas.className='pixel-hover__canvas';canvas.setAttribute('aria-hidden','true');box.append(canvas);
      const ctx=canvas.getContext('2d',{alpha:true});
      let w=0,h=0,raf=0,active=false,touch=false;
      let px=0,py=0,tx=0,ty=0;const particles=[];
      const resize=()=>{w=box.clientWidth;h=box.clientHeight;canvas.width=Math.max(1,Math.round(w*devicePixelRatio));canvas.height=Math.max(1,Math.round(h*devicePixelRatio));ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);};
      function tick(){
        if(!w||!h)resize();
        ctx.clearRect(0,0,w,h);
        px+=(tx-px)*.19;py+=(ty-py)*.19;
        if(active){for(let i=0;i<4;i++){
          const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*48;
          particles.push({x:px+Math.cos(a)*r,y:py+Math.sin(a)*r,sz:3+Math.random()*7,vx:(Math.random()-.5)*.8,vy:-.3-Math.random()*.7,life:1,shade:Math.random()});
        }}
        for(let i=particles.length-1;i>=0;i--){
          const q=particles[i];q.life-=.035;q.x+=q.vx;q.y+=q.vy;
          if(q.life<=0){particles.splice(i,1);continue;}
          const grad=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,q.sz*2.6);
          const c=q.shade>.67?'177,162,255':q.shade>.3?'255,122,99':'248,246,236';
          grad.addColorStop(0,`rgba(${c},${(.2*q.life).toFixed(3)})`);grad.addColorStop(1,`rgba(${c},0)`);
          ctx.fillStyle=grad;ctx.fillRect(q.x-q.sz*2,q.y-q.sz*2,q.sz*4,q.sz*4);
        }
        if(active||particles.length||Math.abs(px-tx)+Math.abs(py-ty)>1)raf=requestAnimationFrame(tick); else raf=0;
      }
      box.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;resize();active=true;const r=box.getBoundingClientRect();tx=px=e.clientX-r.left;ty=py=e.clientY-r.top;if(!raf)raf=requestAnimationFrame(tick);});
      box.addEventListener('pointermove',e=>{if(!active)return;const r=box.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;if(!raf)raf=requestAnimationFrame(tick);});
      box.addEventListener('pointerleave',()=>{active=false;});
      window.addEventListener('resize',resize,{passive:true});
    });
  }
  document.addEventListener('DOMContentLoaded',boot);
  window.addEventListener('teacher:ready',boot);
  if(document.readyState!=='loading')requestAnimationFrame(boot);
})();
