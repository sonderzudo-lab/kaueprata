// hero da pagina de servicos: um fluxo de automacao rodando sozinho, um passo de cada vez.
// sem js (ou com movimento reduzido) o primeiro exemplo aparece inteiro e parado.
(() => {
  'use strict';

  const run = document.querySelector('[data-svc-run]');
  if (!run) return;

  const pt = document.documentElement.lang.toLowerCase().startsWith('pt');
  const S = pt ? [
    [['lead chegou pelo site', 'formulário · 09:41'], ['IA deu nota 87', 'verba e prazo curto · quente'], ['salvo na planilha', 'Google Sheets · linha 214'], ['equipe avisada', 'WhatsApp · com o próximo passo']],
    [['nota fiscal no e-mail', 'PDF anexo · fornecedor novo'], ['dados lidos do PDF', 'valor, vencimento e CNPJ'], ['lançada no financeiro', 'conta a pagar criada'], ['resumo do dia enviado', 'Telegram · 18:00']],
    [['comentário no Instagram', '"qual o preço?" · post de hoje'], ['resposta no direct', 'em 3 segundos'], ['contato salvo', 'nome e etiqueta na ficha'], ['dona avisada', 'só quando precisa dela']]
  ] : [
    [['lead came in from the site', 'web form · 09:41'], ['AI scored it 87', 'budget and short deadline · hot'], ['saved to the sheet', 'Google Sheets · row 214'], ['team notified', 'WhatsApp · with the next step']],
    [['invoice in the inbox', 'PDF attached · new supplier'], ['data read from the PDF', 'amount, due date, tax id'], ['posted to finance', 'bill to pay created'], ['daily summary sent', 'Telegram · 6 pm']],
    [['Instagram comment', '"how much?" · today’s post'], ['reply sent by DM', 'in 3 seconds'], ['contact saved', 'name and tag on the card'], ['owner notified', 'only when needed']]
  ];
  const foot = pt ? ['rodou sozinho em', 'sem ninguém mexer'] : ['ran by itself in', 'hands-free'];
  const secs = ['1,8 s', '2,4 s', '0,9 s'];
  const heads = pt ? ['fluxo · lead do site', 'fluxo · notas fiscais', 'fluxo · instagram da loja'] : ['workflow · website lead', 'workflow · invoices', 'workflow · shop instagram'];

  const steps = Array.from(run.querySelectorAll('.svc-step'));
  const footEl = run.querySelector('.svc-run-foot');
  const headEl = run.querySelector('.svc-run-head span');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const fill = (i) => {
    S[i].forEach(([title, detail], k) => {
      steps[k].querySelector('span').firstChild.textContent = title;
      steps[k].querySelector('small').textContent = detail;
    });
    headEl.textContent = heads[i];
    const s = pt ? secs[i] : secs[i].replace(',', '.');
    footEl.innerHTML = `<span>${foot[0]} <strong>${s}</strong></span><span>${foot[1]}</span>`;
  };

  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };

  const showAll = () => {
    stop();
    fill(0);
    run.classList.remove('is-out');
    steps.forEach((s) => { s.classList.add('is-on'); s.classList.remove('is-now'); });
    run.classList.add('is-done');
  };

  let n = 0;
  const cycle = () => {
    const i = n++ % S.length;
    fill(i);
    run.classList.remove('is-out', 'is-done');
    steps.forEach((s) => s.classList.remove('is-on', 'is-now'));
    steps.forEach((s, k) => {
      later(() => s.classList.add('is-now'), 500 + k * 900);
      later(() => { s.classList.remove('is-now'); s.classList.add('is-on'); }, 950 + k * 900);
    });
    const end = 950 + (steps.length - 1) * 900;
    later(() => run.classList.add('is-done'), end + 250);
    later(() => run.classList.add('is-out'), end + 3200);
    later(cycle, end + 3700);
  };

  // so anima com a pagina visivel e o hero na tela
  let visible = true;
  const sync = () => {
    stop();
    if (reduce.matches) { showAll(); return; }
    if (visible && !document.hidden) cycle();
  };
  new IntersectionObserver((e) => { const v = e[0].isIntersecting; if (v !== visible) { visible = v; sync(); } }).observe(run);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', sync);
  sync();
})();
