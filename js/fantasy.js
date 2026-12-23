// Fantasy page. data/fantasy/index.json lists the seasons; each season's file is fetched only when opened.
// Chart.js is downloaded only the first time a Charts tab is opened.
const $ = id => document.getElementById(id);
const SUBS = ['standings', 'scores', 'charts'];
const f1 = x => x.toFixed(1), f2 = x => x.toFixed(2), pct = x => Math.round(x * 100) + '%';
let INDEX = [], cache = {}, cur = null, charts = [];

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const row = (tbody, cells) => {
  const tr = el('tr');
  cells.forEach(c => tr.append(c instanceof Node ? c : el('td', '', c)));
  tbody.append(tr);
};

// ---------- data ----------
async function season(year) {
  if (!cache[year]) {
    const meta = INDEX.find(s => s.year === year);
    const d = await (await fetch('data/fantasy/' + meta.file, { cache: 'no-cache' })).json();
    d.meta = meta;
    derive(d);
    cache[year] = d;
  }
  return cache[year];
}

// Standings, win rates and all-game records are all computed from the raw game scores
function derive(d) {
  const by = {};
  d.teams.forEach(t => { Object.assign(t, { w: 0, l: 0, t: 0, pf: 0, pa: 0, g: 0, aw: 0, ac: 0 }); by[t.name] = t; });
  d.games.forEach(g => {
    const h = by[g.h], a = by[g.a];
    h.pf += g.hs; h.pa += g.as; a.pf += g.as; a.pa += g.hs; h.g++; a.g++;
    if (g.hs > g.as) { h.w++; a.l++; } else if (g.hs < g.as) { a.w++; h.l++; } else { h.t++; a.t++; }
  });
  for (let w = 1; w <= d.weeks; w++) {
    const sc = [];
    d.games.filter(g => g.w === w).forEach(g => sc.push([g.h, g.hs], [g.a, g.as]));
    sc.forEach(([n, s]) => sc.forEach(([m, x]) => { if (m !== n) { by[n].ac++; by[n].aw += s > x ? 1 : s === x ? 0.5 : 0; } }));
  }
  d.hasProj = d.teams.every(t => t.proj !== undefined);
  d.teams.forEach(t => {
    t.pfg = t.pf / t.g; t.winPct = (t.w + t.t / 2) / t.g; t.allGame = t.aw / t.ac;
    if (d.hasProj) t.err = t.pf - t.proj;
  });
}

// ---------- routing ----------
function route() {
  const [a, b] = location.hash.slice(1).split('/');
  const year = +a;
  if (INDEX.some(s => s.year === year)) showSeason(year, SUBS.includes(b) ? b : 'standings');
  else showLeague();
}

function buildNav() {
  const box = $('season-nav');
  [['League', 'league']].concat(INDEX.map(s => [String(s.year), s.year])).forEach(([label, key]) => {
    const b = el('button', 'f-tab', label);
    b.id = 'nav-' + key;
    b.onclick = () => { location.hash = key; };
    box.append(b);
  });
}
const mark = key => document.querySelectorAll('#season-nav .f-tab').forEach(b => b.classList.toggle('active', b.id === 'nav-' + key));

// ---------- league view ----------
async function showLeague() {
  mark('league');
  $('view-season').hidden = true; $('view-league').hidden = false;
  if ($('season-list').childElementCount) return;
  INDEX.forEach(s => {
    const a = el('a', 'season-row'); a.href = '#' + s.year;
    a.append(el('span', 'yr', String(s.year)), el('span', 'ttl', s.title || ''), el('span', 'sm', `${s.teams} teams, ${s.weeks} weeks`));
    $('season-list').append(a);
  });
  try {
    const counted = INDEX.filter(s => s.allTime);
    const ds = (await Promise.all(counted.map(s => season(s.year)))).sort((a, b) => a.year - b.year);
    const agg = {};
    ds.forEach(d => d.teams.forEach(t => {
      const x = agg[t.id] ||= { w: 0, l: 0, t: 0, pf: 0, pa: 0, g: 0, n: 0 };
      x.w += t.w; x.l += t.l; x.t += t.t; x.pf += t.pf; x.pa += t.pa; x.g += t.g; x.n++; x.name = t.name;
    }));
    Object.values(agg).sort((a, b) => (b.w + b.t / 2) / b.g - (a.w + a.t / 2) / a.g || b.pf - a.pf).forEach((x, i) =>
      row($('alltime-body'), [i + 1, el('td', 'team', x.name), x.n, `${x.w}-${x.l}`, pct((x.w + x.t / 2) / x.g), f1(x.pf), f1(x.pa), f1(x.pf / x.g)]));
    $('alltime-note').textContent = `Counts ${ds[0].year} onward only, the unification year, so teams that existed before it don't carry inflated totals. Each team appears under its most recent name.`;
  } catch (err) { console.error(err); $('alltime-note').textContent = 'The all-time table could not be loaded.'; }
}

