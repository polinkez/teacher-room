(() => {
  'use strict';
  const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const media = window.matchMedia('(max-width:760px)');
  const reduced = window.matchMedia('(prefers-reduced-motion:reduce)');

  /* ---------- Бургер-меню (мобильная версия) ---------- */
  const nav = document.querySelector('.hero__nav');
  const burger = document.querySelector('.hero__burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('.hero__links a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }));
  }

  /* ---------- Темы: лента, которая едет при прокрутке ---------- */
  const topics = document.querySelector('.topics-scene');
  const topicTrack = document.querySelector('.topics__track');
  const topicRows = [...document.querySelectorAll('[data-topic]')];

  /* ---------- Программа: стопка глав ---------- */
  const program = document.querySelector('.program-scene');
  const deck = document.querySelector('.chapters');
  const cards = [...document.querySelectorAll('[data-chapter]')];
  let smallSelected = 0;
  let raf = 0;

  const progress = el => {
    const rect = el.getBoundingClientRect();
    return clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
  };

  function updateDesktop() {
    const t = progress(topics) * 4;
    const rowHeight = topicRows[0]?.getBoundingClientRect().height || 47;
    topicTrack.style.transform = `translate3d(0, ${-((t + .5) * rowHeight)}px, 0)`;
    const activeTopic = Math.round(t);
    topicRows.forEach((row, i) => {
      const distance = Math.abs(i - t);
      row.style.opacity = String(clamp(1 - distance * .5, .12, 1));
      row.classList.toggle('is-active', i === activeTopic);
      row.setAttribute('aria-current', i === activeTopic ? 'step' : 'false');
    });

    const p = progress(program) * 4;
    const activeCard = Math.round(p);
    const deckHeight = deck.getBoundingClientRect().height;
    const tab = cards[0].querySelector('.chapter__heading').offsetHeight;
    cards.forEach((card, i) => {
      const travel = i === 0 ? 1 : clamp(p - (i - 1));
      const eased = travel * travel * (3 - 2 * travel);
      const bottomY = deckHeight - (cards.length - i) * tab;
      const y = i === 0 ? 0 : bottomY * (1 - eased);
      card.style.transform = `translate3d(0, ${Math.round(y)}px, 0)`;
      card.style.zIndex = String(i + 1);
      // Фото раскрывается из размытия по мере того, как панель поднимается
      const reveal = i === 0 ? 1 : clamp((travel - .08) / .8);
      card.style.setProperty('--photo-progress', reveal.toFixed(3));
      const active = i === activeCard;
      card.classList.toggle('is-active', active);
      card.querySelector('.chapter__heading').setAttribute('aria-expanded', String(active));
    });
  }

  function resetMobile() {
    topicTrack.style.transform = '';
    topicRows.forEach(r => { r.style.opacity = ''; });
    cards.forEach((card, i) => {
      card.style.transform = '';
      card.style.zIndex = '';
      card.style.removeProperty('--photo-progress');
      card.classList.toggle('is-active', i === smallSelected);
      card.querySelector('.chapter__heading').setAttribute('aria-expanded', String(i === smallSelected));
    });
  }

  function update() {
    raf = 0;
    updateHero();
    if (media.matches) resetMobile();
    else updateDesktop();
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };

  cards.forEach((card, i) => {
    card.querySelector('.chapter__heading').addEventListener('click', () => {
      if (media.matches) {
        smallSelected = i;
        resetMobile();
        return;
      }
      const top = window.scrollY + program.getBoundingClientRect().top;
      const travel = Math.max(0, program.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top + travel * i / (cards.length - 1), behavior: 'smooth' });
    });
  });

  /* ---------- FAQ ---------- */
  document.querySelectorAll('.faq__item').forEach(item => {
    const button = item.querySelector('button');
    button.addEventListener('click', () => {
      const opening = button.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.faq__item').forEach(other => {
        other.classList.remove('is-open');
        other.querySelector('button').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq__answer').setAttribute('aria-hidden', 'true');
      });
      if (opening) {
        item.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
        item.querySelector('.faq__answer').setAttribute('aria-hidden', 'false');
      }
    });
  });

  /* ---------- Лёгкий параллакс фона hero ---------- */
  const hero = document.querySelector('.hero');
  function updateHero() {
    if (media.matches || reduced.matches) {
      hero.style.setProperty('--hero-shift', '0px');
      return;
    }
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--hero-shift', Math.round(clamp(-box.top / Math.max(1, box.height)) * 24) + 'px');
  }

  /* ---------- Формы: без подключённого обработчика данные не отправляются ---------- */
  const SIGNUP_ENDPOINT = '';
  const CALCULATOR_ENDPOINT = '';

  const signupForm = document.querySelector('#signup-form');
  signupForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const feedback = signupForm.querySelector('.signup__feedback');
    const button = signupForm.querySelector('button[type="submit"]');
    feedback.hidden = false;
    if (!SIGNUP_ENDPOINT) {
      feedback.textContent = 'Приём заявок ещё не подключён. Попробуйте позже.';
      feedback.classList.add('is-error');
      return;
    }
    button.disabled = true;
    try {
      const data = new FormData(signupForm);
      const response = await fetch(SIGNUP_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(data.get('email')).trim(), consent: data.get('consent') === 'on', source: 'uchitelskaya-landing' })
      });
      if (!response.ok) throw new Error('Request failed');
      feedback.classList.remove('is-error');
      feedback.textContent = 'Спасибо, сообщим, когда откроются первые главы.';
    } catch {
      feedback.classList.add('is-error');
      feedback.textContent = 'Не удалось отправить заявку. Попробуйте позже.';
    } finally {
      button.disabled = false;
    }
  });

  const calcForm = document.querySelector('#calculator-lead-form');
  calcForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!calcForm.reportValidity()) return;
    const status = calcForm.querySelector('.calculator-lead__status');
    const button = calcForm.querySelector('button[type="submit"]');
    status.hidden = false;
    if (!CALCULATOR_ENDPOINT) {
      status.textContent = 'Приём email пока не подключён. Попробуйте позже.';
      return;
    }
    button.disabled = true;
    try {
      const data = new FormData(calcForm);
      const response = await fetch(CALCULATOR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(data.get('email')).trim(), consent: data.get('consent') === 'on', source: 'calculator' })
      });
      if (!response.ok) throw new Error('Request failed');
      window.location.assign('calculator/index.html');
    } catch {
      status.textContent = 'Не удалось отправить форму. Попробуйте позже.';
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  media.addEventListener('change', schedule);
  schedule();
})();
