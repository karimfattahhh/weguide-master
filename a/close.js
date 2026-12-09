// 10 · The next step: the decision buttons (one choice, kept in localStorage) and, on the last click,
// a callback to the room's answer from slide 01 (localStorage wg-room-answer).
(() => {
  const slide = document.querySelector('.s-close');
  if (!slide) return;
  const pick = document.getElementById('dec-pick');
  const mark = v => pick.querySelectorAll('button').forEach(b => b.classList.toggle('picked', b.dataset.v === v));
  mark(localStorage.getItem('wg-decision'));
  pick.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = b.classList.contains('picked') ? '' : b.dataset.v;
    localStorage.setItem('wg-decision', v); mark(v);
  });
  const LINES = {
    tested: 'You said your students draw on <b>experiences they have tested</b>. WeGuide makes that true for every student, and puts it on the record.',
    research: 'You said your students draw on <b>research they understand</b>. WeGuide adds the experiences that test it.',
    inherited: 'You said your students draw on <b>impressions they have inherited</b>. Maya now draws on experiences she has tested.',
  };
  const back = document.getElementById('cl-back');
  const sync = () => { const v = localStorage.getItem('wg-room-answer'); back.hidden = !LINES[v]; if (LINES[v]) back.innerHTML = LINES[v]; };
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['data-at'] });
  sync();
})();
