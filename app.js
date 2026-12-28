{
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const L = COURSE.flatMap(m => m.lessons.map((l, i) => ({ ...l, id: `${m.id}-${i + 1}`, mod: m })));
const KEY = 'birzha-s-nulya';
const blank = () => ({ v: 1, done: {}, ans: {}, last: null, plan: {}, exam: null, best: 0, hide: false });
let S = blank();
const clean = o => { // принимаем только ожидаемые поля
  const s = blank(); if (!o || typeof o !== 'object') return s;
  for (const l of L) { if (o.done?.[l.id]) s.done[l.id] = 1; const a = o.ans?.[l.id]; if (Array.isArray(a)) s.ans[l.id] = l.q.map((_, i) => Array.isArray(a[i]) ? a[i].filter(x => x === 0 || x === 1 || x === 2) : []); }
  if (o.last && L.some(l => l.id === o.last.id)) s.last = { id: o.last.id, y: +o.last.y || 0 };
  for (const [k] of PLAN) if (typeof o.plan?.[k] === 'string') s.plan[k] = o.plan[k].slice(0, 2000);
  if (Array.isArray(o.exam?.qs) && o.exam.qs.length === 15 && o.exam.qs.every(([a, b]) => L[a]?.q[b]) && Array.isArray(o.exam.a)) s.exam = { qs: o.exam.qs, a: o.exam.a.slice(0, 15).map(Number) };
  s.best = Math.min(15, +o.best || 0); s.hide = !!o.hide; return s;
};
const PLAN = [['goal', 'На что эти деньги'], ['when', 'Когда они понадобятся'], ['cush', 'Подушка: сколько нужно и сколько уже есть'], ['mix', 'Доля акций и доля облигаций'], ['month', 'Сколько вкладываю каждый месяц'], ['look', 'Как часто смотрю на счёт'], ['sell', 'В каком случае продаю. И в каком точно нет'], ['calm', 'Что скажу себе, если всё упадёт на 30%']];
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
let saveOk = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { saveOk = false; } };
try { navigator.storage?.persist?.().catch(() => {}); } catch {}

const standalone = self !== top || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const nDone = () => Object.keys(S.done).length;
const fmt = t => t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[\[(.+?)\|(.+?)\]\]/g, '<button type="button" class="term" data-term="$1">$2</button>');
const tone = m => m.id % 2 ? 'r' : 't';
/* Гильоширный узор: несколько сдвинутых замкнутых волн */
const rosette = (k, cls = '') => {
  let p = ''; const ring = (r, a, w, c, sw) => { for (let j = 0; j < c; j++) { let d = ''; for (let i = 0; i <= 240; i++) { const t = i / 240 * Math.PI * 2, q = r + a * Math.cos(w * t + j / c * Math.PI * 2); d += (i ? 'L' : 'M') + (100 + q * Math.cos(t)).toFixed(1) + ' ' + (100 + q * Math.sin(t)).toFixed(1); } p += `<path d="${d}Z" stroke-width="${sw}"/>`; } };
  const w = 5 + k % 8; ring(76, 20, w * 2, 6, .5); ring(44, 18, w, 7, .5); ring(16, 8, w, 4, .5);
  return `<svg class="${cls}" viewBox="0 0 200 200" fill="none" aria-hidden="true">${p}</svg>`;
};
/* Постоянный порядок ответов: зависит от вопроса, а не от случая */
const order = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0]][h % 6]; };

