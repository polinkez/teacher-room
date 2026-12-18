(() => {
  'use strict';
  const app = document.getElementById('uch-calculator');
  if (!app) return;
  const $ = sel => app.querySelector(sel);
  const form = $('#calc-form');
  const formView = $('#step-form');
  const resultView = $('#step-results');
  const errorEl = $('#form-error');
  const fields = {
    income: $('#income'),
    weekly: $('#weekly'),
    prep: $('#prep'),
    expenses: $('#expenses'),
    cancellations: $('#cancellations')
  };
  const durationButtons = [...app.querySelectorAll('[data-duration]')];
  const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const initial = Object.freeze({ income:60000, weekly:12, duration:60, prep:20, expenses:3000, cancellations:0 });
  let duration = initial.duration;
  let lastResult = null;

  const nbsp=(str)=>str.replace(/(^|\s)([вкосуаия])\s+/gi,'$1$2 ');
  function nfmt(n){ return format.format(Math.round(n)); }
  function rub(n){ return nfmt(n) + ' ₽'; }
  function readNumber(el){ const v = el.value.replace(/[\s  ]/g,''); return /^\d+$/.test(v) ? Number(v) : NaN; }
  function inRange(el,n){ return Number.isSafeInteger(n) && n >= Number(el.dataset.min) && n <= Number(el.dataset.max); }
  function clearError(){ errorEl.hidden = true; errorEl.textContent = ''; Object.values(fields).forEach(f=>f.removeAttribute('aria-invalid')); }
  function showError(text,el){ errorEl.textContent = text; errorEl.hidden = false; if(el){ el.setAttribute('aria-invalid','true'); if(el.closest('details')) $('#optional-params').open = true; el.focus(); } }
  function chooseDuration(v){ duration = v; durationButtons.forEach(b=>{ const active = Number(b.dataset.duration)===v; b.classList.toggle('is-active',active); b.setAttribute('aria-pressed', String(active)); }); }
  function getData(){
    clearError();
    const labels={income:'желаемый доход',weekly:'количество уроков',prep:'подготовка',expenses:'расходы',cancellations:'отмены'};
    const data={duration};
    for (const [k, el] of Object.entries(fields)) {
      const val=readNumber(el);
      if(!inRange(el,val)){
        showError(`Проверьте поле «${labels[k]}»: число от ${nfmt(Number(el.dataset.min))} до ${nfmt(Number(el.dataset.max))}`,el);
        return null;
      }
      data[k]=val;
    }
    if(data.cancellations >= data.weekly * 4){ showError('Количество отмен должно быть меньше числа запланированных уроков за месяц', fields.cancellations); return null; }
    return data;
  }
  function calculateLessonPrice(data){
    const plannedLessons = data.weekly * 4;
    const paidLessons = plannedLessons - data.cancellations;
    if (paidLessons <= 0) throw new RangeError('Количество оплаченных уроков должно быть больше нуля');
    const exactRate = (data.income + data.expenses) / paidLessons;
    const lessonRate = Math.ceil(exactRate / 50) * 50;
    const revenue = lessonRate * paidLessons;
    const afterExpenses = revenue - data.expenses;
    const workingHours = paidLessons * (data.duration + data.prep) / 60;
    const hourlyAfterExpenses = afterExpenses / workingHours;
    return { ...data, plannedLessons, paidLessons, exactRate, lessonRate, revenue, afterExpenses, workingHours, hourlyAfterExpenses };
  }
  function focusAtStart(el){ requestAnimationFrame(()=>{ el.focus({preventScroll:true}); window.scrollTo({top:0,behavior:'auto'}); }); }
  function displayResult(r){
    lastResult = r;
    $('#result-price').textContent = nfmt(r.lessonRate);
    $('#result-lessons').textContent = nfmt(r.paidLessons);
    $('#result-net').textContent = rub(r.afterExpenses);
    $('#result-hourly').textContent = rub(r.hourlyAfterExpenses);
    $('#formula-description').textContent = nbsp(`(${rub(r.income)} + ${rub(r.expenses)}) ÷ ${nfmt(r.paidLessons)} оплаченных уроков = ${rub(r.exactRate)} до округления. Округление вверх до ближайших 50 ₽ даёт ${rub(r.lessonRate)} за урок. После рабочих расходов: ${rub(r.afterExpenses)} за месяц, за час занятия и подготовки: ${rub(r.hourlyAfterExpenses)}.`);
    $('#method-panel').hidden = true;
    $('#open-formula').setAttribute('aria-expanded','false');
    $('#copy-text').textContent = 'Скопировать расчёт';
    formView.hidden = true; resultView.hidden = false;
    focusAtStart($('#results-heading'));
  }
  function displayForm(){ resultView.hidden = true; formView.hidden = false; focusAtStart($('#page-heading')); }
  function resetForm(){ Object.entries(fields).forEach(([k,el])=>el.value = el.dataset.format==='money' ? nfmt(initial[k]) : String(initial[k])); chooseDuration(initial.duration); $('#optional-params').open=false; clearError(); }
  async function copyResults(){
    if(!lastResult) return;
    const r = lastResult;
    const content = [
      'Учительская — калькулятор стоимости занятия',
      `Ориентир за урок: ${rub(r.lessonRate)}`,
      `Оплаченных уроков за месяц: ${nfmt(r.paidLessons)}`,
      `Доход после рабочих расходов (до налогов): ${rub(r.afterExpenses)}`,
      `За час всей учтённой работы: ${rub(r.hourlyAfterExpenses)}`,
      'Ориентировочная модель: 4 недели, без налогов и поправки на спрос.'
    ].join('\n');
    try{ if(!navigator.clipboard?.writeText) throw new Error('not supported'); await navigator.clipboard.writeText(content); }
    catch(e){ const t=document.createElement('textarea'); t.value=content; t.setAttribute('readonly',''); t.style.cssText='position:fixed;opacity:0'; document.body.append(t); t.select(); const ok=document.execCommand('copy'); t.remove(); if(!ok){ $('#copy-status').textContent='Не удалось скопировать результат'; return; } }
    $('#copy-text').textContent='Скопировано'; $('#copy-status').textContent='Расчёт скопирован';
  }
  form.addEventListener('submit',e=>{ e.preventDefault(); const data=getData(); if(data) displayResult(calculateLessonPrice(data)); });
  durationButtons.forEach(b=>b.addEventListener('click',()=>chooseDuration(Number(b.dataset.duration))));
  Object.values(fields).forEach(el=>{
    el.addEventListener('input',()=>{ el.removeAttribute('aria-invalid'); if(!errorEl.hidden) clearError(); });
    el.addEventListener('blur',()=>{ if(el.dataset.format==='money'){ const v=readNumber(el); if(inRange(el,v)) el.value=nfmt(v); } });
  });
  $('#reset-form').addEventListener('click', resetForm);
  $('#edit-values').addEventListener('click', displayForm);
  $('#copy-results').addEventListener('click', copyResults);
  $('#open-formula').addEventListener('click',()=>{ const p=$('#method-panel'); p.hidden=!p.hidden; $('#open-formula').setAttribute('aria-expanded', String(!p.hidden)); });
  window.UchitelskayaCalcMath = Object.freeze({ calculateLessonPrice });
})();
