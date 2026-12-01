// Kambuyam Éducation : application (mode démonstration, données gardées dans le navigateur).
{
const C = window.KE_CONFIG || {}, D = window.KE_DATA;
const COM = C.commission ?? 0.10;

/* ---------- petits outils ---------- */
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('ke_' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('ke_' + k, JSON.stringify(v)); } catch {} }
};
let L = store.get('lang', (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr');
const x = (fr, en) => L === 'en' ? en : fr;
const tr = o => o == null ? '' : typeof o === 'string' ? o : (o[L] ?? o.fr);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fcfa = n => Math.round(n).toLocaleString(L === 'en' ? 'en-US' : 'fr-FR').replace(/ | /g, ' ') + ' FCFA';
const $ = s => document.querySelector(s);
const uid = p => p + Math.random().toString(36).slice(2, 9);
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysTo = iso => Math.ceil((new Date(iso + 'T07:30:00') - today()) / 864e5);
const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString(L === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
const initials = n => n.replace(/^(M\.|Mme|Mr|Mrs)\s+/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const pic = (name, cls = '') => `<span class="pic ${cls}" style="background:hsl(${hue(name)} 55% 38%)" aria-hidden="true">${esc(initials(name))}</span>`;
const SUBJ = k => tr(D.subjects[k]) || k, LVL = k => tr(D.levels[k]) || k, MODE = k => tr(D.modes[k]) || k;
const EX = id => D.exams.find(e => e.id === id);

const I = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  book: '<path d="M4 5.5Q8 4 12 6.5V20Q8 17.5 4 19Z"/><path d="M20 5.5Q16 4 12 6.5V20q4-2.5 8-1Z"/>',
  brain: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 9 18.5V4.5Z"/><path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5 3 3 0 0 1-4.5 5.5V4.5Z"/>',
  paper: '<path d="M6 3.5h8l4 4V20.5H6Z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/>',
  bulb: '<path d="M9 17.5h6M10 20.5h4M12 3.5a5.5 5.5 0 0 0-3 10.1V15h6v-1.4a5.5 5.5 0 0 0-3-10.1Z"/>',
  people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-9.6A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 2.3c0 5.2-7.5 9.6-7.5 9.6Z"/>',
  shield: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  hand: '<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6a1.5 1.5 0 0 1 3 0v6M16 9.5a1.5 1.5 0 0 1 3 0V14a6.5 6.5 0 0 1-6.5 6.5h-1A6 6 0 0 1 6 16.8L4.2 13a1.5 1.5 0 0 1 2.6-1.5L7 12"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  wallet: '<path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5Z"/><path d="M4 7.5 15 4v3.5M16 13.5h1.5"/>',
  note: '<path d="M5 4.5h14v15H5Z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'
};
const ic = (n, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || I.book}</svg>`;

/* ---------- motion ---------- */
const RM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
if (!RM && 'IntersectionObserver' in window) document.documentElement.classList.add('js');
const io = document.documentElement.classList.contains('js') ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target.dataset.count != null) countUp(e.target); } }), { rootMargin: '0px 0px -6% 0px' }) : null;
function countUp(el) {
  const to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suf || '';
  const f = v => v.toLocaleString(L === 'en' ? 'en-US' : 'fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (RM || !to) { el.textContent = f(to); return; }
  const t0 = performance.now(), d = 1100;
  const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = f(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function motion(root) {
  // cartes, blocs et lignes apparaissent en douceur au défilement, avec un léger décalage
  const groups = root.querySelectorAll('.grid,.exams,.guides,.feats,.facts,.steps,.rows,.kpis,.two,.week');
  groups.forEach(g => [...g.children].forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--i', Math.min(i, 8)); }));
  root.querySelectorAll('.band>h2,.cta,.ehead,.box').forEach(el => el.classList.add('rv'));
  root.querySelectorAll('.board li,.slot').forEach((el, i) => el.style.setProperty('--i', i));
  root.querySelectorAll('.rv:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in'));
  root.querySelectorAll('[data-count]').forEach(el => { if (!el.closest('.rv')) { if (io) io.observe(el); else countUp(el); } });
  root.querySelectorAll('.rv [data-count]').forEach(el => io ? io.observe(el) : countUp(el));
}

/* ---------- base de démonstration ---------- */
const DEMO_USERS = [
  { id: 'u_fam', role: 'famille', name: 'Mme Edimo', phone: '690 00 00 01', child: 'Junior (3e)', city: 'Douala' },
  { id: 'u_prof', role: 'prof', name: 'Hervé Tchinda', phone: '690 00 00 02', tutorId: 't1', city: 'Douala' },
  { id: 'u_admin', role: 'admin', name: 'Admin Kambuyam', phone: '690 00 00 03' }
];
function addDays(n) { const d = today(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function seed() {
  return {
    v: 1,
    users: DEMO_USERS.slice(),
    tutors: [],
    bookings: [
      { id: 'b1', ref: 'KE-4821', fam: 'u_fam', tutor: 't1', student: 'Junior (3e)', subject: 'maths', formula: 'pack', hours: 8, mode: 'dom', date: addDays(-9), time: '16:00', amount: 25200, op: 'om', status: 'valide', created: addDays(-12), report: { topics: x('Théorème de Pythagore, équations du premier degré', 'Pythagoras, linear equations'), homework: x('Exercices 4 à 9 page 112', 'Exercises 4 to 9 p.112'), progress: 4, present: true, comment: x('Junior comprend vite quand il ose demander. À revoir : les fractions.', 'Junior learns fast when he asks questions. To review: fractions.') }, review: { stars: 5, text: x('Très sérieux, Junior a repris confiance.', 'Very serious, Junior regained confidence.') } },
      { id: 'b2', ref: 'KE-5310', fam: 'u_fam', tutor: 't1', student: 'Junior (3e)', subject: 'physique', formula: 'heure', hours: 2, mode: 'dom', date: addDays(3), time: '16:00', amount: 7000, op: 'momo', status: 'confirme', created: addDays(-1) },
      { id: 'b3', ref: 'KE-5377', fam: 'u_x1', famName: 'M. Abanda', tutor: 't1', student: 'Prisca (1re C)', subject: 'maths', formula: 'essai', hours: 1, mode: 'ligne', date: addDays(2), time: '18:30', amount: 3500, op: 'om', status: 'demande', created: addDays(0) },
      { id: 'b4', ref: 'KE-5102', fam: 'u_x2', famName: 'Mme Fouda', tutor: 't1', student: 'Kevin (Tle D)', subject: 'maths', formula: 'heure', hours: 2, mode: 'dom', date: addDays(-2), time: '15:00', amount: 7000, op: 'momo', status: 'confirme', created: addDays(-5) }
    ],
    apps: [
      { id: 'a1', name: 'Nadège Mvondo', phone: '677 00 00 10', city: 'Yaoundé', area: 'Mvog-Ada', sys: 'fr', subjects: ['svt', 'chimie'], levels: ['college', 'lycee'], modes: ['dom', 'ligne'], price: 3000, diploma: 'Licence de biochimie, Université de Yaoundé I', years: 2, bio: 'Étudiante en master, je donne des cours de SVT depuis deux ans.', avail: 'Week-end', status: 'attente', created: addDays(-1), docs: { cni: true, diplome: true } }
    ],
    plans: {}, scores: {},
    solid: [{ id: 's1', name: 'Blessing N.', region: 'Nord-Ouest', level: 'college', exam: 'gceo', phone: '670 00 00 20', note: 'Displaced to Douala, missed 2 school years.', status: 'attente', created: addDays(-3) }],
    sponsors: [{ id: 'p1', name: x('Anonyme', 'Anonymous'), hours: 10, amount: 25000, created: addDays(-6) }, { id: 'p2', name: 'Association des anciens du Lycée de Bonabéri', hours: 40, amount: 100000, created: addDays(-4) }],
    disputes: [], msgs: []
  };
}
let db = store.get('db', null);
if (!db || db.v !== 1) { db = seed(); store.set('db', db); }
const save = () => store.set('db', db);
let me = db.users.find(u => u.id === store.get('me', null)) || null;
const setMe = u => { me = u; store.set('me', u ? u.id : null); };

function tutors() {
  const extra = db.tutors.map(t => ({ ...t }));
  return D.tutors.map(t => ({ ...t, ...(db.tutorEdits?.[t.id] || {}) })).concat(extra).filter(t => t.visible !== false || (me && me.tutorId === t.id));
}
const T = id => tutors().find(t => t.id === id) || D.tutors.find(t => t.id === id) || db.tutors.find(t => t.id === id);
function tutorRating(t) {
  const rs = db.bookings.filter(b => b.tutor === t.id && b.review);
  const n = (t.reviews || 0) + rs.length;
  const sum = (t.rating || 0) * (t.reviews || 0) + rs.reduce((a, b) => a + b.review.stars, 0);
  return { n, r: n ? sum / n : 0 };
}

/* ---------- interface commune ---------- */
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3200); }
const dlg = $('#dlg');
function modal(html) { $('#dlgb').innerHTML = html; if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } } return $('#dlgb'); }
function closeModal() { try { dlg.close(); } catch { dlg.removeAttribute('open'); } }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) closeModal(); });

// Paiement simulé (Orange Money / MTN MoMo).
function payFlow(amount, op, phone, label) {
  return new Promise(res => {
    const opn = op === 'om' ? 'Orange Money' : 'MTN Mobile Money';
    const b = modal(`<h2>${x('Paiement', 'Payment')} ${esc(opn)}</h2><p>${esc(label)}</p><p class="price">${fcfa(amount)}</p>
      <div class="spin" role="img" aria-label="${x('En attente', 'Waiting')}"></div>
      <p style="text-align:center">${x('Confirmez le paiement sur votre téléphone', 'Confirm the payment on your phone')} <b>${esc(phone)}</b>${x(' avec votre code secret.', ' with your PIN.')}</p>
      <p class="note">${x('Démonstration : aucun argent n\'est prélevé.', 'Demo: no money is taken.')}</p>`);
    setTimeout(() => {
      b.innerHTML = `<svg class="okdraw" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="m15 27 7 7 15-15"/></svg><h2 class="ok" style="text-align:center">${x('Paiement reçu', 'Payment received')}</h2><p>${fcfa(amount)} · ${esc(opn)}</p><p>${x('L\'argent est gardé en sécurité par Kambuyam. Il est versé au professeur seulement après le cours.', 'Kambuyam holds the money safely. The tutor is paid only after the lesson.')}</p><button class="btn" data-close type="button">OK</button>`;
      res(true);
    }, 1800);
  });
}
const payFields = (pfx, phone = '') => `<fieldset class="full"><legend>${x('Payer avec', 'Pay with')}</legend><div class="pay">
  <label><input type="radio" name="${pfx}-op" value="om" checked><span class="om">OM</span>Orange Money</label>
  <label><input type="radio" name="${pfx}-op" value="momo"><span class="mo">MoMo</span>MTN MoMo</label></div>
  <div style="margin-top:10px"><label for="${pfx}-tel">${x('Numéro qui paie', 'Paying number')}</label><input id="${pfx}-tel" type="tel" inputmode="tel" required placeholder="6XX XX XX XX" value="${esc(phone)}" pattern="[0-9 +]{9,16}"></div></fieldset>`;

function renderChrome() {
  document.documentElement.lang = L;
  document.title = x('Kambuyam Éducation', 'Kambuyam Education');
  $('.brand i').textContent = x('éducation', 'education');
  $('#proto').innerHTML = `<b>${x('Version de démonstration', 'Demo version')}</b> · ${x('profils d\'exemple, paiements simulés, données gardées sur votre appareil.', 'sample profiles, simulated payments, data kept on your device.')}`;
  const links = [['profs', 'search', x('Trouver un prof', 'Find a tutor')], ['examens', 'cal', x('Prépa examens', 'Exam prep')], ['methodes', 'book', x('Méthodes', 'Study guides')], ['solidaire', 'heart', x('Cours solidaires', 'Solidarity')], ['devenir-prof', 'hand', x('Devenir prof', 'Become a tutor')]];
  $('#nav').innerHTML = `<div class="nav-links">${links.map(([h, i, l]) => `<a href="#${h}" data-r="${h}">${ic(i)}${l}</a>`).join('')}</div>
    <div class="nav-acc">${me ? `<a href="#compte" class="who" data-r="compte"><span class="av">${esc(initials(me.name))}</span>${x('Mon espace', 'My space')}</a>` : `<a href="#connexion" class="btn sm">${x('Se connecter', 'Log in')}</a>`}</div>`;
  $('#lang').innerHTML = `<button type="button" data-lang="fr" aria-pressed="${L === 'fr'}">FR</button><button type="button" data-lang="en" aria-pressed="${L === 'en'}">EN</button>`;
  $('#ftr').innerHTML = `<div class="wrap"><div><b style="font:800 20px Nunito">Kambuyam ${x('Éducation', 'Education')}</b><p>${x('Des répétiteurs vérifiés et des outils pour réussir ses examens, partout au Cameroun, en français et en anglais.', 'Verified tutors and tools to pass your exams, everywhere in Cameroon, in French and English.')}</p><p class="note">${x('Un service de la plateforme Kambuyam.', 'A Kambuyam platform service.')} <a href="https://kambuyam.com/">Kambuyam Home</a></p></div>
    <div><b>${x('Explorer', 'Explore')}</b><br><a href="#profs">${x('Trouver un prof', 'Find a tutor')}</a><br><a href="#examens">${x('Prépa examens', 'Exam prep')}</a><br><a href="#planning">${x('Planning de révision', 'Revision planner')}</a><br><a href="#methodes">${x('Méthodes', 'Study guides')}</a></div>
    <div><b>Kambuyam</b><br><a href="#devenir-prof">${x('Devenir répétiteur', 'Become a tutor')}</a><br><a href="#solidaire">${x('Cours solidaires', 'Solidarity lessons')}</a><br><a href="#contact">${x('Nous contacter', 'Contact us')}</a></div></div>`;
}
$('#burger').addEventListener('click', () => { const o = $('#hdr').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); });
document.addEventListener('click', e => {
  const lb = e.target.closest('[data-lang]');
  if (lb) { L = lb.dataset.lang; store.set('lang', L); render(); return; }
  if (e.target.closest('#nav a')) { $('#hdr').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); }
});

/* ---------- routeur ---------- */
const filt = { subject: '', level: '', city: '', mode: '', sys: '', max: '', exam: '', sort: '' };
const routes = {};
function render() {
  renderChrome();
  const h = (location.hash || '#accueil').slice(1) || 'accueil';
  const [name, ...rest] = h.split('-');
  let key = routes[h] ? h : name, arg = routes[h] ? '' : rest.join('-');
  if (!routes[key]) { key = 'accueil'; arg = ''; }
  document.querySelectorAll('#nav [data-r]').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === h || (a.dataset.r === 'profs' && key === 'prof') || (a.dataset.r === 'examens' && (key === 'exam' || key === 'quiz' || key === 'planning')) || (a.dataset.r === 'methodes' && key === 'guide')));
  const m = $('#main');
  m.innerHTML = `<div class="view-in">${routes[key](arg)}</div>`;
  (routes[key].after || (() => {}))(arg);
  motion(m);
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- accueil ---------- */
const upcoming = () => D.exams.map(e => ({ ...e, d: daysTo(e.date) })).filter(e => e.d > 0).sort((a, b) => a.d - b.d);
const opt = (v, l, sel) => `<option value="${esc(v)}"${String(sel) === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
const subjOpts = sel => opt('', x('Toutes les matières', 'All subjects'), sel) + Object.keys(D.subjects).map(k => opt(k, SUBJ(k), sel)).join('');
const lvlOpts = sel => opt('', x('Tous les niveaux', 'All levels'), sel) + Object.keys(D.levels).map(k => opt(k, LVL(k), sel)).join('');
const cityOpts = sel => opt('', x('Tout le Cameroun', 'All of Cameroon'), sel) + D.cities.map(c => opt(c, c, sel)).join('');

routes.accueil = () => {
  const up = upcoming().slice(0, 5);
  const feat = tutors().slice().sort((a, b) => tutorRating(b).r * Math.log(tutorRating(b).n + 2) - tutorRating(a).r * Math.log(tutorRating(a).n + 2)).slice(0, 6);
  return `<section class="hero"><div class="wrap">
    <div><h1>${x('Le bon répétiteur, près de chez vous ou au téléphone', 'The right tutor, near you or on the phone')}</h1>
      <p class="lead">${x('Des professeurs vérifiés dans tout le Cameroun, du CEP aux concours, en français et en anglais. Vous payez par Orange Money ou MTN MoMo, et le prof n\'est payé qu\'après le cours.', 'Verified tutors all over Cameroon, from primary school to entrance exams, in French and English. Pay by Orange Money or MTN MoMo; the tutor is paid only after the lesson.')}</p>
      <form class="search" id="hs">
        <div><label for="hs-s">${x('Matière', 'Subject')}</label><select id="hs-s">${subjOpts(filt.subject)}</select></div>
        <div><label for="hs-l">${x('Niveau', 'Level')}</label><select id="hs-l">${lvlOpts(filt.level)}</select></div>
        <div><label for="hs-c">${x('Ville', 'City')}</label><select id="hs-c">${cityOpts(filt.city)}</select></div>
        <button class="btn" type="submit">${ic('search')}${x('Chercher', 'Search')}</button>
      </form>
      <div class="chips"><a class="chip" href="#exam-bac">${x('Préparer le Bac', 'Bac prep')}</a><a class="chip" href="#exam-gceo">GCE O Level</a><a class="chip" href="#exam-bepc">BEPC</a><button type="button" class="chip" data-quick="ligne">${x('Cours au téléphone', 'Lessons by phone')}</button></div>
    </div>
    <div class="board" aria-label="${x('Compte à rebours des examens', 'Exam countdown')}"><h2>${x('Avant le jour J', 'Before exam day')}</h2>
      <ul>${up.map(e => `<li><a href="#exam-${e.id}"><span class="dot" style="background:${e.color}"></span><span class="nm">${esc(tr(e.name))}<small>${x('vers le', 'around')} ${esc(fmtDate(e.date))}</small></span><span class="n"><span data-count="${e.d}">${e.d}</span><small>${x('jours', 'days')}</small></span></a></li>`).join('')}</ul>
      <p>${x('Dates estimées d\'après le calendrier officiel 2026, à confirmer par les communiqués 2027.', 'Dates estimated from the official 2026 calendar, to be confirmed by 2027 notices.')}</p><span class="chalk"></span></div>
  </div></section>

  <section class="wrap band"><h2>${x('Pourquoi Kambuyam Éducation', 'Why Kambuyam Education')}</h2>
    <div class="facts">
      <div class="fact"><b data-count="42" data-suf=" %">42 %</b>${x('des candidats ont réussi le Bac général en 2026, contre 47 % en 2025 (résultats provisoires de l\'OBC).', 'of candidates passed the general Bac in 2026, down from 47% in 2025 (OBC provisional results).')}</div>
      <div class="fact"><b data-count="61.78" data-suf=" %">61,78 %</b>${x('de réussite au GCE A Level en 2026, en chute de plus de 17 points (GCE Board).', 'pass rate at GCE A Level in 2026, down more than 17 points (GCE Board).')}</div>
      <div class="fact"><b data-count="49" data-suf=" %">49 %</b>${x('seulement de réussite pour les candidats libres au GCE 2026, contre 74 % pour les élèves scolarisés.', 'pass rate for external GCE candidates in 2026, against 74% for school candidates.')}</div>
    </div>
    <p class="note" style="margin-top:14px">${x('Classes surchargées, élèves privés d\'école dans les régions en crise, répétiteurs trouvés au bouche-à-oreille sans garantie, fausses épreuves vendues sur WhatsApp : Kambuyam s\'attaque à ces problèmes concrets.', 'Overcrowded classes, children out of school in crisis regions, tutors found by word of mouth with no guarantee, fake papers sold on WhatsApp: Kambuyam tackles these real problems.')}</p>
  </section>

  <section class="soft"><div class="wrap band"><h2>${x('Ce qui change pour les familles', 'What changes for families')}</h2><div class="feats">
    ${[['shield', x('Profs vérifiés', 'Verified tutors'), x('Pièce d\'identité, diplôme et entretien contrôlés par notre équipe avant toute mise en ligne.', 'ID, diploma and interview checked by our team before going live.')],
      ['wallet', x('Payé après le cours', 'Paid after the lesson'), x('Votre argent est gardé par Kambuyam et versé au prof quand vous confirmez que le cours a eu lieu.', 'Your money is held by Kambuyam and released when you confirm the lesson happened.')],
      ['note', x('Compte-rendu aux parents', 'Report for parents'), x('Après chaque cours : présence, notions vues, devoirs et progrès. Même à distance, vous suivez.', 'After each lesson: attendance, topics, homework and progress, even from far away.')],
      ['phone', x('Cours au téléphone', 'Lessons by phone'), x('Appel audio, WhatsApp et photos du cahier : peu de données, utile dans les villes sans prof spécialisé.', 'Audio calls, WhatsApp and notebook photos: little data, useful where no specialist tutor lives nearby.')],
      ['people', x('Petits groupes moins chers', 'Cheaper small groups'), x('De 2 à 4 élèves avec le même prof : chacun paie 40 % de moins.', '2 to 4 students with the same tutor: each pays 40% less.')],
      ['globe', x('Francophone et anglophone', 'Francophone and anglophone'), x('BEPC, Probatoire, Bac comme GCE O et A Level : les deux systèmes, les deux langues.', 'BEPC, Probatoire, Bac as well as GCE O and A Level: both systems, both languages.')]
    ].map(([i, h, p]) => `<div class="feat">${ic(i)}<h3>${h}</h3><p>${p}</p></div>`).join('')}
  </div></div></section>

  <section class="wrap band"><h2>${x('Des répétiteurs près de chez vous', 'Tutors near you')}</h2><div class="grid">${feat.map(tcard).join('')}</div>
    <p class="note" style="margin-top:12px">${x('Profils d\'exemple pour la démonstration.', 'Sample profiles for the demo.')}</p>
    <p><a class="btn ghost" href="#profs">${x('Voir tous les profs', 'See all tutors')}</a></p></section>

  <section class="wrap band"><h2>${x('Comment ça marche', 'How it works')}</h2><div class="steps">
    <div><h3>${x('Choisissez', 'Choose')}</h3>${x('Matière, niveau, ville ou cours en ligne. Comparez les profils, les avis et les prix à l\'heure.', 'Subject, level, city or online. Compare profiles, reviews and hourly prices.')}</div>
    <div><h3>${x('Réservez et payez', 'Book and pay')}</h3>${x('Un cours d\'essai, à l\'heure, un pack du mois ou en petit groupe. Paiement mobile sécurisé.', 'A trial lesson, by the hour, a monthly pack or a small group. Secure mobile payment.')}</div>
    <div><h3>${x('Suivez les progrès', 'Follow progress')}</h3>${x('Le prof envoie un compte-rendu, vous confirmez le cours, il est payé. Pas satisfait du 1er cours ? Remboursé.', 'The tutor sends a report, you confirm the lesson, they get paid. Unhappy with the first lesson? Refunded.')}</div>
  </div></section>

  <section class="wrap band"><div class="cta"><div><h2>${x('Révisez gratuitement, même sans prof', 'Revise for free, even without a tutor')}</h2><p>${x('Planning de révision sur mesure, quiz d\'entraînement par examen et guides de méthode. Fonctionne même avec une connexion faible.', 'Custom revision plan, practice quizzes for each exam and study guides. Works even on a weak connection.')}</p></div>
    <div class="btns"><a class="btn green" href="#planning">${x('Créer mon planning', 'Build my plan')}</a><a class="btn ghost" style="color:#fff;border-color:#fff" href="#examens">${x('Voir les examens', 'See exams')}</a></div></div></section>

  <section class="wrap band" style="padding-top:0"><div class="cta green"><div><h2>${x('Cours solidaires', 'Solidarity lessons')}</h2><p>${x('Des heures de cours offertes aux élèves déplacés ou privés d\'école dans le Nord-Ouest, le Sud-Ouest et l\'Extrême-Nord, financées par des parrains.', 'Free lessons for displaced or out-of-school students in the North-West, South-West and Far North, funded by sponsors.')}</p></div>
    <a class="btn" style="background:#fff;color:#14532d" href="#solidaire">${x('Aider ou demander une place', 'Help or ask for a place')}</a></div></section>`;
};
routes.accueil.after = () => {
  $('#hs').addEventListener('submit', e => { e.preventDefault(); Object.assign(filt, { subject: $('#hs-s').value, level: $('#hs-l').value, city: $('#hs-c').value, exam: '', mode: '' }); location.hash = 'profs'; });
  document.querySelector('[data-quick]').addEventListener('click', () => { Object.assign(filt, { mode: 'ligne', exam: '' }); location.hash = 'profs'; });
};

/* ---------- recherche de profs ---------- */
function tcard(t) {
  const { n, r } = tutorRating(t);
  const online = filt.city && t.city !== filt.city && t.modes.includes('ligne');
  return `<a class="tcard" href="#prof-${esc(t.id)}"><div class="thead">${pic(t.name)}<div><div class="tname">${esc(t.name)}</div><div class="tloc">${esc(t.city)} · ${esc(t.area || '')}</div></div></div>
    <div class="badges"><span class="bd v">✓ ${x('Vérifié', 'Verified')}</span>${t.sys === 'both' ? `<span class="bd">FR · EN</span>` : `<span class="bd">${t.sys === 'en' ? x('Anglophone', 'Anglophone') : x('Francophone', 'Francophone')}</span>`}${online ? `<span class="bd w">${x('En ligne', 'Online')}</span>` : ''}${t.solidarity ? `<span class="bd s">${x('Solidaire', 'Solidarity')}</span>` : ''}</div>
    <div>${t.subjects.map(SUBJ).map(esc).join(', ')}</div>
    <div class="note">${t.levels.map(LVL).map(esc).join(' · ')}</div>
    <div class="tfoot"><span class="star">${n ? `★ ${r.toFixed(1)} <span class="note">(${n})</span>` : x('Nouveau', 'New')}</span><span class="price">${fcfa(t.price)}<small>/h</small></span></div></a>`;
}
function filtered() {
  let list = tutors().filter(t =>
    (!filt.subject || t.subjects.includes(filt.subject)) && (!filt.level || t.levels.includes(filt.level)) &&
    (!filt.mode || t.modes.includes(filt.mode)) && (!filt.sys || t.sys === filt.sys || t.sys === 'both') &&
    (!filt.max || t.price <= +filt.max) && (!filt.exam || (t.exams || []).includes(filt.exam)) &&
    (!filt.city || t.city === filt.city || t.modes.includes('ligne')));
  if (filt.sort === 'asc') list.sort((a, b) => a.price - b.price);
  else if (filt.sort === 'desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => ((b.city === filt.city) - (a.city === filt.city)) || tutorRating(b).r - tutorRating(a).r);
  return list;
}
routes.profs = () => `<div class="wrap band"><h1>${x('Trouver un répétiteur', 'Find a tutor')}</h1>
  <form class="filters" id="flt">
    <div><label for="f-s">${x('Matière', 'Subject')}</label><select id="f-s" data-k="subject">${subjOpts(filt.subject)}</select></div>
    <div><label for="f-l">${x('Niveau', 'Level')}</label><select id="f-l" data-k="level">${lvlOpts(filt.level)}</select></div>
    <div><label for="f-c">${x('Ville', 'City')}</label><select id="f-c" data-k="city">${cityOpts(filt.city)}</select></div>
    <div><label for="f-m">${x('Type de cours', 'Lesson type')}</label><select id="f-m" data-k="mode">${opt('', x('Tous', 'All'), filt.mode)}${Object.keys(D.modes).map(k => opt(k, MODE(k), filt.mode)).join('')}</select></div>
    <div><label for="f-y">${x('Système', 'System')}</label><select id="f-y" data-k="sys">${opt('', x('Les deux', 'Both'), filt.sys)}${opt('fr', x('Francophone', 'Francophone'), filt.sys)}${opt('en', x('Anglophone', 'Anglophone'), filt.sys)}</select></div>
    <div><label for="f-e">${x('Examen préparé', 'Exam')}</label><select id="f-e" data-k="exam">${opt('', x('Tous', 'All'), filt.exam)}${D.exams.map(e => opt(e.id, tr(e.name), filt.exam)).join('')}</select></div>
    <div><label for="f-x">${x('Prix max par heure', 'Max price per hour')}</label><select id="f-x" data-k="max">${opt('', x('Sans limite', 'No limit'), filt.max)}${[2000, 2500, 3000, 4000, 5000].map(v => opt(v, fcfa(v), filt.max)).join('')}</select></div>
    <div><label for="f-o">${x('Trier', 'Sort')}</label><select id="f-o" data-k="sort">${opt('', x('Mieux notés', 'Top rated'), filt.sort)}${opt('asc', x('Prix croissant', 'Price: low to high'), filt.sort)}${opt('desc', x('Prix décroissant', 'Price: high to low'), filt.sort)}</select></div>
  </form>
  <div class="resbar"><p id="count"></p><button type="button" class="linkbtn" id="f-clear">${x('Effacer les filtres', 'Clear filters')}</button></div>
  <div class="grid" id="list"></div>
  <p class="note" style="margin-top:16px">${x('Profils d\'exemple pour la démonstration. Quand une ville est choisie, les profs qui donnent cours en ligne apparaissent aussi.', 'Sample profiles for the demo. When a city is selected, tutors teaching online are shown too.')}</p></div>`;
routes.profs.after = () => {
  const draw = () => { const l = filtered(); $('#count').textContent = l.length + ' ' + (l.length > 1 ? x('répétiteurs', 'tutors') : x('répétiteur', 'tutor')); $('#list').innerHTML = l.length ? l.map(tcard).join('') : `<div class="empty" style="grid-column:1/-1">${x('Aucun prof ne correspond encore. Essayez « En ligne » ou une ville voisine.', 'No tutor matches yet. Try "Online" or a nearby city.')}</div>`; };
  $('#flt').addEventListener('change', e => { filt[e.target.dataset.k] = e.target.value; draw(); });
  $('#f-clear').addEventListener('click', () => { Object.keys(filt).forEach(k => filt[k] = ''); render(); });
  draw();
};

/* ---------- fiche d'un prof + réservation ---------- */
const FORMULAS = t => [
  { k: 'essai', h: 1, l: x('Cours d\'essai (1 h)', 'Trial lesson (1 h)'), d: x('Pas satisfait ? Remboursé.', 'Not happy? Refunded.'), p: t.price },
  { k: 'heure', h: 2, l: x('À l\'heure', 'By the hour'), d: x('Choisissez le nombre d\'heures', 'Choose the number of hours'), p: t.price * 2, var: true },
  { k: 'pack', h: 8, l: x('Pack du mois (8 h)', 'Monthly pack (8 h)'), d: `−${Math.round((C.packDiscount ?? .1) * 100)} % · ${x('2 cours par semaine', '2 lessons a week')}`, p: t.price * 8 * (1 - (C.packDiscount ?? .1)) },
  ...(t.modes.includes('groupe') ? [{ k: 'groupe', h: 2, l: x('Petit groupe (2 h)', 'Small group (2 h)'), d: `−${Math.round((C.groupDiscount ?? .4) * 100)} % ${x('par élève, 2 à 4 élèves', 'per student, 2 to 4 students')}`, p: t.price * 2 * (1 - (C.groupDiscount ?? .4)) }] : [])
];
routes.prof = id => {
  const t = T(id);
  if (!t) return `<div class="wrap band"><p>${x('Profil introuvable.', 'Profile not found.')}</p><a href="#profs">${x('Retour', 'Back')}</a></div>`;
  const { n, r } = tutorRating(t);
  const revs = db.bookings.filter(b => b.tutor === t.id && b.review);
  const fs = FORMULAS(t);
  return `<div class="wrap band"><div class="crumbs"><a href="#profs">← ${x('Tous les profs', 'All tutors')}</a></div><div class="prof"><div>
    <div class="thead" style="margin-bottom:14px">${pic(t.name, 'lg')}<div><h1 style="margin:0">${esc(t.name)}</h1><div class="tloc" style="font-size:16px">${esc(t.city)} · ${esc(t.area || '')} · <span class="star">${n ? `★ ${r.toFixed(1)}` : ''}</span> <span class="note">${n ? `(${n} ${x('avis', 'reviews')})` : x('Nouveau', 'New')}</span></div></div></div>
    <div class="badges" style="margin-bottom:16px"><span class="bd v">✓ ${x('Identité vérifiée', 'ID verified')}</span><span class="bd v">✓ ${x('Diplôme vérifié', 'Diploma verified')}</span>${t.solidarity ? `<span class="bd s">${x('Donne des cours solidaires', 'Gives solidarity lessons')}</span>` : ''}</div>
    <p style="font-size:18px">${esc(tr(t.bio))}</p>
    <dl class="kv"><dt>${x('Matières', 'Subjects')}</dt><dd>${t.subjects.map(SUBJ).map(esc).join(', ')}</dd>
      <dt>${x('Niveaux', 'Levels')}</dt><dd>${t.levels.map(LVL).map(esc).join(' · ')}</dd>
      <dt>${x('Examens', 'Exams')}</dt><dd>${(t.exams || []).map(e => `<a href="#exam-${e}">${esc(tr(EX(e)?.name))}</a>`).join(', ') || '—'}</dd>
      <dt>${x('Cours', 'Lessons')}</dt><dd>${t.modes.map(MODE).map(esc).join(' · ')}</dd>
      <dt>${x('Langue', 'Language')}</dt><dd>${t.sys === 'both' ? x('Français et anglais', 'French and English') : t.sys === 'en' ? x('Anglais', 'English') : x('Français', 'French')}</dd>
      <dt>${x('Diplôme', 'Diploma')}</dt><dd>${esc(tr(t.diploma))}</dd>
      <dt>${x('Expérience', 'Experience')}</dt><dd>${esc(t.years)} ${x('ans', 'years')}</dd>
      <dt>${x('Disponible', 'Available')}</dt><dd>${esc(tr(t.avail))}</dd></dl>
    <h2>${x('Avis des familles', 'Family reviews')}</h2>
    ${revs.length ? revs.map(b => `<div class="review"><span class="star">${'★'.repeat(b.review.stars)}</span> <b>${esc(b.famName || db.users.find(u => u.id === b.fam)?.name || '')}</b><p style="margin:4px 0 0">${esc(b.review.text)}</p></div>`).join('') : ''}
    <p class="note">${n ? x(`Note moyenne calculée sur ${n} avis, dont des avis d'exemple pour la démonstration.`, `Average from ${n} reviews, including sample reviews for the demo.`) : x('Pas encore d\'avis.', 'No reviews yet.')}</p>
  </div>
  <aside class="side"><form id="bk"><h2 style="font-size:22px">${x('Réserver', 'Book')} · <span class="price">${fcfa(t.price)}<small>/h</small></span></h2>
    <div class="opts" role="radiogroup">${fs.map((f, i) => `<label class="opt"><input type="radio" name="bk-f" value="${f.k}"${i === 0 ? ' checked' : ''}><div style="flex:1"><div style="display:flex;justify-content:space-between;gap:8px"><span style="font-size:15px;color:var(--ink);font-weight:800">${f.l}</span><b>${fcfa(f.p)}</b></div><span>${f.d}</span></div></label>`).join('')}</div>
    <div id="bk-hw" hidden style="margin-bottom:10px"><label for="bk-h">${x('Nombre d\'heures', 'Number of hours')}</label><select id="bk-h">${[1, 2, 3, 4, 6, 10].map(h => opt(h, h + ' h', 2)).join('')}</select></div>
    <div class="form" style="gap:10px">
      <div><label for="bk-m">${x('Où', 'Where')}</label><select id="bk-m">${t.modes.filter(m => m !== 'groupe').map(m => opt(m, MODE(m), '')).join('')}</select></div>
      <div><label for="bk-s">${x('Matière', 'Subject')}</label><select id="bk-s">${t.subjects.map(s => opt(s, SUBJ(s), '')).join('')}</select></div>
      <div><label for="bk-d">${x('1er cours le', 'First lesson on')}</label><input id="bk-d" type="date" required min="${addDays(1)}" value="${addDays(2)}"></div>
      <div><label for="bk-t">${x('Heure', 'Time')}</label><input id="bk-t" type="time" required value="16:00"></div>
      <div class="full"><label for="bk-st">${x('Élève et classe', 'Student and class')}</label><input id="bk-st" required placeholder="${x('ex. Junior, 3e', 'e.g. Junior, Form 4')}" value="${esc(me?.child || '')}"></div>
      <div class="full"><label for="bk-msg">${x('Message au prof (facultatif)', 'Message to the tutor (optional)')}</label><textarea id="bk-msg" style="min-height:70px" placeholder="${x('Difficultés, objectifs, quartier…', 'Difficulties, goals, area…')}"></textarea></div>
      ${payFields('bk', me?.phone || '')}
    </div>
    <div class="total"><span>Total</span><span id="bk-tot"></span></div>
    <button class="btn" style="width:100%" type="submit">${me ? x('Payer et envoyer la demande', 'Pay and send request') : x('Se connecter pour réserver', 'Log in to book')}</button>
    <p class="note" style="margin:10px 0 0">${x('Si le prof refuse, vous êtes remboursé. Il est payé seulement quand vous confirmez que le cours a eu lieu.', 'If the tutor declines, you are refunded. They are paid only when you confirm the lesson happened.')}</p>
  </form></aside></div></div>`;
};
routes.prof.after = id => {
  const t = T(id); if (!t) return;
  const f = $('#bk'), fs = FORMULAS(t);
  const calc = () => {
    const k = f.querySelector('[name=bk-f]:checked').value, fo = fs.find(z => z.k === k);
    $('#bk-hw').hidden = !fo.var;
    const hours = fo.var ? +$('#bk-h').value : fo.h;
    const amount = fo.var ? t.price * hours : fo.p;
    $('#bk-tot').textContent = fcfa(amount);
    return { k, hours, amount };
  };
  f.addEventListener('change', calc); calc();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!me) { store.set('after', location.hash); location.hash = 'connexion'; return; }
    if (me.role !== 'famille') { toast(x('Connectez-vous avec un compte élève ou parent pour réserver.', 'Log in with a student or parent account to book.')); return; }
    const { k, hours, amount } = calc();
    const op = f.querySelector('[name=bk-op]:checked').value, tel = $('#bk-tel').value.trim();
    await payFlow(amount, op, tel, `${tr(t.name)} · ${SUBJ($('#bk-s').value)}`);
    const b = { id: uid('b'), ref: 'KE-' + (1000 + Math.floor(Math.random() * 9000)), fam: me.id, tutor: t.id, student: $('#bk-st').value.trim(), subject: $('#bk-s').value, formula: k, hours, mode: k === 'groupe' ? 'groupe' : $('#bk-m').value, date: $('#bk-d').value, time: $('#bk-t').value, amount, op, msg: $('#bk-msg').value.trim(), status: 'demande', created: addDays(0) };
    db.bookings.unshift(b); save();
    $('#dlgb').insertAdjacentHTML('beforeend', `<p style="margin-top:10px">${x('Demande', 'Request')} <b>${esc(b.ref)}</b> ${x('envoyée. Suivez-la dans', 'sent. Follow it in')} <a href="#compte" data-close>${x('Mon espace', 'My space')}</a>.</p>`);
  });
};

/* ---------- examens ---------- */
routes.examens = () => {
  const sys = store.get('sys', '');
  const list = D.exams.filter(e => !sys || e.sys === sys || e.sys === 'both');
  return `<div class="wrap band"><h1>${x('Préparer son examen', 'Prepare for your exam')}</h1>
  <p class="narrow">${x('Choisis ton examen : compte à rebours, conseils, quiz d\'entraînement, planning de révision et répétiteurs spécialisés.', 'Pick your exam: countdown, tips, practice quiz, revision plan and specialised tutors.')}</p>
  <div class="segs" role="group" aria-label="${x('Système', 'System')}">${[['', x('Tous', 'All')], ['fr', x('Francophone', 'Francophone')], ['en', x('Anglophone', 'Anglophone')]].map(([v, l]) => `<button type="button" class="chip l" data-sys="${v}" aria-pressed="${sys === v}">${l}</button>`).join('')}</div>
  <div class="exams">${list.map(e => { const d = daysTo(e.date); return `<a class="ecard" href="#exam-${e.id}" style="--c:${e.color}"><h3 style="margin:0">${esc(tr(e.name))}</h3><span class="note">${esc(tr(e.who))}</span><span class="d">${d > 0 ? `<span data-count="${d}">${d}</span>` : '—'} <small>${x('jours', 'days')}</small></span><span class="note">${x('vers le', 'around')} ${esc(fmtDate(e.date))}</span></a>`; }).join('')}</div>
  <p class="note" style="margin-top:16px">${x('Dates estimées d\'après le calendrier officiel 2026 (Bac fin mai, BEPC et GCE début juin, Probatoire mi-juin). Les dates 2027 seront mises à jour dès la publication des communiqués officiels.', 'Dates estimated from the official 2026 calendar (Bac late May, BEPC and GCE early June, Probatoire mid-June). 2027 dates will be updated when official notices are published.')}</p>
  <div class="two" style="margin-top:28px"><div class="cta"><div><h2>${x('Mon planning de révision', 'My revision plan')}</h2><p>${x('En 1 minute, un emploi du temps semaine par semaine jusqu\'au jour J.', 'In 1 minute, a week-by-week timetable until exam day.')}</p></div><a class="btn green" href="#planning">${x('Créer', 'Build')}</a></div>
  <div class="cta green"><div><h2>${x('Méthodes', 'Study guides')}</h2><p>${x('Réviser malgré les délestages, gérer le stress, éviter les fausses épreuves…', 'Revising despite power cuts, handling stress, avoiding fake papers…')}</p></div><a class="btn" style="background:#fff;color:#14532d" href="#methodes">${x('Lire', 'Read')}</a></div></div></div>`;
};
routes.examens.after = () => document.querySelectorAll('[data-sys]').forEach(b => b.addEventListener('click', () => { store.set('sys', b.dataset.sys); render(); }));

routes.exam = id => {
  const e = EX(id); if (!e) return routes.examens();
  const d = daysTo(e.date), best = (db.scores[me?.id || 'anon'] || {})[id];
  const tips = tr(D.examTips[id]) || [];
  const pros = tutors().filter(t => (t.exams || []).includes(id)).slice(0, 3);
  return `<div class="wrap band"><div class="crumbs"><a href="#examens">← ${x('Tous les examens', 'All exams')}</a></div>
  <div class="ehead" style="--c:${e.color}"><div><h1>${esc(tr(e.name))}</h1><p>${esc(tr(e.who))}</p></div><div class="cd"><b${d > 0 ? ` data-count="${d}"` : ''}>${d > 0 ? d : '—'}</b>${x('jours restants', 'days left')}<br><small>${x('vers le', 'around')} ${esc(fmtDate(e.date))}</small></div></div>
  <div class="two"><div>
    <h2>${x('Nos conseils', 'Our tips')}</h2><ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <h2 style="margin-top:24px">${x('Matières principales', 'Main subjects')}</h2>
    <div class="chips">${e.subjects.map(s => `<button type="button" class="chip l" data-sub="${s}">${esc(SUBJ(s))}</button>`).join('')}</div>
    <p class="note">${x('Touchez une matière pour trouver un prof qui prépare cet examen.', 'Tap a subject to find a tutor for this exam.')}</p>
  </div><div class="rows">
    <div class="box"><h3>${ic('brain')} ${x('Quiz d\'entraînement', 'Practice quiz')}</h3><p>${(D.quizzes[id] || []).length} ${x('questions corrigées et expliquées.', 'questions with explanations.')} ${best != null ? `<b>${x('Ton meilleur score', 'Your best score')} : ${best} %</b>` : ''}</p><a class="btn" href="#quiz-${id}">${x('Commencer', 'Start')}</a></div>
    <div class="box"><h3>${ic('cal')} ${x('Planning de révision', 'Revision plan')}</h3><p>${x('Réparti selon tes matières faibles, jusqu\'au jour J.', 'Weighted by your weak subjects, until exam day.')}</p><a class="btn ghost" href="#planning" data-plan="${id}">${x('Créer mon planning', 'Build my plan')}</a></div>
    <div class="box"><h3>${ic('people')} ${x('Répétiteurs pour cet examen', 'Tutors for this exam')}</h3>${pros.map(t => `<p style="margin:6px 0"><a href="#prof-${t.id}"><b>${esc(t.name)}</b></a> · ${esc(t.city)} · ${fcfa(t.price)}/h</p>`).join('') || `<p>${x('Bientôt.', 'Coming soon.')}</p>`}<button class="btn ghost sm" type="button" id="ex-all">${x('Voir tous', 'See all')}</button></div>
  </div></div>
  <h2 style="margin-top:32px">${x('À lire avant l\'examen', 'Read before the exam')}</h2><div class="guides">${D.guides.filter(g => ['planning', 'sujets', 'jourj', id === 'concours' ? 'orientation' : 'fuites'].includes(g.id)).map(gcard).join('')}</div></div>`;
};
routes.exam.after = id => {
  document.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => { Object.keys(filt).forEach(k => filt[k] = ''); Object.assign(filt, { subject: b.dataset.sub, exam: id }); location.hash = 'profs'; }));
  $('#ex-all')?.addEventListener('click', () => { Object.keys(filt).forEach(k => filt[k] = ''); filt.exam = id; location.hash = 'profs'; });
  document.querySelector('[data-plan]')?.addEventListener('click', () => store.set('planExam', id));
};

/* ---------- quiz ---------- */
let qz = null;
routes.quiz = id => {
  const e = EX(id), qs = D.quizzes[id];
  if (!e || !qs) return routes.examens();
  if (!qz || qz.id !== id) qz = { id, i: 0, good: 0, answered: null };
  const pct = Math.round(qz.good / qs.length * 100);
  if (qz.i >= qs.length) {
    const key = me?.id || 'anon'; db.scores[key] = db.scores[key] || {};
    if ((db.scores[key][id] ?? -1) < pct) { db.scores[key][id] = pct; save(); }
    return `<div class="wrap band quiz"><div class="crumbs"><a href="#exam-${id}">← ${esc(tr(e.name))}</a></div><h1>${x('Résultat', 'Result')}</h1><div class="score" data-count="${pct}" data-suf=" %">${pct} %</div>
      <p style="font-size:18px">${qz.good} / ${qs.length} ${x('bonnes réponses.', 'correct answers.')} ${pct >= 80 ? x('Excellent, continue comme ça !', 'Excellent, keep it up!') : pct >= 50 ? x('Bien. Revois les explications des questions ratées.', 'Good. Review the explanations of the questions you missed.') : x('Pas grave : c\'est en se trompant qu\'on apprend. Un répétiteur peut t\'aider sur les points difficiles.', 'No problem: mistakes are how we learn. A tutor can help with the hard parts.')}</p>
      <div class="btns"><button class="btn" type="button" id="qz-again">${x('Recommencer', 'Try again')}</button><a class="btn ghost" href="#exam-${id}">${x('Retour à l\'examen', 'Back to exam')}</a><button class="btn ghost" type="button" id="qz-pro">${x('Trouver un prof', 'Find a tutor')}</button></div>
      <p class="note" style="margin-top:16px">${x('Questions originales Kambuyam, du niveau de l\'examen. Elles ne remplacent pas les anciens sujets officiels.', 'Original Kambuyam questions at exam level. They do not replace official past papers.')}</p></div>`;
  }
  const q = qs[qz.i];
  return `<div class="wrap band quiz"><div class="crumbs"><a href="#exam-${id}">← ${esc(tr(e.name))}</a></div>
    <div class="qbar"><i style="width:${qz.i / qs.length * 100}%"></i></div>
    <p class="note">${x('Question', 'Question')} ${qz.i + 1} / ${qs.length} · ${esc(SUBJ(q.s))}</p>
    <h2>${esc(tr(q.q))}</h2>
    <div class="qopts">${q.o.map((o, i) => `<button type="button" class="qopt${qz.answered != null ? (i === q.a ? ' good' : i === qz.answered ? ' bad' : '') : ''}" data-a="${i}"${qz.answered != null ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${qz.answered != null ? `<div class="expl"><b class="${qz.answered === q.a ? 'ok' : 'err'}">${qz.answered === q.a ? x('Bonne réponse !', 'Correct!') : x('Pas tout à fait.', 'Not quite.')}</b> ${esc(tr(q.e))}</div><button class="btn" type="button" id="qz-next">${qz.i + 1 < qs.length ? x('Question suivante', 'Next question') : x('Voir mon score', 'See my score')}</button>` : ''}</div>`;
};
routes.quiz.after = id => {
  document.querySelectorAll('.qopt:not(:disabled)').forEach(b => b.addEventListener('click', () => { const a = +b.dataset.a; qz.answered = a; if (a === D.quizzes[id][qz.i].a) qz.good++; render(); $('#qz-next')?.focus(); }));
  $('#qz-next')?.addEventListener('click', () => { qz.i++; qz.answered = null; render(); });
  $('#qz-again')?.addEventListener('click', () => { qz = null; render(); });
  $('#qz-pro')?.addEventListener('click', () => { Object.keys(filt).forEach(k => filt[k] = ''); filt.exam = id; location.hash = 'profs'; });
};

/* ---------- planning de révision ---------- */
const DAYS = () => L === 'en' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const SUBCOL = ['#1d9fb2', '#24b562', '#e0503a', '#7b61c9', '#f2a33a', '#13707d', '#c2410c', '#9a7a00'];
function buildPlan(p) {
  const e = EX(p.exam), days = Math.max(1, Math.ceil((new Date(p.date + 'T07:30:00') - today()) / 864e5));
  const weeks = Math.max(1, Math.ceil(days / 7));
  const w = { faible: 3, moyen: 2, bon: 1 };
  const subs = e.subjects.map((s, i) => ({ s, w: w[p.lv[s] || 'moyen'], c: SUBCOL[i % SUBCOL.length], n: 0 }));
  const phase = days > 60 ? 1 : days > 14 ? 2 : 3;
  const act = { 1: x('Comprendre le cours', 'Understand the lesson'), 2: x('Ancien sujet', 'Past paper'), 3: x('Fiches et récitation', 'Notes and recall') };
  const slotsWk = p.day ? ['15:30', '16:30', '17:30', '05:30'] : ['16:30', '17:30', '19:30', '20:30'];
  const slotsWe = p.day ? ['08:00', '10:00', '14:00', '16:00', '17:00', '09:00'] : ['09:00', '11:00', '15:00', '17:00', '19:30', '20:30'];
  const week = DAYS().map((dn, di) => {
    const we = di >= 5, n = di === 6 ? Math.max(1, Math.ceil(p.we / 2)) : we ? p.we : p.wk;
    const times = (we ? slotsWe : slotsWk).slice(0, n).sort();
    let last = null;
    const sl = times.map((tm, k) => {
      subs.sort((a, b) => (a.n / a.w) - (b.n / b.w));
      let pick = subs.find(s => s.s !== last) || subs[0];
      pick.n++; last = pick.s;
      const kind = di === 6 && k === times.length - 1 ? x('Rattrapage', 'Catch-up') : (di === 5 && k === 0 && phase > 1) ? x('Sujet complet chronométré', 'Full timed paper') : act[phase];
      return { tm, s: pick.s, c: pick.c, kind };
    });
    return { dn, sl };
  });
  const hours = week.reduce((a, d) => a + d.sl.length, 0);
  return { e, days, weeks, phase, week, hours, total: hours * weeks, subs: subs.slice().sort((a, b) => b.n - a.n) };
}
routes.planning = () => {
  const saved = (me && db.plans[me.id]) || store.get('plan', null);
  const ex = store.get('planExam', null) || saved?.exam || 'bepc';
  const p = saved && saved.exam === ex ? saved : { exam: ex, date: EX(ex).date, wk: 2, we: 4, day: true, lv: {} };
  return `<div class="wrap band"><div class="crumbs"><a href="#examens">← ${x('Prépa examens', 'Exam prep')}</a></div><h1>${x('Mon planning de révision', 'My revision plan')}</h1>
  <form class="form box" id="pl" style="margin-bottom:24px">
    <div><label for="pl-e">${x('Examen', 'Exam')}</label><select id="pl-e">${D.exams.map(e => opt(e.id, tr(e.name), p.exam)).join('')}</select></div>
    <div><label for="pl-d">${x('Date de l\'examen', 'Exam date')}</label><input id="pl-d" type="date" value="${esc(p.date)}" min="${addDays(1)}" required></div>
    <div><label for="pl-wk">${x('Séances par jour d\'école', 'Sessions per school day')}</label><select id="pl-wk">${[1, 2, 3, 4].map(n => opt(n, n + ' × 1 h', p.wk)).join('')}</select></div>
    <div><label for="pl-we">${x('Séances le samedi', 'Sessions on Saturday')}</label><select id="pl-we">${[2, 3, 4, 5, 6].map(n => opt(n, n + ' × 1 h', p.we)).join('')}</select></div>
    <div class="full checks"><label><input type="checkbox" id="pl-day"${p.day ? ' checked' : ''}>${x('Je révise surtout de jour (délestages, pas de bonne lumière le soir)', 'I mostly study in daylight (power cuts, poor light at night)')}</label></div>
    <fieldset class="full"><legend>${x('Ton niveau par matière', 'Your level per subject')}</legend><div id="pl-lv"></div></fieldset>
  </form>
  <div id="pl-out"></div></div>`;
};
routes.planning.after = () => {
  const f = $('#pl');
  const drawLv = () => { const e = EX($('#pl-e').value), cur = (me && db.plans[me.id]) || store.get('plan', null) || { lv: {} };
    $('#pl-lv').innerHTML = e.subjects.map(s => `<div class="lvl"><label for="lv-${s}" style="margin:0">${esc(SUBJ(s))}</label><select id="lv-${s}" data-s="${s}">${[['faible', x('Faible', 'Weak')], ['moyen', x('Moyen', 'Average')], ['bon', x('Bon', 'Good')]].map(([v, l]) => opt(v, l, cur.lv?.[s] || 'moyen')).join('')}</select></div>`).join(''); };
  const read = () => ({ exam: $('#pl-e').value, date: $('#pl-d').value, wk: +$('#pl-wk').value, we: +$('#pl-we').value, day: $('#pl-day').checked, lv: Object.fromEntries([...document.querySelectorAll('#pl-lv select')].map(s => [s.dataset.s, s.value])) });
  const draw = () => {
    const p = read(); if (!p.date) return;
    const r = buildPlan(p);
    const total = r.days, p1 = Math.max(0, total - 60), p2 = Math.min(total, 60) - Math.min(total, 14), p3 = Math.min(total, 14);
    const pc = v => (v / total * 100).toFixed(1) + '%';
    const txt = `${x('Mon planning', 'My plan')} ${tr(r.e.name)} (${r.days} ${x('jours', 'days')})\n` + r.week.map(d => `${d.dn}: ` + d.sl.map(s => `${s.tm} ${SUBJ(s.s)}`).join(', ')).join('\n') + `\n— Kambuyam ${x('Éducation', 'Education')}`;
    $('#pl-out').innerHTML = `<h2>${r.days} ${x('jours avant', 'days before')} ${esc(tr(r.e.name))}</h2>
      <p>${x('Environ', 'About')} <b>${r.hours} ${x('heures par semaine', 'hours a week')}</b>, ${x('soit', 'that is')} <b>${r.total} ${x('heures', 'hours')}</b> ${x('d\'ici l\'examen. Les matières faibles reviennent plus souvent.', 'until the exam. Weak subjects come back more often.')}</p>
      <div class="tl">${p1 ? `<div class="p1" style="width:${pc(p1)}">${x('Comprendre', 'Understand')}</div>` : ''}${p2 ? `<div class="p2" style="width:${pc(p2)}">${x('Sujets', 'Papers')}</div>` : ''}<div class="p3" style="width:${pc(p3)}">${x('Fiches', 'Notes')}</div></div>
      <p class="note">${r.phase === 1 ? x('Tu es en phase 1 : comprendre et faire des fiches. À J−60, passe aux anciens sujets.', 'You are in phase 1: understand and make notes. At D−60, switch to past papers.') : r.phase === 2 ? x('Tu es en phase 2 : un ancien sujet chronométré chaque samedi, corrections le reste de la semaine.', 'You are in phase 2: one timed past paper every Saturday, corrections the rest of the week.') : x('Dernière ligne droite : plus de nouveau cours, fiches, récitation et sommeil.', 'Final stretch: no new lessons, just notes, recall and sleep.')}</p>
      <h3 style="margin-top:18px">${x('Ta semaine type', 'Your typical week')}</h3>
      <div class="week">${r.week.map(d => `<div class="day"><h3>${d.dn}</h3>${d.sl.map(s => `<div class="slot" style="--c:${s.c}">${esc(s.tm)} · ${esc(SUBJ(s.s))}<small>${esc(s.kind)}</small></div>`).join('')}</div>`).join('')}</div>
      <div class="btns" style="margin-top:18px"><button class="btn" type="button" id="pl-save">${x('Enregistrer', 'Save')}</button><a class="btn ghost" id="pl-wa" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${x('Envoyer sur WhatsApp', 'Send on WhatsApp')}</a><button class="btn ghost" type="button" id="pl-copy">${x('Copier', 'Copy')}</button></div>`;
    motion($('#pl-out'));
    $('#pl-save').onclick = () => { store.set('plan', p); if (me) { db.plans[me.id] = p; save(); } toast(x('Planning enregistré.', 'Plan saved.')); };
    $('#pl-copy').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast(x('Copié.', 'Copied.')); } catch { toast(x('Copie impossible ici.', 'Copy not available here.')); } };
  };
  f.addEventListener('change', e => { if (e.target.id === 'pl-e') { $('#pl-d').value = EX(e.target.value).date; drawLv(); } draw(); });
  f.addEventListener('submit', e => e.preventDefault());
  drawLv(); draw(); store.set('planExam', null);
};

/* ---------- méthodes ---------- */
const gcard = g => `<a class="gcard" href="#guide-${g.id}">${ic(g.icon)}<h3 style="margin:0">${esc(tr(g.t))}</h3><p>${esc(tr(g.sum))}</p></a>`;
routes.methodes = () => `<div class="wrap band"><h1>${x('Méthodes pour réussir', 'How to succeed')}</h1><p class="narrow">${x('Des conseils concrets, pensés pour la vie des élèves camerounais : classes chargées, délestages, peu de données mobiles.', 'Practical advice for Cameroonian students: crowded classes, power cuts, little mobile data.')}</p><div class="guides">${D.guides.map(gcard).join('')}</div></div>`;
routes.guide = id => {
  const g = D.guides.find(z => z.id === id); if (!g) return routes.methodes();
  return `<div class="wrap band article"><div class="crumbs"><a href="#methodes">← ${x('Méthodes', 'Study guides')}</a></div><h1>${esc(tr(g.t))}</h1><p style="font-size:19px;color:var(--mute)">${esc(tr(g.sum))}</p>
    ${tr(g.body).map(([h, p]) => `<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join('')}
    <div class="btns" style="margin-top:28px"><a class="btn" href="#planning">${x('Créer mon planning', 'Build my plan')}</a><a class="btn ghost" href="#profs">${x('Trouver un répétiteur', 'Find a tutor')}</a></div></div>`;
};

/* ---------- cours solidaires ---------- */
routes.solidaire = () => {
  const hrs = db.sponsors.reduce((a, s) => a + s.hours, 0), price = C.solidarityHourPrice || 2500;
  const vol = tutors().filter(t => t.solidarity);
  return `<div class="wrap band"><h1>${x('Cours solidaires', 'Solidarity lessons')}</h1>
  <p class="narrow" style="font-size:18px">${x('Dans le Nord-Ouest, le Sud-Ouest et l\'Extrême-Nord, beaucoup d\'élèves ont perdu des années d\'école à cause de l\'insécurité. D\'autres familles ne peuvent tout simplement pas payer un répétiteur. Kambuyam réserve une partie de ses cours à ces élèves, gratuitement.', 'In the North-West, South-West and Far North, many students have lost years of school to insecurity. Other families simply cannot pay a tutor. Kambuyam keeps part of its lessons free for these students.')}</p>
  <div class="kpis"><div class="kpi"><b data-count="${hrs}">${hrs}</b><span>${x('heures offertes par des parrains', 'hours funded by sponsors')}</span></div><div class="kpi"><b>${fcfa(price)}</b><span>${x('pour offrir 1 heure', 'funds 1 hour')}</span></div><div class="kpi"><b>${vol.length}</b><span>${x('profs bénévoles', 'volunteer tutors')}</span></div><div class="kpi"><b>2 – 4</b><span>${x('élèves par groupe', 'students per group')}</span></div></div>
  <p class="note">${x('Chiffres de la démonstration.', 'Demo figures.')}</p>
  <div class="two"><form class="box form" id="sp"><h2 class="full">${x('Offrir des heures de cours', 'Fund lessons')}</h2>
      <div class="full"><label>${x('Nombre d\'heures', 'Number of hours')}</label><div class="checks">${[1, 5, 10, 40].map((h, i) => `<label><input type="radio" name="sp-h" value="${h}"${i === 1 ? ' checked' : ''}>${h} h · ${fcfa(h * price)}</label>`).join('')}</div></div>
      <div class="full"><label for="sp-n">${x('Votre nom (ou laissez vide pour rester anonyme)', 'Your name (leave empty to stay anonymous)')}</label><input id="sp-n" placeholder="${x('Anonyme', 'Anonymous')}"></div>
      ${payFields('sp', me?.phone || '')}
      <div class="full"><button class="btn green" type="submit">${x('Offrir', 'Give')}</button></div>
      <p class="note full">${x('Diaspora, entreprises, associations d\'anciens élèves : chaque heure est attribuée à un élève inscrit, et vous recevez un compte-rendu.', 'Diaspora, companies, alumni associations: each hour goes to an enrolled student and you receive a report.')}</p></form>
    <form class="box form" id="so"><h2 class="full">${x('Demander une place gratuite', 'Ask for a free place')}</h2>
      <div><label for="so-n">${x('Nom de l\'élève', 'Student name')}</label><input id="so-n" required></div>
      <div><label for="so-t">${x('Téléphone (parent ou élève)', 'Phone (parent or student)')}</label><input id="so-t" type="tel" inputmode="tel" required></div>
      <div><label for="so-r">${x('Région', 'Region')}</label><select id="so-r">${['Nord-Ouest', 'Sud-Ouest', 'Extrême-Nord', 'Est', 'Adamaoua', 'Nord', 'Centre', 'Littoral', 'Ouest', 'Sud'].map(r => opt(r, r, '')).join('')}</select></div>
      <div><label for="so-e">${x('Examen visé', 'Target exam')}</label><select id="so-e">${D.exams.map(e => opt(e.id, tr(e.name), '')).join('')}</select></div>
      <div class="full"><label for="so-s">${x('Situation (déplacé, école fermée, difficultés…)', 'Situation (displaced, school closed, hardship…)')}</label><textarea id="so-s"></textarea></div>
      <div class="full"><button class="btn" type="submit">${x('Envoyer la demande', 'Send request')}</button></div>
      <p class="note full">${x('Les cours ont lieu en petit groupe, au téléphone ou dans un lieu partenaire. Nous vous rappelons sous 7 jours.', 'Lessons take place in small groups, by phone or at a partner venue. We call you back within 7 days.')}</p></form></div>
  <h2 style="margin-top:32px">${x('Profs qui donnent des cours solidaires', 'Tutors giving solidarity lessons')}</h2><div class="grid">${vol.map(tcard).join('')}</div>
  <p style="margin-top:16px">${x('Vous êtes prof ? Donnez 1 heure par semaine et recevez le badge « Solidaire » sur votre profil.', 'Are you a tutor? Give 1 hour a week and get the "Solidarity" badge on your profile.')} <a href="#devenir-prof">${x('Devenir prof', 'Become a tutor')}</a></p></div>`;
};
routes.solidaire.after = () => {
  $('#sp').addEventListener('submit', async e => {
    e.preventDefault();
    const h = +document.querySelector('[name=sp-h]:checked').value, op = document.querySelector('[name=sp-op]:checked').value, price = C.solidarityHourPrice || 2500;
    await payFlow(h * price, op, $('#sp-tel').value, x(`${h} h de cours solidaires`, `${h} h of solidarity lessons`));
    db.sponsors.unshift({ id: uid('p'), name: $('#sp-n').value.trim() || x('Anonyme', 'Anonymous'), hours: h, amount: h * price, created: addDays(0) }); save();
    $('#dlgb').insertAdjacentHTML('beforeend', `<p style="margin-top:8px">${x('Merci ! Vous aidez un élève à préparer son examen.', 'Thank you! You are helping a student prepare for their exam.')}</p>`);
    dlg.addEventListener('close', () => render(), { once: true });
  });
  $('#so').addEventListener('submit', e => {
    e.preventDefault();
    db.solid.unshift({ id: uid('s'), name: $('#so-n').value.trim(), phone: $('#so-t').value.trim(), region: $('#so-r').value, exam: $('#so-e').value, note: $('#so-s').value.trim(), status: 'attente', created: addDays(0) }); save();
    e.target.innerHTML = `<h2 class="ok full">${x('Demande reçue', 'Request received')}</h2><p class="full">${x('Notre équipe vous rappelle sous 7 jours pour organiser les cours.', 'Our team will call you within 7 days to organise lessons.')}</p>`;
  });
};

/* ---------- devenir prof ---------- */
const checks = (name, obj, sel = []) => `<div class="checks">${Object.keys(obj).map(k => `<label><input type="checkbox" name="${name}" value="${k}"${sel.includes(k) ? ' checked' : ''}>${esc(tr(obj[k]))}</label>`).join('')}</div>`;
routes['devenir'] = () => routes['devenir-prof']();
routes['devenir-prof'] = () => `<div class="wrap band"><h1>${x('Devenez répétiteur sur Kambuyam', 'Become a tutor on Kambuyam')}</h1>
  <p class="narrow" style="font-size:18px">${x('Enseignants, étudiants, jeunes diplômés : trouvez des élèves près de chez vous ou au téléphone, fixez vos prix et soyez payé à coup sûr sur Orange Money ou MTN MoMo.', 'Teachers, students, graduates: find students near you or by phone, set your prices and get paid reliably on Orange Money or MTN MoMo.')}</p>
  <div class="feats" style="margin-bottom:28px">
    <div class="feat">${ic('wallet')}<h3>${x('Vous gardez', 'You keep')} ${Math.round((1 - COM) * 100)} %</h3><p>${x(`Kambuyam prend ${Math.round(COM * 100)} % seulement quand un cours est payé. Inscription gratuite.`, `Kambuyam takes ${Math.round(COM * 100)}% only when a lesson is paid. Free sign-up.`)}</p></div>
    <div class="feat">${ic('shield')}<h3>${x('Plus d\'impayés', 'No more unpaid lessons')}</h3><p>${x('La famille paie avant. L\'argent vous est versé dès qu\'elle confirme le cours, ou automatiquement après 48 h.', 'The family pays upfront. You are paid when they confirm, or automatically after 48 hours.')}</p></div>
    <div class="feat">${ic('note')}<h3>${x('Votre réputation', 'Your reputation')}</h3><p>${x('Avis vérifiés, badge « Vérifié », comptes-rendus : les bons profs sont mis en avant.', 'Verified reviews, "Verified" badge, lesson reports: good tutors rise to the top.')}</p></div></div>
  <div class="two"><form class="form box" id="ap"><h2 class="full">${x('Votre candidature', 'Your application')}</h2>
    <div><label for="ap-n">${x('Nom complet', 'Full name')}</label><input id="ap-n" required value="${esc(me?.role === 'famille' ? '' : me?.name || '')}"></div>
    <div><label for="ap-t">${x('Téléphone (Mobile Money)', 'Phone (Mobile Money)')}</label><input id="ap-t" type="tel" inputmode="tel" required></div>
    <div><label for="ap-c">${x('Ville', 'City')}</label><select id="ap-c">${D.cities.map(c => opt(c, c, '')).join('')}</select></div>
    <div><label for="ap-a">${x('Quartier', 'Area')}</label><input id="ap-a" required></div>
    <div class="full"><label>${x('Matières', 'Subjects')}</label>${checks('ap-s', D.subjects)}</div>
    <div class="full"><label>${x('Niveaux', 'Levels')}</label>${checks('ap-l', D.levels)}</div>
    <div class="full"><label>${x('Types de cours', 'Lesson types')}</label>${checks('ap-m', D.modes, ['dom'])}</div>
    <div><label for="ap-y">${x('Système', 'System')}</label><select id="ap-y">${opt('fr', x('Francophone', 'Francophone'), '')}${opt('en', x('Anglophone', 'Anglophone'), '')}${opt('both', x('Les deux', 'Both'), '')}</select></div>
    <div><label for="ap-p">${x('Prix par heure (FCFA)', 'Price per hour (FCFA)')}</label><input id="ap-p" type="number" min="1000" max="20000" step="500" value="3000" inputmode="numeric" required></div>
    <div><label for="ap-d">${x('Diplôme le plus élevé', 'Highest diploma')}</label><input id="ap-d" required></div>
    <div><label for="ap-x">${x('Années d\'expérience', 'Years of experience')}</label><input id="ap-x" type="number" min="0" max="50" value="1" inputmode="numeric"></div>
    <div class="full"><label for="ap-b">${x('Présentez-vous aux familles', 'Introduce yourself to families')}</label><textarea id="ap-b" required></textarea></div>
    <div><label for="ap-cni">${x('Photo de la CNI', 'ID card photo')}</label><input id="ap-cni" type="file" accept="image/*,.pdf"></div>
    <div><label for="ap-dip">${x('Photo du diplôme', 'Diploma photo')}</label><input id="ap-dip" type="file" accept="image/*,.pdf"></div>
    <div class="full checks"><label><input type="checkbox" id="ap-sol">${x('Je veux donner 1 heure solidaire par semaine', 'I want to give 1 solidarity hour a week')}</label></div>
    <div class="full"><button class="btn" type="submit">${x('Envoyer ma candidature', 'Send my application')}</button></div>
    <p class="note full">${x('Démonstration : les documents ne quittent pas votre téléphone.', 'Demo: documents do not leave your phone.')}</p></form>
  <div><div class="box calc"><h2>${x('Combien vous pouvez gagner', 'How much you can earn')}</h2>
    <label for="cl-h">${x('Heures de cours par semaine', 'Teaching hours per week')}</label><input id="cl-h" type="range" min="2" max="30" value="8">
    <label for="cl-p" style="margin-top:10px">${x('Prix par heure', 'Price per hour')}</label><select id="cl-p">${[2000, 2500, 3000, 3500, 4000, 5000].map(v => opt(v, fcfa(v), 3000)).join('')}</select>
    <p style="margin-top:14px">${x('Par mois, pour vous :', 'Per month, for you:')}</p><div class="out" id="cl-o"></div><p class="note" id="cl-d"></p></div>
    <div class="box" style="margin-top:16px"><h2>${x('Comment on vérifie', 'How we verify')}</h2><ol class="tips"><li>${x('Pièce d\'identité et diplôme contrôlés.', 'ID and diploma checked.')}</li><li>${x('Entretien par appel avec notre équipe, et petit test dans votre matière.', 'Phone interview with our team and a short test in your subject.')}</li><li>${x('Profil publié avec le badge « Vérifié ».', 'Profile published with the "Verified" badge.')}</li><li>${x('Suivi des avis : un prof signalé plusieurs fois est suspendu.', 'Reviews monitored: a tutor reported several times is suspended.')}</li></ol></div></div></div></div>`;
routes['devenir-prof'].after = () => {
  const calc = () => { const h = +$('#cl-h').value, p = +$('#cl-p').value, gross = h * p * 4.33; $('#cl-o').textContent = fcfa(gross * (1 - COM)); $('#cl-d').textContent = `${h} h × ${fcfa(p)} × 4,3 ${x('semaines', 'weeks')} − ${Math.round(COM * 100)} % Kambuyam`; };
  $('#cl-h').addEventListener('input', calc); $('#cl-p').addEventListener('change', calc); calc();
  $('#ap').addEventListener('submit', e => {
    e.preventDefault();
    const vals = n => [...document.querySelectorAll(`[name=${n}]:checked`)].map(i => i.value);
    const s = vals('ap-s'), l = vals('ap-l'), m = vals('ap-m');
    if (!s.length || !l.length || !m.length) { toast(x('Choisissez au moins une matière, un niveau et un type de cours.', 'Pick at least one subject, level and lesson type.')); return; }
    db.apps.unshift({ id: uid('a'), name: $('#ap-n').value.trim(), phone: $('#ap-t').value.trim(), city: $('#ap-c').value, area: $('#ap-a').value.trim(), sys: $('#ap-y').value, subjects: s, levels: l, modes: m, price: +$('#ap-p').value, diploma: $('#ap-d').value.trim(), years: +$('#ap-x').value, bio: $('#ap-b').value.trim(), avail: '', solidarity: $('#ap-sol').checked, status: 'attente', created: addDays(0), docs: { cni: !!$('#ap-cni').files.length, diplome: !!$('#ap-dip').files.length } });
    save();
    e.target.innerHTML = `<h2 class="ok full">${x('Candidature envoyée', 'Application sent')}</h2><p class="full">${x('Notre équipe vérifie vos documents et vous appelle pour un court entretien. Dans la démo, connectez-vous en Admin pour la valider.', 'Our team checks your documents and calls you for a short interview. In the demo, log in as Admin to approve it.')}</p><a class="btn full" href="#connexion">${x('Aller à la connexion', 'Go to login')}</a>`;
  });
};

/* ---------- connexion ---------- */
routes.connexion = () => `<div class="wrap band narrow"><h1>${x('Connexion', 'Log in')}</h1>
  <p>${x('Essayez la démo avec un compte prêt à l\'emploi :', 'Try the demo with a ready-made account:')}</p>
  <div class="demo-acc">
    <button type="button" data-u="u_fam"><b>${x('Parent / élève', 'Parent / student')}</b>Mme Edimo, ${x('maman de Junior (3e)', 'Junior\'s mum (Form 4)')}</button>
    <button type="button" data-u="u_prof"><b>${x('Répétiteur', 'Tutor')}</b>Hervé Tchinda, ${x('maths', 'maths')}</button>
    <button type="button" data-u="u_admin"><b>${x('Administrateur', 'Administrator')}</b>${x('Équipe Kambuyam', 'Kambuyam team')}</button></div>
  <form class="form box" id="su"><h2 class="full">${x('Ou créer un compte', 'Or create an account')}</h2>
    <div><label for="su-n">${x('Nom', 'Name')}</label><input id="su-n" required autocomplete="name"></div>
    <div><label for="su-t">${x('Téléphone', 'Phone')}</label><input id="su-t" type="tel" inputmode="tel" required autocomplete="tel"></div>
    <div class="full"><label for="su-c">${x('Élève (prénom et classe)', 'Student (first name and class)')}</label><input id="su-c" placeholder="${x('ex. Grâce, Tle D', 'e.g. Grace, Upper Sixth')}"></div>
    <div class="full"><button class="btn" type="submit">${x('Créer mon compte', 'Create my account')}</button> <span class="note">${x('Vous êtes prof ?', 'Are you a tutor?')} <a href="#devenir-prof">${x('Candidatez ici', 'Apply here')}</a></span></div>
    <p class="note full">${x('Démonstration : le compte reste sur cet appareil.', 'Demo: the account stays on this device.')}</p></form></div>`;
routes.connexion.after = () => {
  const go = () => { const a = store.get('after', null); store.set('after', null); location.hash = a || 'compte'; render(); };
  document.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => { setMe(db.users.find(u => u.id === b.dataset.u)); go(); }));
  $('#su').addEventListener('submit', e => { e.preventDefault(); const u = { id: uid('u'), role: 'famille', name: $('#su-n').value.trim(), phone: $('#su-t').value.trim(), child: $('#su-c').value.trim() }; db.users.push(u); save(); setMe(u); go(); });
};

/* ---------- espaces ---------- */
const STL = () => ({ demande: x('En attente du prof', 'Waiting for tutor'), confirme: x('Confirmé', 'Confirmed'), refuse: x('Refusé, remboursé', 'Declined, refunded'), fait: x('Cours fait, à confirmer', 'Done, to confirm'), valide: x('Terminé, prof payé', 'Completed, tutor paid'), litige: x('Problème signalé', 'Problem reported'), rembourse: x('Remboursé', 'Refunded') });
const FL = k => ({ essai: x('Essai', 'Trial'), heure: x('À l\'heure', 'Hourly'), pack: x('Pack mois', 'Monthly pack'), groupe: x('Groupe', 'Group') }[k] || k);
const bline = (b, who) => `<b>${esc(who)}</b> · ${esc(SUBJ(b.subject))} · ${esc(FL(b.formula))} ${b.hours} h<br><span class="note">${esc(b.ref)} · ${esc(fmtDate(b.date))} ${esc(b.time)} · ${esc(MODE(b.mode))} · ${fcfa(b.amount)}</span> <span class="st ${b.status}">${esc(STL()[b.status])}</span>`;
const reportHtml = r => r ? `<div class="report"><b>${x('Compte-rendu', 'Report')}</b> · ${r.present ? x('présent', 'present') : x('absent', 'absent')} · ${x('progrès', 'progress')} ${'●'.repeat(r.progress)}${'○'.repeat(5 - r.progress)}<br>${x('Vu', 'Covered')} : ${esc(r.topics)}<br>${x('Devoirs', 'Homework')} : ${esc(r.homework)}${r.comment ? `<br><i>${esc(r.comment)}</i>` : ''}</div>` : '';
let tab = {};
const tabs = (role, list) => { const cur = tab[role] || list[0][0]; return { cur, html: `<div class="tabs" role="tablist">${list.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === cur}">${l}</button>`).join('')}</div>` }; };

routes.compte = () => {
  if (!me) { store.set('after', 'compte'); return routes.connexion(); }
  const head = `<div class="resbar"><h1 style="margin:0">${x('Bonjour', 'Hello')} ${esc(me.name)}</h1><button class="btn ghost sm" type="button" id="logout">${x('Se déconnecter', 'Log out')}</button></div>`;
  if (me.role === 'famille') {
    const { cur, html } = tabs('famille', [['cours', x('Mes cours', 'My lessons')], ['suivi', x('Comptes-rendus', 'Reports')], ['revisions', x('Révisions', 'Revision')]]);
    const mine = db.bookings.filter(b => b.fam === me.id);
    let body = '';
    if (cur === 'cours') body = mine.length ? `<div class="rows">${mine.map(b => `<div class="row"><div>${bline(b, T(b.tutor)?.name || '')}${reportHtml(b.report)}${b.review ? `<div class="note">${x('Votre avis', 'Your review')} : ${'★'.repeat(b.review.stars)}</div>` : ''}</div><div class="btns">
        ${b.status === 'fait' || (b.status === 'confirme' && b.date <= addDays(0)) ? `<button class="btn sm" data-act="valider" data-id="${b.id}">${x('Confirmer le cours', 'Confirm lesson')}</button><button class="btn danger sm" data-act="litige" data-id="${b.id}">${x('Signaler un problème', 'Report a problem')}</button>` : ''}
        ${b.status === 'valide' && !b.review ? `<button class="btn ghost sm" data-act="avis" data-id="${b.id}">${x('Laisser un avis', 'Leave a review')}</button>` : ''}
        ${b.status === 'demande' ? `<button class="btn ghost sm" data-act="annuler" data-id="${b.id}">${x('Annuler et être remboursé', 'Cancel and get refunded')}</button>` : ''}
        <a class="btn ghost sm" href="#prof-${b.tutor}">${x('Voir le prof', 'See tutor')}</a></div></div>`).join('')}</div>` : `<div class="empty">${x('Aucun cours pour l\'instant.', 'No lessons yet.')} <a href="#profs">${x('Trouver un prof', 'Find a tutor')}</a></div>`;
    if (cur === 'suivi') { const rs = mine.filter(b => b.report); body = rs.length ? `<div class="rows">${rs.map(b => `<div class="box"><b>${esc(fmtDate(b.date))} · ${esc(SUBJ(b.subject))} · ${esc(T(b.tutor)?.name || '')}</b>${reportHtml(b.report)}</div>`).join('')}</div>` : `<div class="empty">${x('Les comptes-rendus des profs apparaîtront ici après chaque cours.', 'Tutor reports will appear here after each lesson.')}</div>`; }
    if (cur === 'revisions') { const p = db.plans[me.id], sc = db.scores[me.id] || {};
      body = `<div class="two"><div class="box"><h3>${x('Mon planning', 'My plan')}</h3>${p ? `<p>${esc(tr(EX(p.exam).name))} · ${daysTo(p.date)} ${x('jours restants', 'days left')}</p>` : `<p>${x('Pas encore de planning.', 'No plan yet.')}</p>`}<a class="btn sm" href="#planning">${p ? x('Ouvrir', 'Open') : x('Créer', 'Build')}</a></div>
        <div class="box"><h3>${x('Mes quiz', 'My quizzes')}</h3>${Object.keys(sc).length ? Object.entries(sc).map(([k, v]) => `<p style="margin:4px 0">${esc(tr(EX(k).name))} : <b>${v} %</b></p>`).join('') : `<p>${x('Aucun quiz fait.', 'No quiz yet.')}</p>`}<a class="btn ghost sm" href="#examens">${x('Faire un quiz', 'Take a quiz')}</a></div></div>`; }
    return `<div class="wrap band">${head}${html}${body}</div>`;
  }
  if (me.role === 'prof') {
    const t = T(me.tutorId), mine = db.bookings.filter(b => b.tutor === me.tutorId);
    const fam = b => b.famName || db.users.find(u => u.id === b.fam)?.name || '';
    const { cur, html } = tabs('prof', [['demandes', `${x('Demandes', 'Requests')} (${mine.filter(b => b.status === 'demande').length})`], ['cours', x('Mes cours', 'My lessons')], ['revenus', x('Revenus', 'Earnings')], ['profil', x('Mon profil', 'My profile')]]);
    let body = '';
    if (cur === 'demandes') { const l = mine.filter(b => b.status === 'demande'); body = l.length ? `<div class="rows">${l.map(b => `<div class="row"><div>${bline(b, fam(b) + ' · ' + b.student)}${b.msg ? `<div class="report">${esc(b.msg)}</div>` : ''}</div><div class="btns"><button class="btn sm" data-act="accepter" data-id="${b.id}">${x('Accepter', 'Accept')}</button><button class="btn danger sm" data-act="refuser" data-id="${b.id}">${x('Refuser', 'Decline')}</button></div></div>`).join('')}</div>` : `<div class="empty">${x('Aucune nouvelle demande.', 'No new requests.')}</div>`; }
    if (cur === 'cours') { const l = mine.filter(b => !['demande', 'refuse', 'rembourse'].includes(b.status)); body = `<div class="rows">${l.map(b => `<div class="row"><div>${bline(b, fam(b) + ' · ' + b.student)}${reportHtml(b.report)}</div><div class="btns">${b.status === 'confirme' ? `<button class="btn sm" data-act="rapport" data-id="${b.id}">${x('Cours fait : envoyer le compte-rendu', 'Lesson done: send report')}</button>` : ''}</div></div>`).join('') || `<div class="empty">${x('Aucun cours.', 'No lessons.')}</div>`}</div>`; }
    if (cur === 'revenus') { const paid = mine.filter(b => b.status === 'valide'), wait = mine.filter(b => ['confirme', 'fait'].includes(b.status));
      const sum = l => l.reduce((a, b) => a + b.amount, 0);
      body = `<div class="kpis"><div class="kpi"><b>${fcfa(sum(paid) * (1 - COM))}</b><span>${x('versé sur votre Mobile Money', 'paid to your Mobile Money')}</span></div><div class="kpi"><b>${fcfa(sum(wait) * (1 - COM))}</b><span>${x('en attente (cours à faire ou à confirmer)', 'pending (lessons to give or confirm)')}</span></div><div class="kpi"><b>${paid.length}</b><span>${x('cours payés', 'paid lessons')}</span></div><div class="kpi"><b>${Math.round(COM * 100)} %</b><span>${x('commission Kambuyam', 'Kambuyam fee')}</span></div></div>
        <p class="note">${x('Le paiement est versé dès que la famille confirme le cours, ou automatiquement 48 h après votre compte-rendu si elle ne signale rien.', 'Payment is released when the family confirms, or automatically 48 hours after your report if nothing is reported.')}</p>`; }
    if (cur === 'profil') body = `<form class="form box" id="pp"><div><label for="pp-p">${x('Prix par heure (FCFA)', 'Price per hour (FCFA)')}</label><input id="pp-p" type="number" min="1000" step="500" value="${t.price}" inputmode="numeric"></div>
      <div class="checks" style="align-self:end"><label><input type="checkbox" id="pp-v"${t.visible === false ? '' : ' checked'}>${x('Profil visible (je prends des élèves)', 'Profile visible (taking students)')}</label></div>
      <div class="full"><button class="btn" type="submit">${x('Enregistrer', 'Save')}</button> <a href="#prof-${t.id}">${x('Voir mon profil public', 'See my public profile')}</a></div></form>`;
    return `<div class="wrap band">${head}${html}${body}</div>`;
  }
  // admin
  const { cur, html } = tabs('admin', [['profs', `${x('Profs à vérifier', 'Tutors to verify')} (${db.apps.filter(a => a.status === 'attente').length})`], ['litiges', `${x('Problèmes', 'Disputes')} (${db.bookings.filter(b => b.status === 'litige').length})`], ['solidaire', x('Solidaire', 'Solidarity')], ['chiffres', x('Chiffres', 'Figures')]]);
  let body = '';
  if (cur === 'profs') { const l = db.apps.filter(a => a.status === 'attente'); body = l.length ? `<div class="rows">${l.map(a => `<div class="row"><div><b>${esc(a.name)}</b> · ${esc(a.city)}, ${esc(a.area)} · ${fcfa(a.price)}/h<br><span class="note">${a.subjects.map(SUBJ).map(esc).join(', ')} · ${a.levels.map(LVL).map(esc).join(', ')}</span><br><span class="note">${esc(a.diploma)} · ${esc(a.years)} ${x('ans', 'yrs')} · ${esc(a.phone)}</span><br><span class="bd ${a.docs?.cni ? 'v' : 'w'}">CNI ${a.docs?.cni ? '✓' : '✗'}</span> <span class="bd ${a.docs?.diplome ? 'v' : 'w'}">${x('Diplôme', 'Diploma')} ${a.docs?.diplome ? '✓' : '✗'}</span></div>
    <div class="btns"><button class="btn sm" data-act="approuver" data-id="${a.id}">${x('Valider et publier', 'Approve and publish')}</button><button class="btn danger sm" data-act="rejeter" data-id="${a.id}">${x('Refuser', 'Reject')}</button></div></div>`).join('')}</div>` : `<div class="empty">${x('Aucune candidature en attente.', 'No pending applications.')}</div>`; }
  if (cur === 'litiges') { const l = db.bookings.filter(b => b.status === 'litige'); body = l.length ? `<div class="rows">${l.map(b => `<div class="row"><div>${bline(b, (T(b.tutor)?.name || '') + ' ← ' + (db.users.find(u => u.id === b.fam)?.name || b.famName || ''))}<div class="report">${esc(b.dispute || '')}</div></div><div class="btns"><button class="btn sm" data-act="rembourser" data-id="${b.id}">${x('Rembourser la famille', 'Refund family')}</button><button class="btn ghost sm" data-act="payer" data-id="${b.id}">${x('Payer le prof', 'Pay tutor')}</button></div></div>`).join('')}</div>` : `<div class="empty">${x('Aucun problème signalé.', 'No disputes.')}</div>`; }
  if (cur === 'solidaire') body = `<h3>${x('Demandes de places', 'Place requests')}</h3><div class="rows">${db.solid.map(s => `<div class="row"><div><b>${esc(s.name)}</b> · ${esc(s.region)} · ${esc(tr(EX(s.exam)?.name))} · ${esc(s.phone)}<br><span class="note">${esc(s.note)}</span></div><div class="btns">${s.status === 'attente' ? `<button class="btn sm" data-act="placer" data-id="${s.id}">${x('Attribuer un groupe', 'Assign a group')}</button>` : `<span class="st valide">${x('Placé', 'Placed')}</span>`}</div></div>`).join('') || `<div class="empty">—</div>`}</div>
    <h3 style="margin-top:20px">${x('Parrainages', 'Sponsorships')}</h3><div class="rows">${db.sponsors.map(s => `<div class="row"><div><b>${esc(s.name)}</b> · ${s.hours} h · ${fcfa(s.amount)}</div><span class="note">${esc(fmtDate(s.created))}</span></div>`).join('')}</div>`;
  if (cur === 'chiffres') { const paid = db.bookings.filter(b => b.status === 'valide'), vol = db.bookings.filter(b => !['refuse', 'rembourse'].includes(b.status)).reduce((a, b) => a + b.amount, 0);
    body = `<div class="kpis"><div class="kpi"><b>${db.bookings.length}</b><span>${x('réservations', 'bookings')}</span></div><div class="kpi"><b>${fcfa(vol)}</b><span>${x('volume payé', 'payment volume')}</span></div><div class="kpi"><b>${fcfa(paid.reduce((a, b) => a + b.amount, 0) * COM)}</b><span>${x('commissions encaissées', 'fees earned')}</span></div><div class="kpi"><b>${tutors().length}</b><span>${x('profs en ligne', 'live tutors')}</span></div></div>
    <button class="btn ghost sm" type="button" data-act="reset">${x('Remettre la démo à zéro', 'Reset the demo')}</button>`; }
  return `<div class="wrap band">${head}${html}${body}</div>`;
};
routes.compte.after = () => {
  if (!me) return routes.connexion.after();
  $('#logout').addEventListener('click', () => { setMe(null); location.hash = 'accueil'; render(); });
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab[me.role] = b.dataset.tab; render(); }));
  $('#pp')?.addEventListener('submit', e => { e.preventDefault(); db.tutorEdits = db.tutorEdits || {}; db.tutorEdits[me.tutorId] = { price: Math.max(1000, +$('#pp-p').value || 0), visible: $('#pp-v').checked }; save(); toast(x('Profil mis à jour.', 'Profile updated.')); });
  document.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => act(btn.dataset.act, btn.dataset.id)));
};
function act(a, id) {
  const b = db.bookings.find(z => z.id === id);
  const done = msg => { save(); render(); if (msg) toast(msg); };
  if (a === 'accepter') { b.status = 'confirme'; return done(x('Cours confirmé. La famille est prévenue par SMS.', 'Lesson confirmed. The family is notified by SMS.')); }
  if (a === 'refuser') { b.status = 'refuse'; return done(x('Demande refusée, la famille est remboursée.', 'Request declined, the family is refunded.')); }
  if (a === 'annuler') { b.status = 'rembourse'; return done(x('Demande annulée, remboursement envoyé.', 'Request cancelled, refund sent.')); }
  if (a === 'valider') { b.status = 'valide'; return done(x('Merci ! Le prof est payé.', 'Thanks! The tutor is paid.')); }
  if (a === 'payer') { b.status = 'valide'; return done(x('Prof payé.', 'Tutor paid.')); }
  if (a === 'rembourser') { b.status = 'rembourse'; return done(x('Famille remboursée.', 'Family refunded.')); }
  if (a === 'reset') { db = seed(); save(); setMe(db.users.find(u => u.id === 'u_admin')); return done(x('Démo remise à zéro.', 'Demo reset.')); }
  if (a === 'placer') { db.solid.find(s => s.id === id).status = 'place'; return done(x('Élève placé dans un groupe solidaire.', 'Student placed in a solidarity group.')); }
  if (a === 'approuver' || a === 'rejeter') {
    const ap = db.apps.find(z => z.id === id); ap.status = a === 'approuver' ? 'ok' : 'non';
    if (a === 'approuver') db.tutors.push({ id: 'n' + ap.id, name: ap.name, city: ap.city, area: ap.area, sys: ap.sys, subjects: ap.subjects, levels: ap.levels, modes: ap.modes, price: ap.price, rating: 0, reviews: 0, years: ap.years, diploma: ap.diploma, bio: ap.bio, exams: [], avail: ap.avail || x('À convenir', 'To be agreed'), solidarity: ap.solidarity });
    return done(a === 'approuver' ? x('Prof validé et publié.', 'Tutor approved and published.') : x('Candidature refusée.', 'Application rejected.'));
  }
  if (a === 'litige') {
    const m = modal(`<h2>${x('Signaler un problème', 'Report a problem')}</h2><form id="lt"><label for="lt-r">${x('Que s\'est-il passé ?', 'What happened?')}</label><select id="lt-r"><option>${x('Le prof n\'est pas venu', 'The tutor did not come')}</option><option>${x('Cours trop court', 'Lesson too short')}</option><option>${x('Pas satisfait du 1er cours', 'Not happy with first lesson')}</option><option>${x('Comportement inapproprié', 'Inappropriate behaviour')}</option></select><label for="lt-t" style="margin-top:10px">${x('Détails', 'Details')}</label><textarea id="lt-t"></textarea><div class="btns" style="margin-top:12px"><button class="btn" type="submit">${x('Envoyer', 'Send')}</button><button class="btn ghost" type="button" data-close>${x('Annuler', 'Cancel')}</button></div><p class="note">${x('Le paiement est bloqué le temps que notre équipe vérifie. Réponse sous 48 h.', 'Payment is frozen while our team checks. Answer within 48 hours.')}</p></form>`);
    m.querySelector('#lt').addEventListener('submit', e => { e.preventDefault(); b.status = 'litige'; b.dispute = $('#lt-r').value + (($('#lt-t').value.trim()) ? ' : ' + $('#lt-t').value.trim() : ''); closeModal(); done(x('Signalement envoyé.', 'Report sent.')); });
    return;
  }
  if (a === 'avis') {
    const m = modal(`<h2>${x('Votre avis', 'Your review')}</h2><form id="av"><fieldset><legend>${x('Note', 'Rating')}</legend><div class="checks">${[5, 4, 3, 2, 1].map(n => `<label><input type="radio" name="av-s" value="${n}"${n === 5 ? ' checked' : ''}>${'★'.repeat(n)}</label>`).join('')}</div></fieldset><label for="av-t" style="margin-top:10px">${x('Commentaire', 'Comment')}</label><textarea id="av-t" required></textarea><div class="btns" style="margin-top:12px"><button class="btn" type="submit">${x('Publier', 'Publish')}</button><button class="btn ghost" type="button" data-close>${x('Annuler', 'Cancel')}</button></div></form>`);
    m.querySelector('#av').addEventListener('submit', e => { e.preventDefault(); b.review = { stars: +m.querySelector('[name=av-s]:checked').value, text: $('#av-t').value.trim() }; closeModal(); done(x('Merci pour votre avis.', 'Thanks for your review.')); });
    return;
  }
  if (a === 'rapport') {
    const m = modal(`<h2>${x('Compte-rendu du cours', 'Lesson report')}</h2><form id="rp" class="form" style="grid-template-columns:minmax(0,1fr)"><div class="checks"><label><input type="checkbox" id="rp-p" checked>${x('Élève présent', 'Student present')}</label></div>
      <div><label for="rp-t">${x('Notions vues', 'Topics covered')}</label><input id="rp-t" required></div><div><label for="rp-h">${x('Devoirs donnés', 'Homework given')}</label><input id="rp-h"></div>
      <div><label for="rp-g">${x('Progrès (1 à 5)', 'Progress (1 to 5)')}</label><select id="rp-g">${[1, 2, 3, 4, 5].map(n => opt(n, n, 3)).join('')}</select></div><div><label for="rp-c">${x('Mot pour les parents', 'Note for parents')}</label><textarea id="rp-c" style="min-height:70px"></textarea></div>
      <div class="btns"><button class="btn" type="submit">${x('Envoyer aux parents', 'Send to parents')}</button><button class="btn ghost" type="button" data-close>${x('Annuler', 'Cancel')}</button></div></form>`);
    m.querySelector('#rp').addEventListener('submit', e => { e.preventDefault(); b.report = { present: $('#rp-p').checked, topics: $('#rp-t').value.trim(), homework: $('#rp-h').value.trim() || '—', progress: +$('#rp-g').value, comment: $('#rp-c').value.trim() }; b.status = 'fait'; closeModal(); done(x('Compte-rendu envoyé. Paiement à la confirmation de la famille.', 'Report sent. Payment on family confirmation.')); });
  }
}