// ---------- season view ----------
async function showSeason(year, sub) {
  mark(year);
  $('view-league').hidden = true; $('view-season').hidden = false;
  let d;
  try { d = await season(year); } catch (err) { console.error(err); $('f-status').textContent = 'That season could not be loaded.'; return; }
  $('f-status').textContent = '';
  if (cur !== d) { cur = d; renderSeason(d); }
  SUBS.forEach(v => { $('view-' + v).hidden = v !== sub; $('sub-' + v).classList.toggle('active', v === sub); });
  if (sub === 'charts') { renderFlourish(); drawCharts(); }
}

function renderSeason(d) {
  $('season-meta').textContent = `${d.teams.length} teams \u2022 ${d.weeks} weeks`;
  $('season-title').textContent = d.meta.title ? `${d.year} \u00b7 ${d.meta.title}` : String(d.year);
  SUBS.forEach(v => { $('sub-' + v).onclick = () => { location.hash = `${d.year}/${v}`; }; });
  $('th-proj').hidden = !d.hasProj;
  $('card-proj').hidden = !d.hasProj;
  const body = $('standings-body'); body.innerHTML = '';
  [...d.teams].sort((a, b) => b.winPct - a.winPct || b.pf - a.pf).forEach((t, i) => {
    const cells = [i + 1, el('td', 'team', t.name), `${t.w}-${t.l}`, f1(t.pf), f1(t.pa), f1(t.pfg), pct(t.allGame)];
    if (d.hasProj) cells.push((t.err > 0 ? '+' : '') + f1(t.err));
    row(body, cells);
  });
  const sel = $('week-select'); sel.innerHTML = '';
  for (let w = 1; w <= d.weeks; w++) sel.append(new Option('Week ' + w, w));
  sel.value = d.weeks; sel.onchange = () => showWeek(+sel.value);
  showWeek(d.weeks);
  const gs = d.games.map(g => ({ ...g, d: Math.abs(g.hs - g.as) }));
  const fill = (id, list) => { $(id).innerHTML = ''; list.forEach(g => $(id).append(el('li', '', `Wk ${g.w}: ${g.h} ${f2(g.hs)}, ${g.a} ${f2(g.as)} (${f2(g.d)})`))); };
  fill('closest', [...gs].sort((a, b) => a.d - b.d).slice(0, 5));
  fill('blowouts', [...gs].sort((a, b) => b.d - a.d).slice(0, 5));
  $('flourish-slot').innerHTML = '';
  const pod = $('podium'); pod.innerHTML = '';
  if (d.meta.podium) {
    d.meta.podium.forEach((name, i) => {
      const c = el('div', 'pod pod' + (i + 1));
      c.append(el('span', 'pod-place', ['1st', '2nd', '3rd'][i] + ' place'), el('span', 'pod-team', name));
      pod.append(c);
    });
  } else {
    pod.append(el('p', 'chart-note', 'The final standings for this season have not been decided yet.'));
  }
}

function showWeek(w) {
  const box = $('games'); box.innerHTML = '';
  cur.games.filter(g => g.w === w).forEach(g => {
    const r = el('div', 'game'), hw = g.hs > g.as;
    r.append(el('span', 'tm' + (hw ? ' win' : ''), g.h), el('span', 'sc' + (hw ? ' win' : ''), f2(g.hs)),
             el('span', 'sc' + (hw ? '' : ' win'), f2(g.as)), el('span', 'tm' + (hw ? '' : ' win'), g.a));
    box.append(r);
  });
}