const block = b => {
  if (typeof b === 'string') return `<p>${fmt(b)}</p>`;
  if (b.h) return `<h2>${b.h}</h2>`;
  if (b.ul) return `<ul>${b.ul.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
  if (b.ol) return `<ol>${b.ol.map(x => `<li>${fmt(x)}</li>`).join('')}</ol>`;
  if (b.ex) return `<section class="ex"><h3>${b.ex[0]}</h3><p>${fmt(b.ex[1])}</p></section>`;
  if (b.key) return `<section class="keep"><h3>Запомнить</h3><p>${fmt(b.key)}</p></section>`;
  if (b.w) return `<div data-w="${b.w}"></div>`;
  if (b.t) return `<table><tr>${b.t[0].map(x => `<th>${x}</th>`).join('')}</tr>${b.t.slice(1).map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  return '';
};
const mount = () => app.querySelectorAll('[data-w]').forEach(e => mountWidget(e, e.dataset.w));

function home() {
  const d = nDone(), next = L.find(l => !S.done[l.id]), cur = S.last && !S.done[S.last.id] ? L.find(l => l.id === S.last.id) : next;
  app.innerHTML = `<section class="cover">${rosette(3, 'big')}<div class="wrap">
    <div></div><div class="title"><h1>Биржа с нуля</h1><p>Акции, облигации и фонды простыми словами</p></div>
    <div class="meter"><b>${d} из ${L.length}</b> ${plural(d, 'купон погашен', 'купона погашено', 'купонов погашено')}<div class="bar"><i style="width:${d / L.length * 100}%"></i></div></div>
    <a class="btn sun" href="${cur ? '#urok-' + cur.id : '#final'}">${cur ? (d || S.last ? 'Продолжить: ' + cur.t : 'Начать первый урок') : 'К экзамену'}</a></div></section>
    ${standalone || S.hide ? '' : `<section class="install"><div class="wrap"><h2>Поставь как приложение</h2><p>Лучше сразу, до первого урока: у приложения своя память, и прогресс из браузера в него сам не перейдёт.</p><ol><li>Открой эту страницу в Safari и нажми «Поделиться». Если кнопки не видно, она внутри меню «···».</li><li>Выбери «На экран Домой». Если пункта нет, нажми «Ещё» или пролистай список.</li><li>Нажми «Добавить» и дальше открывай курс с иконки.</li></ol><button type="button" id="hide">Скрыть подсказку</button></div></section>`}
    <div class="wrap">${COURSE.map(m => `<section class="mod ${tone(m)}"><header>${rosette(m.id)}<div><h2>${m.t}</h2><p>${m.lessons.filter((_, i) => S.done[`${m.id}-${i + 1}`]).length} из ${m.lessons.length} уроков</p></div></header><ol class="sheet">${m.lessons.map((l, i) => { const id = `${m.id}-${i + 1}`; return `<li><a href="#urok-${id}"><span class="n">${L.findIndex(x => x.id === id) + 1}</span><span><strong>${l.t}</strong><small>${l.m} ${plural(l.m, 'минута', 'минуты', 'минут')}</small></span>${S.done[id] ? '<span class="stamp">Погашен</span>' : ''}</a></li>`; }).join('')}</ol></section>`).join('')}
    <p class="msg" id="off" aria-live="polite"></p><p class="fine">Это учебные материалы, а не советы, что покупать. Все цифры в тренажёрах условные. Перед вложениями проверь правила и налоги своей страны.</p></div>`;
  offline();
  $('#hide')?.addEventListener('click', () => { S.hide = true; save(); $('.install').remove(); });
}

/* Сообщаем о работе без сети, только когда все файлы действительно сохранены */
async function offline() {
  try { if (self !== top) return; await navigator.serviceWorker.ready; const k = (await caches.keys()).find(x => x.startsWith('birzha-')); if (k && (await (await caches.open(k)).keys()).length >= 14 && $('#off')) $('#off').textContent = 'Курс сохранён на телефоне: уроки откроются и без интернета.'; } catch {}
}

function question(q, picked, onPick, { exam } = {}) {
  const el = document.createElement('div'); el.className = 'q';
  const draw = () => {
    const solved = exam ? picked.length > 0 : picked.includes(0), lastBad = picked.length && picked.at(-1) !== 0;
    el.innerHTML = `<h3>${q.q}</h3>${order(q.q).map(i => { const c = i === 0 && solved ? 'ok' : picked.includes(i) ? 'no' : ''; return `<button type="button" data-i="${i}" class="${c}" ${solved || picked.includes(i) ? 'disabled' : ''}>${q.a[i]}</button>`; }).join('')}<div aria-live="polite">${solved ? `<p class="why ${lastBad ? 'x' : ''}"><b>${lastBad ? 'Неверно.' : 'Верно.'}</b> ${q.e}</p>` : lastBad ? '<p class="why x"><b>Не совсем.</b> Попробуй ещё раз.</p>' : ''}</div>`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; picked.push(+b.dataset.i); draw(); onPick(); });
  draw(); return el;
}