/* ---------- contact ---------- */
routes.contact = () => `<div class="wrap band narrow"><h1>${x('Nous contacter', 'Contact us')}</h1><p>${x('Une question, un partenariat avec une école ou une association ? Écrivez-nous.', 'A question, a partnership with a school or association? Write to us.')}</p>
  <form class="form box" id="ct"><div><label for="ct-n">${x('Nom', 'Name')}</label><input id="ct-n" required></div><div><label for="ct-t">${x('Téléphone ou e-mail', 'Phone or email')}</label><input id="ct-t" required></div><div class="full"><label for="ct-m">Message</label><textarea id="ct-m" required></textarea></div><div class="full"><button class="btn" type="submit">${x('Envoyer', 'Send')}</button></div></form>
  <p class="note" style="margin-top:12px">${esc(C.supportEmail || '')}</p></div>`;
routes.contact.after = () => $('#ct').addEventListener('submit', e => { e.preventDefault(); db.msgs.push({ n: $('#ct-n').value, t: $('#ct-t').value, m: $('#ct-m').value, d: addDays(0) }); save(); e.target.innerHTML = `<p class="ok full">${x('Message reçu, merci. Nous répondons sous 48 h.', 'Message received, thank you. We reply within 48 hours.')}</p>`; });

/* ---------- démarrage ---------- */
render();
// Hors connexion : met le site en cache quand c'est possible (pas dans les aperçus intégrés).
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}
