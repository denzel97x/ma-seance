/* Ma séance — planning et suivi des séances de sport.
   Les données sont gardées dans le navigateur (localStorage) et, quand la page
   est ouverte sur Claude, aussi sur ton compte (capacité « db »). */
{
// ---------------------------------------------------------------- constantes
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const TYPES = { muscu: 'Musculation', cardio: 'Cardio', mobi: 'Mobilité', autre: 'Autre sport' };
const LS = 'ma-seance-v1';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------------------------------------------------------------- petits outils
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dayIdx = d => (d.getDay() + 6) % 7;            // lundi = 0
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtClock = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; };
const fmtMin = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m} min`; };
const fmtKg = n => Math.round(n).toLocaleString('fr-FR') + ' kg';
const fmtDate = s => parseYmd(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- modèles de séances
const ex = (name, sets, reps, kg = '', rest = 90) => ({ id: uid(), name, sets: String(sets), reps: String(reps), kg: String(kg), rest: String(rest) });
const PRESETS = {
  push: { title: 'Push : pectoraux, épaules, triceps', type: 'muscu', ex: () => [ex('Développé couché', 4, 8, 60, 120), ex('Développé militaire', 3, 10, 35, 90), ex('Dips', 3, 10, '', 90), ex('Écarté à la poulie', 3, 12, 15, 60), ex('Extension triceps à la corde', 3, 12, 20, 60)] },
  pull: { title: 'Pull : dos, biceps', type: 'muscu', ex: () => [ex('Tractions', 4, 8, '', 120), ex('Rowing barre', 4, 8, 50, 90), ex('Tirage vertical', 3, 10, 45, 90), ex('Face pull', 3, 15, 15, 60), ex('Curl biceps haltères', 3, 12, 12, 60)] },
  legs: { title: 'Legs : jambes', type: 'muscu', ex: () => [ex('Squat', 4, 8, 70, 150), ex('Soulevé de terre roumain', 3, 10, 60, 120), ex('Presse à cuisses', 3, 12, 120, 90), ex('Fentes marchées', 3, 10, 16, 90), ex('Mollets debout', 4, 15, 40, 60)] },
  full: { title: 'Full body', type: 'muscu', ex: () => [ex('Squat', 3, 8, 60, 120), ex('Développé couché', 3, 8, 55, 120), ex('Rowing haltère', 3, 10, 22, 90), ex('Développé militaire', 3, 10, 30, 90), ex('Gainage', 3, '45 s', '', 45)] },
  cardio: { title: 'Cardio fractionné', type: 'cardio', ex: () => [ex('Échauffement vélo', 1, '10 min', '', 60), ex('Course : 1 min rapide, 1 min lente', 8, '2 min', '', 30), ex('Rameur', 3, '500 m', '', 90), ex('Retour au calme', 1, '5 min', '', 0)] },
  mobi: { title: 'Mobilité et gainage', type: 'mobi', ex: () => [ex('Mobilité hanches', 2, '1 min', '', 30), ex('Mobilité épaules', 2, '1 min', '', 30), ex('Gainage face', 3, '45 s', '', 30), ex('Gainage latéral', 3, '30 s', '', 30), ex('Étirements', 1, '10 min', '', 0)] },
  hiit: { title: 'HIIT 15 min : cardio et force', type: 'cardio', ex: () => [
    ex('Échauffement : jumping jacks, montées de genoux, squats, marche en planche', 4, '30 s', '', 0),
    ex('Circuit : burpees avec pompe', 1, '40 s', '', 10), ex('Circuit : squats sautés', 1, '40 s', '', 10), ex('Circuit : pompes', 1, '40 s', '', 10),
    ex('Circuit : mountain climbers', 1, '40 s', '', 10), ex('Circuit : fentes sautées alternées', 1, '40 s', '', 10), ex('Circuit : planche, toucher les épaules', 1, '40 s', '', 30),
    ...[1, 2].flatMap(t => [ex(`Tabata tour ${t} : burpees`, 1, '20 s', '', 10), ex(`Tabata tour ${t} : pompes explosives`, 1, '20 s', '', 10), ex(`Tabata tour ${t} : sprint sur place`, 1, '20 s', '', 10), ex(`Tabata tour ${t} : squats sautés`, 1, '20 s', '', t === 2 ? 30 : 10)]),
    ex('Finisher, max de tours : 5 burpees, 10 pompes, 15 squats', 1, '2 min', '', 0),
    ex('Retour au calme : marche et étirements', 1, '1 min', '', 0)] },
};
const PROGRAMS = {
  ppl: ['push', 'pull', 'legs', null, 'full', 'cardio', null],
  full3: ['full', null, 'full', null, 'full', null, null],
  forme: ['full', null, 'cardio', null, 'mobi', 'cardio', null],
};
const emptyDay = () => ({ title: '', type: 'muscu', rest: false, ex: [] });
const restDay = () => ({ title: 'Repos', type: 'muscu', rest: true, ex: [] });
const fromPreset = k => { const p = PRESETS[k]; return { title: p.title, type: p.type, rest: false, ex: p.ex() }; };

// ---------------------------------------------------------------- état
// plan : les 7 jours ; hist : séances validées (par id) ; live : séance en cours
let S = { plan: { days: DAYS.map(emptyDay) }, hist: {}, live: null };
let cur = 'accueil', selDay = null, lastDone = null, edit = null, showAll = false;
let actx = null, restMsgUntil = 0;
let db = null, uidUser = null, where = 'local', dirtyPlan = false;
const pendingHist = new Set();

// ---------------------------------------------------------------- sauvegarde
function loadLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(LS) || 'null');
    if (!d) return;
    if (d.plan?.days?.length === 7) S.plan = d.plan;
    if (d.hist && typeof d.hist === 'object') S.hist = d.hist;
    S.live = d.live || null;
  } catch (e) { /* stockage indisponible : on continue sans */ }
}
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { } }

const chains = {};
const docPath = k => `data/users/${uidUser}/${k}`;
function put(key, val) {           // une écriture à la fois par document
  if (!db || !uidUser) return;
  chains[key] = (chains[key] || Promise.resolve())
    .then(() => val == null ? db.doc(docPath(key)).delete() : db.doc(docPath(key)).set(val))
    .catch(e => { console.warn(e); toast('Sauvegarde sur ton compte impossible : gardé sur cet appareil.'); });
}
function savePlan() { S.plan.updated = Date.now(); if (!db) dirtyPlan = true; saveLocal(); put('plan', S.plan); }
function saveHist(id) { if (!db) pendingHist.add(id); saveLocal(); put('h-' + id, S.hist[id] || null); }

async function connect() {
  if (!window.claude?.use) return;
  try {
    const u = await window.claude.use('user');
    const d = await window.claude.use('db');
    if (!u || !d) return;
    uidUser = await u.id();
    if (!uidUser) return;
    const snap = await d.collection(`data/users/${uidUser}`).get();
    db = d;
    let remotePlan = null; const remoteHist = {};
    for (const doc of snap.docs) {
      const v = doc.data();
      if (!v) continue;
      if (v.days?.length === 7) remotePlan = clone(v);
      else if (v.id && v.date) remoteHist[v.id] = clone(v);
    }
    const remoteEmpty = !remotePlan && !Object.keys(remoteHist).length;
    if (remoteEmpty) {
      // première ouverture sur le compte : on y recopie ce que ce navigateur contient déjà
      if (!snap.metadata?.fromCache) {
        if (S.plan.days.some(x => x.rest || x.ex.length || x.title)) put('plan', S.plan);
        for (const k in S.hist) put('h-' + k, S.hist[k]);
      }
    } else {
      if (remotePlan && !dirtyPlan) S.plan = remotePlan; else put('plan', S.plan);
      for (const k of pendingHist) if (S.hist[k]) { remoteHist[k] = S.hist[k]; put('h-' + k, S.hist[k]); }
      S.hist = remoteHist;
    }
    pendingHist.clear(); dirtyPlan = false;
    where = 'db'; saveLocal(); render();
  } catch (e) { console.warn(e); }
}

// ---------------------------------------------------------------- calculs
const isPlanned = d => !!d && !d.rest && d.ex.length > 0;
const hasAny = () => S.plan.days.some(d => d.rest || d.ex.length || d.title);
const dayName = d => d.rest ? 'Repos' : (d.title || (isPlanned(d) ? TYPES[d.type] : ''));
const totalSets = d => d.ex.reduce((t, e) => t + Math.max(0, Math.round(num(e.sets))), 0);
const estMs = d => d.ex.reduce((t, e) => t + Math.max(0, num(e.sets)) * (40 + num(e.rest)), 0) * 1000;
const entries = () => Object.values(S.hist).sort((a, b) => b.start - a.start);
const onDate = date => entries().filter(e => e.date === date);
const setsDone = e => e.ex.reduce((t, x) => t + x.sets.filter(s => s.done).length, 0);
const setsAll = e => e.ex.reduce((t, x) => t + x.sets.length, 0);
const volOf = e => e.ex.reduce((t, x) => t + x.sets.filter(s => s.done).reduce((u, s) => u + num(s.reps) * num(s.kg), 0), 0);
const exLine = e => `${esc(e.sets)} × ${esc(e.reps)}${num(e.kg) ? ` · ${esc(e.kg)} kg` : ''}`;
function weekDates() {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const m = new Date(t); m.setDate(t.getDate() - dayIdx(t));
  return DAYS.map((_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); return d; });
}
function nextPlanned(from) {
  for (let k = 1; k <= 7; k++) { const i = (from + k) % 7; if (isPlanned(S.plan.days[i])) return { i, d: S.plan.days[i] }; }
  return null;
}

// ---------------------------------------------------------------- navigation
const ROUTES = ['accueil', 'planning', 'seance'];
function route() {
  const h = location.hash.slice(1);
  const r = ROUTES.includes(h) ? h : 'accueil';
  if (r !== cur) { if (r !== 'seance') lastDone = null; window.scrollTo(0, 0); }
  cur = r;
  for (const x of ROUTES) $('#v-' + x).hidden = x !== r;
  document.querySelectorAll('#nav a').forEach(a => { if (a.dataset.r === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  render();
}
function render() {
  $('#where').textContent = where === 'db'
    ? 'Tes séances sont enregistrées sur ton compte et te suivent sur tous tes appareils.'
    : 'Tes séances sont enregistrées dans ce navigateur.';
  if (cur === 'accueil') renderHome();
  else if (cur === 'planning') renderPlan();
  else renderSess();
}

// ---------------------------------------------------------------- ACCUEIL
function renderHome() {
  const now = new Date(), today = ymd(now), ti = dayIdx(now), day = S.plan.days[ti], done = onDate(today);
  const go = $('#h-go');
  let title, sub, list = '', btn = 'Lancer la séance', href = '#seance';
  delete go.dataset.edit; delete go.dataset.sum;
  if (S.live) {
    title = S.live.title;
    sub = `Séance en cours depuis ${fmtMin(Date.now() - S.live.start)} · ${setsDone(S.live)} séries sur ${setsAll(S.live)} faites`;
    btn = 'Reprendre la séance';
  } else if (done.length) {
    const e = done[0];
    title = 'Séance validée';
    sub = `${e.title} · ${fmtMin(e.dur)} · ${setsDone(e)} séries${volOf(e) ? ' · ' + fmtKg(volOf(e)) : ''}. Bien joué.`;
    btn = 'Voir le résumé'; go.dataset.sum = e.id;
  } else if (!hasAny()) {
    title = 'Prépare ta semaine';
    sub = 'Ton planning est vide. Choisis un programme type ou construis tes séances jour par jour.';
    btn = 'Créer mon planning'; href = '#planning';
  } else if (day.rest) {
    const nx = nextPlanned(ti);
    title = 'Jour de repos';
    sub = nx ? `Récupère bien. Prochaine séance ${DAYS[nx.i].toLowerCase()} : ${dayName(nx.d)}.` : 'Récupère bien.';
    btn = 'Faire une séance quand même';
  } else if (!isPlanned(day)) {
    title = 'Rien de prévu aujourd’hui';
    sub = 'Ajoute une séance pour aujourd’hui dans ton planning, ou choisis celle d’un autre jour.';
    btn = 'Planifier aujourd’hui'; href = '#planning'; go.dataset.edit = ti;
  } else {
    title = dayName(day);
    sub = `${day.ex.length} exercices · ${totalSets(day)} séries · environ ${fmtMin(estMs(day))}`;
    list = day.ex.slice(0, 6).map(e => `<li><b>${esc(e.name)}</b><span>${exLine(e)}</span></li>`).join('');
  }
  $('#h-date').textContent = cap(now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
  $('#h-title').textContent = title;
  $('#h-sub').textContent = sub;
  $('#h-ex').innerHTML = list;
  go.textContent = btn; go.href = href;

  // la semaine en cours
  const wd = weekDates();
  $('#week').innerHTML = wd.map((d, i) => {
    const k = ymd(d), p = S.plan.days[i], dn = onDate(k).length > 0, past = k < today;
    let st, lab;
    if (dn) { st = 'done'; lab = 'Fait'; }
    else if (p.rest) { st = 'rest'; lab = 'Repos'; }
    else if (isPlanned(p)) { st = past ? 'miss' : 'plan'; lab = past ? 'Manqué' : (k === today ? 'Aujourd’hui' : 'Prévu'); }
    else { st = 'free'; lab = 'Libre'; }
    return `<button type="button" class="wd ${st}${k === today ? ' today' : ''}" data-edit="${i}" aria-label="${DAYS[i]} ${d.getDate()} : ${esc(dayName(p) || 'rien de prévu')}, ${lab}">
      <span class="wd-d">${SHORT[i]} <b>${d.getDate()}</b></span>
      <span class="wd-t">${esc(dayName(p) || '—')}</span>
      <span class="wd-s">${lab}</span></button>`;
  }).join('');

  // chiffres
  const wk = wd.map(ymd), month = today.slice(0, 7), es = entries();
  const wDone = new Set(es.filter(e => wk.includes(e.date)).map(e => e.date)).size;
  const wPlan = S.plan.days.filter(isPlanned).length;
  const me = es.filter(e => e.date.startsWith(month));
  const pct = wPlan ? Math.min(100, wDone / wPlan * 100) : 0;
  $('#stats').innerHTML = `
    <div class="stat key"><b>${wDone}<small> / ${wPlan}</small></b><span>séances cette semaine</span><div class="pbar"><i style="width:${pct}%"></i></div></div>
    <div class="stat"><b>${me.length}</b><span>séances ce mois-ci</span></div>
    <div class="stat"><b>${fmtMin(me.reduce((t, e) => t + e.dur, 0))}</b><span>d’entraînement ce mois-ci</span></div>
    <div class="stat"><b>${fmtKg(me.reduce((t, e) => t + volOf(e), 0))}</b><span>soulevés ce mois-ci</span></div>`;
  renderHist();
}

function renderHist() {
  const es = entries(), el = $('#hist');
  if (!es.length) { el.innerHTML = '<p class="empty">Aucune séance validée pour l’instant. Lance ta première séance : elle apparaîtra ici.</p>'; return; }
  const shown = showAll ? es : es.slice(0, 8);
  el.innerHTML = shown.map(e => `<details class="he">
    <summary><span class="he-d">${esc(fmtDate(e.date))}</span><span class="he-t">${esc(e.title)}</span>
    <span class="he-m">${fmtMin(e.dur)} · ${setsDone(e)} séries${volOf(e) ? ' · ' + fmtKg(volOf(e)) : ''}</span></summary>
    <div class="he-b">${e.ex.map(x => `<div><b>${esc(x.name)}</b> <span>${x.sets.filter(s => s.done).map(s => esc(s.reps) + (num(s.kg) ? ' × ' + esc(s.kg) + ' kg' : '')).join(', ') || 'aucune série faite'}</span></div>`).join('')}
    ${e.notes ? `<p class="note">${esc(e.notes)}</p>` : ''}
    <button type="button" class="btn sec sm" data-del="${esc(e.id)}">Supprimer</button></div></details>`).join('')
    + (es.length > 8 ? `<button type="button" class="btn sec" id="h-all">${showAll ? 'Voir moins' : `Voir tout (${es.length})`}</button>` : '');
}

// ---------------------------------------------------------------- PLANNING
function renderPlan() {
  const ti = dayIdx(new Date());
  $('#plan').innerHTML = S.plan.days.map((d, i) => {
    const filled = d.rest || d.ex.length || d.title;
    let body;
    if (d.rest) body = '<p class="day-t">Repos</p><p class="mut">Récupération</p>';
    else if (filled) body = `<p class="day-t">${esc(dayName(d) || TYPES[d.type])}</p>
      <p class="mut">${TYPES[d.type]} · ${d.ex.length} exercice${d.ex.length > 1 ? 's' : ''}${d.ex.length ? ' · environ ' + fmtMin(estMs(d)) : ''}</p>
      <ul>${d.ex.map(e => `<li><span>${esc(e.name)}</span><span>${exLine(e)}</span></li>`).join('')}</ul>`;
    else body = '<p class="mut">Rien de prévu.</p>';
    return `<article class="day${i === ti ? ' today' : ''}${d.rest ? ' rest' : ''}">
      <header><h3>${DAYS[i]}</h3>${i === ti ? '<span class="tag">Aujourd’hui</span>' : ''}</header>
      <div class="day-b">${body}</div>
      <footer><button type="button" class="btn ${filled ? 'sec' : ''}" data-edit="${i}">${filled ? 'Modifier' : 'Préparer'}</button>
      ${!filled ? `<button type="button" class="btn sec" data-restday="${i}">Repos</button>` : ''}</footer></article>`;
  }).join('');
}

// ---------------------------------------------------------------- ÉDITEUR D'UN JOUR
const ed = $('#ed');
function openEd(i, draft) {
  edit = { i, draft: draft || clone(S.plan.days[i]) };
  $('#ed-day').textContent = DAYS[i].toLowerCase();
  $('#ed-to').innerHTML = DAYS.map((n, j) => j === i ? '' : `<option value="${j}">${n}</option>`).join('');
  $('#ed-model').value = '';
  fillEd();
  if (!ed.open) ed.showModal();
}
function fillEd() {
  const d = edit.draft;
  $('#ed-title').value = d.title;
  $('#ed-type').value = d.type;
  $('#ed-rest').checked = d.rest;
  $('#ed-work').hidden = d.rest;
  renderExRows();
}
function renderExRows() {
  const L = edit.draft.ex;
  $('#ed-ex').innerHTML = L.length ? L.map((e, k) => `<div class="exr" data-id="${esc(e.id)}">
    <label class="n" for="x-${esc(e.id)}-n">Exercice<input id="x-${esc(e.id)}-n" data-f="name" value="${esc(e.name)}" placeholder="Ex. Squat" autocomplete="off"></label>
    <label for="x-${esc(e.id)}-s">Séries<input id="x-${esc(e.id)}-s" data-f="sets" value="${esc(e.sets)}" inputmode="numeric"></label>
    <label for="x-${esc(e.id)}-r">Reps<input id="x-${esc(e.id)}-r" data-f="reps" value="${esc(e.reps)}"></label>
    <label for="x-${esc(e.id)}-k">Kg<input id="x-${esc(e.id)}-k" data-f="kg" value="${esc(e.kg)}" inputmode="decimal"></label>
    <label for="x-${esc(e.id)}-t">Repos (s)<input id="x-${esc(e.id)}-t" data-f="rest" value="${esc(e.rest)}" inputmode="numeric"></label>
    <div class="exr-b">
      <button type="button" class="ib" data-mv="-1" aria-label="Monter" ${k === 0 ? 'disabled' : ''}>${UP}</button>
      <button type="button" class="ib" data-mv="1" aria-label="Descendre" ${k === L.length - 1 ? 'disabled' : ''}>${DOWN}</button>
      <button type="button" class="ib del" data-rm aria-label="Supprimer l’exercice">${BIN}</button>
    </div></div>`).join('')
    : '<p class="empty">Aucun exercice. Ajoute-en un ou pars d’un modèle.</p>';
}
function readDraft() {           // nettoie la séance avant enregistrement
  const d = clone(edit.draft);
  d.title = d.title.trim();
  d.ex = d.ex.filter(e => e.name.trim()).map(e => ({ ...e, name: e.name.trim(), sets: String(Math.max(1, Math.round(num(e.sets)) || 1)) }));
  if (d.rest) d.ex = [];
  return d;
}
function closeEd() { edit = null; if (ed.open) ed.close(); }

$('#ed-title').addEventListener('input', e => { edit.draft.title = e.target.value; });
$('#ed-type').addEventListener('change', e => { edit.draft.type = e.target.value; });
$('#ed-rest').addEventListener('change', e => {
  edit.draft.rest = e.target.checked;
  if (e.target.checked && !edit.draft.title) edit.draft.title = 'Repos';
  if (!e.target.checked && edit.draft.title === 'Repos') edit.draft.title = '';
  fillEd();
});
$('#ed-model').addEventListener('change', e => {
  if (!e.target.value) return;
  const p = fromPreset(e.target.value);
  Object.assign(edit.draft, p);
  fillEd();
});
$('#ed-add').addEventListener('click', () => {
  const last = edit.draft.ex[edit.draft.ex.length - 1];
  edit.draft.ex.push(ex('', last?.sets || 3, last?.reps || 10, '', last?.rest || 90));
  renderExRows();
  document.querySelector('#ed-ex .exr:last-child input')?.focus();
});
$('#ed-ex').addEventListener('input', e => {
  const row = e.target.closest('.exr'), f = e.target.dataset.f;
  if (!row || !f) return;
  const it = edit.draft.ex.find(x => x.id === row.dataset.id);
  if (it) it[f] = e.target.value;
});
$('#ed-ex').addEventListener('click', e => {
  const b = e.target.closest('button'), row = e.target.closest('.exr');
  if (!b || !row) return;
  const L = edit.draft.ex, k = L.findIndex(x => x.id === row.dataset.id);
  if (b.hasAttribute('data-rm')) L.splice(k, 1);
  else if (b.dataset.mv) { const j = k + Number(b.dataset.mv); if (j < 0 || j >= L.length) return; [L[k], L[j]] = [L[j], L[k]]; }
  renderExRows();
});
$('#ed-f').addEventListener('submit', e => {
  e.preventDefault();
  const prev = clone(S.plan), i = edit.i;
  S.plan.days[i] = readDraft();
  savePlan(); closeEd(); render();
  toast(`${DAYS[i]} enregistré.`, () => { S.plan = prev; savePlan(); render(); });
});
$('#ed-copy').addEventListener('click', () => {
  const j = Number($('#ed-to').value), prev = clone(S.plan);
  const d = readDraft(); d.ex = d.ex.map(x => ({ ...x, id: uid() }));
  S.plan.days[j] = d; savePlan(); render();
  toast(`Séance copiée vers ${DAYS[j].toLowerCase()}.`, () => { S.plan = prev; savePlan(); render(); });
});
$('#ed-clear').addEventListener('click', () => { edit.draft = emptyDay(); fillEd(); });
$('#ed-cancel').addEventListener('click', closeEd);
$('#ed-x').addEventListener('click', closeEd);
ed.addEventListener('close', () => { edit = null; });

$('#p-fill').addEventListener('click', () => {
  const prev = clone(S.plan);
  S.plan.days = PROGRAMS[$('#p-prog').value].map(k => k ? fromPreset(k) : restDay());
  savePlan(); render();
  toast('Programme chargé. Adapte les charges à ton niveau.', () => { S.plan = prev; savePlan(); render(); });
});

// ---------------------------------------------------------------- SÉANCE
function renderSess() {
  const el = $('#sess');
  if (S.live) return renderRun(el);
  if (lastDone && S.hist[lastDone]) return renderSummary(el, S.hist[lastDone]);
  renderPick(el);
}

function renderPick(el) {
  const ti = dayIdx(new Date());
  if (selDay == null) selDay = ti;
  const d = S.plan.days[selDay], done = onDate(ymd(new Date()));
  el.innerHTML = `<div class="band head-band"><div class="wrap">
    <h1>Séance du jour</h1>
    ${done.length ? `<p class="okline">${CHECK}<span>Séance validée aujourd’hui : ${esc(done[0].title)}, ${fmtMin(done[0].dur)}.</span></p>` : ''}
    <label class="inline" for="s-day">Séance à faire
      <select id="s-day">${DAYS.map((n, i) => `<option value="${i}"${i === selDay ? ' selected' : ''}>${n}${i === ti ? ' (aujourd’hui)' : ''} : ${esc(dayName(S.plan.days[i]) || 'rien de prévu')}</option>`).join('')}</select>
    </label></div></div>
    <div class="band"><div class="wrap pick">
    ${isPlanned(d) ? `<div class="pick-c">
        <h2>${esc(dayName(d))}</h2>
        <p class="mut">${TYPES[d.type]} · ${d.ex.length} exercices · ${totalSets(d)} séries · environ ${fmtMin(estMs(d))}</p>
        <ol class="pl">${d.ex.map(e => `<li><b>${esc(e.name)}</b><span>${exLine(e)} · repos ${esc(e.rest)} s</span></li>`).join('')}</ol>
        <div class="row"><button type="button" class="btn big" id="s-go">Démarrer la séance</button><button type="button" class="btn sec" data-edit="${selDay}">Modifier</button></div>
      </div>`
      : `<div class="empty-c"><h2>${d.rest ? 'Jour de repos' : 'Pas de séance prévue'}</h2>
        <p>${d.rest ? 'Récupère bien, ou choisis la séance d’un autre jour juste au-dessus.' : 'Prépare ce jour dans le planning, ou choisis la séance d’un autre jour juste au-dessus.'}</p>
        <button type="button" class="btn sec" data-edit="${selDay}">Préparer ce jour</button></div>`}
    </div></div>`;
}

function startSession() {
  const d = S.plan.days[selDay];
  initAudio();
  S.live = {
    day: selDay, title: dayName(d), type: d.type, start: Date.now(), notes: '', restEnd: 0, restDur: 0,
    ex: d.ex.map(e => ({ name: e.name, rest: Math.max(0, Math.round(num(e.rest))), sets: Array.from({ length: Math.max(1, Math.round(num(e.sets))) }, () => ({ reps: e.reps, kg: e.kg, done: false })) })),
  };
  saveLocal(); render(); window.scrollTo(0, 0);
}

const setRow = (i, j, s) => `<tr class="${s.done ? 'done' : ''}" data-s="${i}-${j}">
  <td>${j + 1}</td>
  <td><input id="s${i}-${j}-r" data-f="reps" value="${esc(s.reps)}" aria-label="Répétitions, série ${j + 1}"></td>
  <td><input id="s${i}-${j}-k" data-f="kg" value="${esc(s.kg)}" inputmode="decimal" aria-label="Charge en kg, série ${j + 1}"></td>
  <td><button type="button" class="chk" data-chk="${i}-${j}" aria-pressed="${s.done}" aria-label="Série ${j + 1} faite">${CHECK}</button></td></tr>`;

function renderRun(el) {
  const L = S.live;
  el.innerHTML = `<div class="band run-top"><div class="wrap">
    <p class="kick">Séance en cours</p>
    <h1>${esc(L.title)}</h1>
    <div class="run-m"><div><b id="r-el">00:00</b><small>durée</small></div><div><b id="r-n"></b><small>séries faites</small></div></div>
    <div class="pbar"><i id="r-p"></i></div></div></div>
    <div class="rp" id="r-rest" hidden><div class="wrap rp-in">
      <div><small id="r-rl">Repos</small><b id="r-rt">0:00</b></div>
      <div class="pbar"><i id="r-rb"></i></div>
      <div class="row"><button type="button" class="btn onblue sm" data-radd="-15">−15 s</button><button type="button" class="btn onblue sm" data-radd="15">+15 s</button><button type="button" class="btn yel sm" id="r-skip">Passer</button></div>
    </div></div>
    <div class="band"><div class="wrap run">
    ${L.ex.map((x, i) => `<article class="exc" data-x="${i}">
      <header><h3>${esc(x.name)}</h3><span class="mut">repos ${x.rest} s</span></header>
      <table class="sets"><thead><tr><th>Série</th><th>Reps</th><th>Kg</th><th><span class="sr">Faite</span></th></tr></thead>
      <tbody>${x.sets.map((s, j) => setRow(i, j, s)).join('')}</tbody></table>
      <button type="button" class="btn sec sm" data-addset="${i}">+ Ajouter une série</button></article>`).join('')}
    <label class="notes" for="r-notes">Notes de séance<textarea id="r-notes" rows="3" placeholder="Sensations, records, douleurs…">${esc(L.notes)}</textarea></label>
    <div class="row end"><button type="button" class="btn sec" id="r-quit">Abandonner</button><button type="button" class="btn big" id="r-val">Valider la séance</button></div>
    </div></div>`;
  updateProgress(); tick();
}

function updateProgress() {
  const L = S.live; if (!L) return;
  const n = setsDone(L), t = setsAll(L);
  const rn = $('#r-n'), rp = $('#r-p');
  if (rn) rn.textContent = `${n} / ${t}`;
  if (rp) rp.style.width = (t ? n / t * 100 : 0) + '%';
  document.querySelectorAll('.exc').forEach(a => { const x = L.ex[a.dataset.x]; a.classList.toggle('full', !!x && x.sets.every(s => s.done)); });
}

function startRest(sec) {
  if (!S.live || sec <= 0) return;
  S.live.restDur = sec * 1000; S.live.restEnd = Date.now() + sec * 1000; restMsgUntil = 0;
  saveLocal(); tick();
}

function tick() {
  if (cur !== 'seance' || !S.live) return;
  const now = Date.now(), el = $('#r-el');
  if (el) el.textContent = fmtClock(now - S.live.start);
  const box = $('#r-rest'); if (!box) return;
  const L = S.live;
  if (L.restEnd) {
    const left = L.restEnd - now;
    if (left > 0) {
      box.hidden = false; box.classList.remove('go');
      $('#r-rl').textContent = 'Repos';
      $('#r-rt').textContent = fmtClock(left).replace(/^0/, '');
      $('#r-rb').style.width = Math.min(100, left / L.restDur * 100) + '%';
      return;
    }
    L.restEnd = 0; saveLocal(); beep(); restMsgUntil = now + 3000;
  }
  if (now < restMsgUntil) {
    box.hidden = false; box.classList.add('go');
    $('#r-rl').textContent = 'Fin du repos'; $('#r-rt').textContent = 'C’est reparti';
    $('#r-rb').style.width = '0%';
  } else box.hidden = true;
}
setInterval(tick, 250);

function finishSession() {
  const L = S.live, end = Date.now();
  const e = {
    id: String(L.start), date: ymd(new Date(L.start)), day: L.day, title: L.title, type: L.type,
    start: L.start, end, dur: end - L.start, notes: L.notes.trim(),
    ex: L.ex.map(x => ({ name: x.name, sets: x.sets.map(s => ({ reps: String(s.reps), kg: String(s.kg), done: !!s.done })) })),
  };
  S.hist[e.id] = e; S.live = null; lastDone = e.id;
  saveHist(e.id); render(); window.scrollTo(0, 0);
}

function renderSummary(el, e) {
  const v = volOf(e);
  el.innerHTML = `<div class="band run-top"><div class="wrap">
    <p class="kick">${esc(cap(parseYmd(e.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })))}</p>
    <h1>Séance validée : ${esc(e.title)}</h1>
    <div class="sum"><div><b>${fmtMin(e.dur)}</b>durée</div><div><b>${setsDone(e)} / ${setsAll(e)}</b>séries faites</div>${v ? `<div><b>${fmtKg(v)}</b>soulevés</div>` : ''}</div>
    </div></div>
    <div class="band"><div class="wrap run">
      ${e.ex.map(x => `<div class="exc"><header><h3>${esc(x.name)}</h3><span class="mut">${x.sets.filter(s => s.done).length} / ${x.sets.length} séries</span></header>
        <p class="mut">${x.sets.filter(s => s.done).map(s => esc(s.reps) + (num(s.kg) ? ' × ' + esc(s.kg) + ' kg' : '')).join(', ') || 'Aucune série faite'}</p></div>`).join('')}
      ${e.notes ? `<p class="note">${esc(e.notes)}</p>` : ''}
      <div class="row"><a class="btn" href="#accueil">Retour à l’accueil</a><button type="button" class="btn sec" id="s-new">Faire une autre séance</button></div>
    </div></div>`;
}

// son de fin de repos (le navigateur exige un clic avant de pouvoir jouer un son)
function initAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch (e) { } }
function beep() {
  try {
    if (actx) [0, .28, .56].forEach((t, k) => {
      const o = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + t;
      o.frequency.value = k === 2 ? 1320 : 880;
      g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.3, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .2);
      o.connect(g).connect(actx.destination); o.start(at); o.stop(at + .22);
    });
  } catch (e) { }
  try { navigator.vibrate?.([200, 100, 200]); } catch (e) { }
}

// ---------------------------------------------------------------- événements globaux
function arm(b, label) {          // confirmation en deux clics, sans fenêtre « confirm »
  if (b.dataset.armed) return true;
  b.dataset.armed = '1'; b.dataset.label = b.textContent; b.textContent = label;
  setTimeout(() => { if (b.isConnected && b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 4000);
  return false;
}

document.addEventListener('click', e => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.dataset.edit != null) {
    e.preventDefault();
    const i = Number(t.dataset.edit);
    if (location.hash !== '#planning') location.hash = 'planning';
    openEd(i);
    return;
  }
  if (t.dataset.sum) { lastDone = t.dataset.sum; if (location.hash === '#seance') render(); return; }
  if (t.dataset.restday != null) {
    const i = Number(t.dataset.restday), prev = clone(S.plan);
    S.plan.days[i] = restDay(); savePlan(); render();
    toast(`${DAYS[i]} : jour de repos.`, () => { S.plan = prev; savePlan(); render(); });
    return;
  }
  if (t.dataset.del) {
    if (!arm(t, 'Confirmer la suppression')) return;
    const id = t.dataset.del, old = S.hist[id];
    delete S.hist[id]; saveHist(id); render();
    toast('Séance supprimée.', () => { S.hist[id] = old; saveHist(id); render(); });
    return;
  }
  if (t.id === 'h-all') { showAll = !showAll; renderHist(); return; }
  if (t.id === 's-go') return startSession();
  if (t.id === 's-new') { lastDone = null; render(); return; }
  if (!S.live) return;
  // --- pendant la séance
  if (t.dataset.chk) {
    initAudio();
    const [i, j] = t.dataset.chk.split('-').map(Number), s = S.live.ex[i].sets[j];
    s.done = !s.done;
    t.setAttribute('aria-pressed', s.done);
    t.closest('tr').classList.toggle('done', s.done);
    if (s.done) {
      // reporte la charge sur la série suivante si elle est vide
      const nx = S.live.ex[i].sets[j + 1];
      if (nx && !nx.done && !String(nx.kg).trim() && String(s.kg).trim()) { nx.kg = s.kg; const inp = document.getElementById(`s${i}-${j + 1}-k`); if (inp) inp.value = s.kg; }
      startRest(S.live.ex[i].rest);
    }
    saveLocal(); updateProgress();
    return;
  }
  if (t.dataset.addset != null) {
    const x = S.live.ex[Number(t.dataset.addset)], last = x.sets[x.sets.length - 1];
    x.sets.push({ reps: last?.reps ?? '', kg: last?.kg ?? '', done: false });
    saveLocal(); render();
    return;
  }
  if (t.dataset.radd) {
    const L = S.live;
    if (L.restEnd) { L.restEnd = Math.max(Date.now() + 1000, L.restEnd + Number(t.dataset.radd) * 1000); L.restDur = Math.max(L.restDur, L.restEnd - Date.now()); saveLocal(); tick(); }
    return;
  }
  if (t.id === 'r-skip') { S.live.restEnd = 0; restMsgUntil = 0; saveLocal(); tick(); return; }
  if (t.id === 'r-quit') {
    if (!arm(t, 'Confirmer l’abandon')) return;
    S.live = null; saveLocal(); render(); toast('Séance abandonnée.');
    return;
  }
  if (t.id === 'r-val') {
    const left = setsAll(S.live) - setsDone(S.live);
    if (left > 0 && !arm(t, `Valider quand même (${left} série${left > 1 ? 's' : ''} non faite${left > 1 ? 's' : ''})`)) return;
    finishSession();
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (!S.live) return;
  if (t.id === 'r-notes') { S.live.notes = t.value; saveLocal(); return; }
  const tr = t.closest('tr[data-s]');
  if (tr && t.dataset.f) { const [i, j] = tr.dataset.s.split('-').map(Number); S.live.ex[i].sets[j][t.dataset.f] = t.value; saveLocal(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 's-day') { selDay = Number(e.target.value); render(); }
});

function toast(msg, undo) {
  const t = $('#toast');
  t.textContent = '';
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Annuler'; b.onclick = () => { undo(); t.hidden = true; }; t.append(b); }
  t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 6000);
}

addEventListener('hashchange', route);
addEventListener('claude:export', e => e.detail.setRows('#hist', entries().map(x => ({
  Date: x.date, Séance: x.title, Durée: fmtMin(x.dur), Séries: `${setsDone(x)} / ${setsAll(x)}`, Volume: fmtKg(volOf(x)),
  Détail: x.ex.map(y => `${y.name} : ${y.sets.filter(s => s.done).map(s => s.reps + (num(s.kg) ? '×' + s.kg + 'kg' : '')).join(', ')}`).join(' ; '),
  Notes: x.notes || '',
}))));

// ---------------------------------------------------------------- démarrage
// garde la fenêtre d'édition ouverte si la page se recharge pendant une modification
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ edit: edit && ed.open ? edit : null, selDay }));
function boot(d) {
  d = d || {};
  loadLocal();
  if (d.selDay != null) selDay = d.selDay;
  route();
  if (d.edit?.draft) openEd(d.edit.i, d.edit.draft);
  connect();
}
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
