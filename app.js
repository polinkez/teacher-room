(() => {
  'use strict';
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const topics=document.querySelector('.topics-scene');
  const topicTrack=document.querySelector('.topics__track');
  const topicRows=[...document.querySelectorAll('[data-topic]')];
  const progressText=document.querySelector('.topics__progress');
  const program=document.querySelector('.program-scene');
  const deck=document.querySelector('.chapters');
  const cards=[...document.querySelectorAll('[data-chapter]')];
  const media=window.matchMedia('(max-width:760px)');
  let raf=0;
  let smallSelected=0;
  function progress(el){const rect=el.getBoundingClientRect();return clamp(-rect.top/Math.max(1,rect.height-window.innerHeight));}
  function update(){
    raf=0;
    updateParallax();
    if(media.matches) return;
    const t=progress(topics)*4;
    topicTrack.style.transform=`translate3d(0, ${-((t+.5)*(topicRows[0]?.getBoundingClientRect().height||112))}px, 0)`;
    const activeTopic=Math.round(t);
    progressText.textContent=`${String(activeTopic+1).padStart(2,'0')} / 05`;
    topicRows.forEach((row,i)=>{
      const distance=Math.abs(i-t);
      row.style.opacity=String(clamp(1-distance*.44,.08,1));
      row.classList.toggle('is-active',i===activeTopic);
      row.setAttribute('aria-current',i===activeTopic?'step':'false');
    });
    const p=progress(program)*4;
    const activeCard=Math.round(p);
    const deckHeight=deck.getBoundingClientRect().height;
    const tabHeight=parseFloat(getComputedStyle(deck).getPropertyValue('--chapter-tab'))||58;
    cards.forEach((card,i)=>{
      const travel=i===0?1:clamp(p-(i-1));
      const eased=travel*travel*(3-2*travel);
      const bottomY=deckHeight-(cards.length-i)*tabHeight;
      const y=i===0?0:bottomY*(1-eased);
      card.style.transform=`translate3d(0, ${Math.round(y)}px, 0)`;
      card.style.zIndex=String(i+1);
      // Text is already inside each colored panel, and is covered naturally
      // by the next rising panel rather than swapped abruptly.
      const reveal=i===0?1:clamp((travel-.10)/.75);
      card.style.setProperty('--photo-progress',String(reveal));
      const active=i===activeCard;
      card.classList.toggle('is-active',active);
      card.querySelector('.chapter__heading').setAttribute('aria-expanded',String(active));
      card.querySelector('.chapter__content').setAttribute('aria-hidden','false');
    });
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(update);}
  function resetMobile(){
    if(media.matches){
      topicTrack.style.transform='';
      topicRows.forEach(r=>r.style.opacity='');
      cards.forEach((card,i)=>{
        card.style.transform=''; card.style.removeProperty('--photo-progress');
        card.classList.toggle('is-active',i===smallSelected);
        card.querySelector('.chapter__heading').setAttribute('aria-expanded',String(i===smallSelected));
      });
    } else schedule();
  }
  cards.forEach((card,i)=>{
    card.querySelector('.chapter__heading').addEventListener('click',()=>{
      if(media.matches){smallSelected=i;resetMobile();return;}
      const top=window.scrollY+program.getBoundingClientRect().top;
      const travel=Math.max(0,program.offsetHeight-window.innerHeight);
      window.scrollTo({top:top+travel*i/(cards.length-1),behavior:'smooth'});
    });
  });
  document.querySelectorAll('.faq__item').forEach(item=>{
    const button=item.querySelector('button');
    button.addEventListener('click',()=>{
      const opening=button.getAttribute('aria-expanded')!=='true';
      document.querySelectorAll('.faq__item').forEach(other=>{
        other.classList.remove('is-open');
        other.querySelector('button').setAttribute('aria-expanded','false');
        other.querySelector('.faq__answer').setAttribute('aria-hidden','true');
      });
      if(opening){item.classList.add('is-open');button.setAttribute('aria-expanded','true');item.querySelector('.faq__answer').setAttribute('aria-hidden','false');}
    });
  });
  // Subtle parallax on art only, never on a sticky container.
  const hero=document.querySelector('.hero');
  const signup=document.querySelector('.signup');
  const programArt=document.querySelector('.program');
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  function updateParallax(){
    if(media.matches||reduced.matches){
      hero.style.setProperty('--hero-shift','0px');
      signup.style.setProperty('--flower-shift','0px');
      programArt.style.setProperty('--photo-shift','0px');
      return;
    }
    const heroBox=hero.getBoundingClientRect();
    hero.style.setProperty('--hero-shift',Math.round(clamp(-heroBox.top/Math.max(1,heroBox.height))*26)+'px');
    const s=signup.getBoundingClientRect();
    if(s.top<innerHeight+200&&s.bottom>-200){
      const factor=clamp((innerHeight*.5-(s.top+s.height/2))/innerHeight,-1,1);
      signup.style.setProperty('--flower-shift',Math.round(factor*16)+'px');
    }
    const a=programArt.getBoundingClientRect();
    if(a.top<innerHeight&&a.bottom>0){
      const factor=clamp((innerHeight*.5-(a.top+a.height/2))/innerHeight,-1,1);
      programArt.style.setProperty('--photo-shift',Math.round(factor*10)+'px');
    }
  }
  // Configure a live endpoint before publishing. Without one, do not claim the email was saved.
  const SIGNUP_ENDPOINT='';
  const form=document.querySelector('#signup-form');
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const feedback=form.querySelector('.signup__feedback');
    const button=form.querySelector('button[type="submit"]');
    feedback.hidden=false;
    if(!SIGNUP_ENDPOINT){feedback.textContent='Приём заявок ещё не подключён. Пожалуйста, попробуйте позже.';feedback.classList.add('is-error');return;}
    button.disabled=true;feedback.hidden=true;
    try{
      const data=new FormData(form);
      const response=await fetch(SIGNUP_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:String(data.get('email')).trim(),consent:data.get('consent')==='on',source:'uchitelskaya-landing'})});
      if(!response.ok)throw new Error('Request failed');
      button.textContent='Спасибо, вы в списке'; feedback.classList.remove('is-error');feedback.textContent='Сообщим, когда откроются первые главы.';feedback.hidden=false;
    }catch{feedback.classList.add('is-error'); feedback.textContent='Не удалось отправить заявку. Попробуйте позже.';feedback.hidden=false;}
    finally{button.disabled=false;}
  });

  // Lead magnet: email must be accepted by a real endpoint before access is opened.
  const CALCULATOR_ENDPOINT = '';
  const calcLeadForm = document.querySelector('#calculator-lead-form');
  calcLeadForm?.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!calcLeadForm.reportValidity())return;
    const status=calcLeadForm.querySelector('.calculator-lead__status');
    const button=calcLeadForm.querySelector('button[type="submit"]');
    status.hidden=false;
    if(!CALCULATOR_ENDPOINT){status.textContent='Приём email пока не подключён. Добавьте адрес обработчика формы перед публикацией.';return;}
    button.disabled=true;status.textContent='';
    try{
      const data=new FormData(calcLeadForm);
      const response=await fetch(CALCULATOR_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:String(data.get('email')).trim(),consent:data.get('consent')==='on',source:'calculator'})});
      if(!response.ok)throw new Error('Request failed');
      window.location.assign('calculator/index.html');
    }catch{status.textContent='Не удалось отправить форму. Попробуйте позже.';}
    finally{button.disabled=false;}
  });
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  media.addEventListener('change',resetMobile);
  resetMobile();requestAnimationFrame(update);
})();