function lesson(id) {
  const k = L.findIndex(l => l.id === id), l = L[k], nx = L[k + 1];
  const y = S.last?.id === id && !S.done[id] ? S.last.y : 0;
  S.last = { id, y }; save();
  const a = S.ans[id] ||= l.q.map(() => []);
  app.innerHTML = `<div class="top"><div class="wrap"><a href="#kurs">← Курс</a><span>Урок ${k + 1} из ${L.length}</span></div><div class="read"></div></div>
    <article><header class="head ${tone(l.mod)}">${rosette(l.mod.id)}<div class="wrap"><p>${l.mod.t}</p><h1>${l.t}</h1></div></header>
    <div class="wrap"><div class="body">${l.b.map(block).join('')}</div>
    <section class="quiz"><h2>Проверь себя</h2><div id="qs"></div></section>
    <div class="next"><p id="hint"></p><button type="button" class="btn wide" id="go"></button></div></div></article>`;
  mount();
  const go = $('#go'), upd = () => { const ok = a.every(x => x.includes(0)); go.disabled = !ok; $('#hint').textContent = ok ? '' : 'Ответь верно на оба вопроса, и купон можно погасить.'; go.textContent = S.done[id] ? (nx ? 'Дальше: ' + nx.t : 'К экзамену') : nx ? 'Погасить купон и дальше' : 'Погасить последний купон'; };
  l.q.forEach((q, i) => $('#qs').append(question(q, a[i], () => { save(); upd(); })));
  go.addEventListener('click', () => { S.done[id] = 1; S.last = nx ? { id: nx.id, y: 0 } : null; save(); location.hash = nx ? 'urok-' + nx.id : 'final'; });
  upd(); return y;
}

function practice() {
  const seen = new Set(), items = L.flatMap(l => l.b.filter(b => b.w && !seen.has(b.w) && seen.add(b.w)).map(b => [b.w, l]));
  app.innerHTML = `<div class="wrap page"><h1>Тренажёры</h1><p>Все ${items.length} из уроков в одном месте. Числа условные, прогнозом они не служат.</p>${items.map(([w, l]) => `<div data-w="${w}"></div><p class="fine" style="margin:-14px 0 0">Из урока <a href="#urok-${l.id}">«${l.t}»</a></p>`).join('')}</div>`;
  mount();
}

function terms() {
  const all = Object.values(TERMS).sort((a, b) => a[0].localeCompare(b[0], 'ru'));
  app.innerHTML = `<div class="wrap page"><h1>Словарь</h1><p>${all.length} ${plural(all.length, 'слово', 'слова', 'слов')}, которые встретятся в курсе и в приложении брокера.</p><input type="search" id="find" placeholder="Найти слово" aria-label="Найти слово" autocomplete="off"><dl id="dl"></dl></div>`;
  const draw = () => { const s = $('#find').value.trim().toLowerCase().replaceAll('ё', 'е'), r = all.filter(t => (t[0] + ' ' + t[1]).toLowerCase().replaceAll('ё', 'е').includes(s)); $('#dl').innerHTML = r.map(t => `<dt>${t[0]}</dt><dd>${t[1]}</dd>`).join('') || '<dd>Такого слова здесь нет. Попробуй первые буквы.</dd>'; };
  $('#find').addEventListener('input', draw); draw();
}

