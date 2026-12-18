(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isTouch = window.matchMedia('(hover: none)');

  const el = (tag, cls) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  };

  /* 1. Посимвольная смена текста (как у Locomotive):
        каждая буква уходит вверх, её копия приходит снизу, с задержкой по порядку. */
  function splitRoll(node) {
    const text = node.textContent.trim();
    if (!text) return;
    node.setAttribute('aria-label', text);
    node.classList.add('roll');
    node.textContent = '';
    const frag = document.createDocumentFragment();
    [...text].forEach((ch, i) => {
      const rc = el('span', 'rc');
      rc.style.setProperty('--i', String(i));
      const rcw = el('span', 'rcw');
      const first = el('span');
      first.textContent = ch === ' ' ? '\u00a0' : ch;
      const second = el('span');
      second.textContent = first.textContent;
      second.setAttribute('aria-hidden', 'true');
      rcw.append(first, second);
      rc.append(rcw);
      frag.append(rc);
    });
    node.append(frag);

    if (reduced.matches || isTouch.matches) return;
    const trigger = node.closest('a, button') || node;
    trigger.addEventListener('mouseenter', () => node.classList.add('is-rolled'));
    trigger.addEventListener('mouseleave', () => node.classList.remove('is-rolled'));
    trigger.addEventListener('focusin', () => node.classList.add('is-rolled'));
    trigger.addEventListener('focusout', () => node.classList.remove('is-rolled'));
  }

  /* 2. Слова заголовков поднимаются из маски по одному (без обрезки глифов) */
  function splitWords(node) {
    let count = 0;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(textNode => {
      const value = textNode.nodeValue || '';
      if (!value.trim()) return;
      const frag = document.createDocumentFragment();
      value.split(/(\s+)/).forEach(token => {
        if (!token) return;
        if (/^\s+$/.test(token)) { frag.append(document.createTextNode(token)); return; }
        const mask = el('span', 'word-reveal-mask');
        const word = el('span', 'word-reveal');
        word.style.setProperty('--word-i', String(count++));
        word.textContent = token;
        mask.append(word);
        frag.append(mask);
      });
      textNode.replaceWith(frag);
    });
  }

  /* 3. Иконки слегка смещаются за курсором */
  function cursorFloat(box) {
    if (isTouch.matches || reduced.matches) return;
    const set = (x, y) => {
      box.style.setProperty('--mx', x.toFixed(3));
      box.style.setProperty('--my', y.toFixed(3));
    };
    box.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      box.classList.add('is-hover');
    });
    box.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    });
    box.addEventListener('pointerleave', () => {
      box.classList.remove('is-hover');
      set(0, 0);
    });
  }

  /* 4. Буквы логотипа футера уже разбиты на полосы в разметке; здесь только запуск по видимости */
  function observeReveals() {
    const targets = [...document.querySelectorAll('[data-reveal], [data-copy-reveal], [data-wm]')];
    if (reduced.matches || !('IntersectionObserver' in window)) {
      targets.forEach(t => t.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(t => io.observe(t));
  }

  function boot() {
    if (!document.querySelector('.hero__nav')) return;

    document.querySelectorAll('[data-roll]').forEach(splitRoll);

    if (!reduced.matches) {
      document.querySelectorAll('[data-reveal], [data-copy-reveal]').forEach(splitWords);
    }

    document.querySelectorAll('.cursor-float').forEach(cursorFloat);
    observeReveals();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