function renderFlourish() {
  const url = cur.meta.flourish, slot = $('flourish-slot');
  $('card-flourish').hidden = !url;
  if (url && !slot.firstChild) {
    const f = el('iframe', 'flourish-frame');
    f.src = url; f.title = 'Power rankings race'; f.loading = 'lazy';
    slot.append(f);
  }
}

// ---------- charts ----------
function loadChartLib() {
  return window.Chart ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
}

async function drawCharts() {
  const st = $('charts-status'), d = cur;
  try { if (!window.Chart) { st.textContent = 'Loading charts...'; await loadChartLib(); } st.textContent = ''; }
  catch (e) { st.textContent = 'The charts could not be loaded. Refresh the page to try again.'; return; }
  if (d !== cur) return;
  charts.forEach(c => c.destroy()); charts = [];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const text = css('--text-main'), muted = css('--text-muted'), grid = css('--nav-border'), gold = css('--gold');
  const wide = window.innerWidth > 700, T = d.teams;
  Chart.defaults.font.family = "'Inter', sans-serif"; Chart.defaults.color = muted;
  const axis = (title, extra = {}) => ({ title: { display: !!title, text: title, color: muted }, grid: { color: grid }, border: { color: grid }, ticks: { color: muted }, ...extra });
  const make = (id, cfg) => charts.push(new Chart($(id), cfg));
  const noLegend = { legend: { display: false } };

  make('c-pfpa', { type: 'scatter', data: { datasets: [{ data: T.map(t => ({ x: t.pa, y: t.pf, name: t.name })), backgroundColor: gold, pointRadius: 6, pointHoverRadius: 8 }] },
    options: { aspectRatio: wide ? 1.5 : 1, scales: { x: axis('Points against', { reverse: true }), y: axis('Points for') },
      plugins: { ...noLegend, tooltip: { callbacks: { label: c => `${c.raw.name}: ${f1(c.raw.y)} for, ${f1(c.raw.x)} against` } } } } });

  if (d.hasProj) {
    const all = T.flatMap(t => [t.proj, t.pf]), lo = Math.min(...all) - 40, hi = Math.max(...all) + 40;
    make('c-proj', { type: 'scatter', data: { datasets: [
        { data: T.map(t => ({ x: t.proj, y: t.pf, name: t.name })), backgroundColor: gold, pointRadius: 6, pointHoverRadius: 8 },
        { type: 'line', data: [{ x: lo, y: lo }, { x: hi, y: hi }], borderColor: muted, borderDash: [6, 6], borderWidth: 1, pointRadius: 0 }] },
      options: { aspectRatio: wide ? 1.5 : 1, scales: { x: axis('Projected points', { min: lo, max: hi }), y: axis('Actual points', { min: lo, max: hi }) },
        plugins: { ...noLegend, tooltip: { filter: i => i.datasetIndex === 0, callbacks: { label: c => `${c.raw.name}: ${f1(c.raw.y)} actual, ${f1(c.raw.x)} projected` } } } } });
  }

  const byAll = [...T].sort((a, b) => b.allGame - a.allGame);
  make('c-win', { type: 'bar', data: { labels: byAll.map(t => t.name), datasets: [
      { label: 'All-game win %', data: byAll.map(t => +(t.allGame * 100).toFixed(1)), backgroundColor: muted },
      { label: 'Actual win %', data: byAll.map(t => +(t.winPct * 100).toFixed(1)), backgroundColor: gold }] },
    options: { indexAxis: 'y', aspectRatio: wide ? 1.2 : 0.7, scales: { x: axis('Win %', { min: 0, max: 100 }), y: axis('') },
      plugins: { legend: { position: 'bottom', labels: { color: text, boxWidth: 10 } } } } });
}

(async function init() {
  try {
    INDEX = await (await fetch('data/fantasy/index.json', { cache: 'no-cache' })).json();
    $('f-status').textContent = '';
    buildNav();
    route();
    window.addEventListener('hashchange', route);
    new MutationObserver(() => { if (window.Chart && cur && !$('view-season').hidden && !$('view-charts').hidden) drawCharts(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  } catch (err) {
    console.error('Fantasy load error:', err);
    $('f-status').textContent = 'The league data could not be loaded. Check that data/fantasy/index.json exists and refresh.';
  }
})();