const enc = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(S))));
function final() {
  const d = nDone();
  app.innerHTML = `<div class="wrap page"><h1>Финал</h1><section id="exam"></section>
    <h2>Мой план</h2><p>Одна страница для себя. Заполняй по ходу курса, всё сохраняется само и остаётся только на этом телефоне.</p>
    ${PLAN.map(([k, t]) => `<label class="field"><span>${t}</span><textarea id="plan-${k}" data-plan="${k}" rows="2"></textarea></label>`).join('')}
    <h2>Прогресс</h2>
    <details><summary>Перенести на другой телефон</summary><p>Скопируй код и вставь его в это же поле на другом устройстве. В коде есть и ответы из «Моего плана».</p><button type="button" class="btn" id="copy">Скопировать код</button><textarea id="code" aria-label="Код прогресса" placeholder="Вставь код сюда" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button type="button" class="btn line" id="load">Загрузить код</button><p class="msg" id="msg" aria-live="polite"></p></details>
    <details><summary>Начать курс заново</summary><p>Сотрутся купоны, ответы и результат экзамена. План останется.</p><button type="button" class="btn line" id="reset">Стереть прогресс</button></details>
    ${saveOk ? '' : '<p>Браузер не даёт сохранять прогресс. Выключи частный режим или поставь курс на экран «Домой».</p>'}</div>`;
  app.querySelectorAll('[data-plan]').forEach(t => { t.value = S.plan[t.dataset.plan] || ''; t.addEventListener('input', () => { S.plan[t.dataset.plan] = t.value; save(); }); });
  $('#copy').addEventListener('click', async () => { const c = enc(); $('#code').value = c; try { await navigator.clipboard.writeText(c); $('#msg').textContent = 'Код скопирован.'; } catch { $('#code').select(); $('#msg').textContent = 'Код в поле, скопируй его вручную.'; } });
  $('#load').addEventListener('click', () => { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob($('#code').value.replace(/\s/g, '')), c => c.charCodeAt(0)))); if (o?.v !== 1) throw 0; S = clean(o); save(); final(); const m = $('#msg'); m.closest('details').open = true; m.textContent = `Готово: ${nDone()} из ${L.length} уроков.`; } catch { $('#msg').textContent = 'Код не читается. Скопируй его целиком и попробуй снова.'; } });
  let sure = false; $('#reset').addEventListener('click', e => { if (!sure) { sure = true; e.target.textContent = 'Точно стереть?'; return; } const p = S.plan; S = blank(); S.plan = p; save(); location.hash = 'kurs'; });
  exam(d);
}
function exam(d) {
  const box = $('#exam');
  const start = () => { const ls = L.map((_, i) => i); for (let i = ls.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ls[i], ls[j]] = [ls[j], ls[i]]; } S.exam = { qs: ls.slice(0, 15).map(i => [i, Math.random() * 2 | 0]), a: [] }; save(); run(); };
  const intro = () => { box.innerHTML = `<h2>Экзамен</h2><p>15 случайных вопросов по всему курсу, одна попытка на каждый. Для зачёта нужно 12 верных.${S.best ? ` Лучший результат: ${S.best}.` : ''}</p>${d < L.length ? `<p>Пройдено уроков: ${d} из ${L.length}. Начать можно и сейчас, но после всех уроков будет легче.</p>` : ''}<button type="button" class="btn wide" id="st">Начать экзамен</button>`; $('#st').addEventListener('click', start); };
  const run = () => {
    const E = S.exam, i = E.a.length;
    if (i >= 15) { const r = E.a.filter(x => x === 0).length, ok = r >= 12; S.best = Math.max(S.best, r); save(); const miss = [...new Set(E.qs.filter((_, k) => E.a[k] !== 0).map(q => q[0]))];
      box.innerHTML = `<div class="result">${rosette(5)}<b>${r} из 15</b><p>${ok ? 'Зачёт. Основы ты знаешь, теперь запиши свой план ниже.' : 'Пока не зачёт. Повтори уроки из списка и попробуй снова.'}</p></div>${miss.length ? `<p>Где были ошибки:</p><ul>${miss.map(k => `<li><a href="#urok-${L[k].id}">${L[k].t}</a></li>`).join('')}</ul>` : ''}<button type="button" class="btn line wide" id="st">Пройти ещё раз</button>`; $('#st').addEventListener('click', start); return; }
    const [a, b] = E.qs[i]; box.innerHTML = `<h2>Вопрос ${i + 1} из 15</h2>`;
    const p = []; box.append(question(L[a].q[b], p, () => { E.a.push(p[0]); save(); const n = document.createElement('button'); n.type = 'button'; n.className = 'btn wide'; n.textContent = i < 14 ? 'Дальше' : 'Результат'; n.addEventListener('click', () => { run(); box.scrollIntoView({ block: 'start' }); }); box.append(n); }, { exam: true }));
  };
  S.exam ? run() : intro();
}

function route() {
  const h = location.hash.slice(1), m = h.match(/^urok-(\d-\d)$/), ok = m && L.some(l => l.id === m[1]);
  document.body.classList.toggle('inlesson', !!ok); let y = 0;
  if (ok) y = lesson(m[1]); else ({ praktika: practice, slovar: terms, final }[h] || home)();
  const tab = '#' + (['praktika', 'slovar', 'final'].includes(h) ? h : 'kurs');
  document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  requestAnimationFrame(() => scrollTo(0, y));
}
let tm; addEventListener('scroll', () => {
  const r = $('.read'); if (!r) return; const max = document.documentElement.scrollHeight - innerHeight; r.style.width = Math.min(100, scrollY / max * 100) + '%';
  clearTimeout(tm); const id = location.hash.slice(6); tm = setTimeout(() => { if (S.last?.id === id && location.hash === '#urok-' + id) { S.last.y = Math.round(scrollY); save(); } }, 200);
}, { passive: true });
app.addEventListener('click', e => { const t = e.target.closest('[data-term]'); if (!t) return; const [a, b] = TERMS[t.dataset.term]; $('#sheet-t').textContent = a; $('#sheet-p').textContent = b; $('#sheet').showModal(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.id === 'sheet-x') $('#sheet').close(); });
addEventListener('hashchange', route); route();
try { if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}
