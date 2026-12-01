// Kambuyam Home : application du site (annonces, comptes, réservations, espaces propriétaire et admin).
// Sans configuration Supabase (config.js vide), le site tourne en mode démonstration avec des données d'exemple.
{
'use strict';
// Protection contre l'affichage du site officiel dans le cadre d'un autre site (« clickjacking »).
if (window.top !== window.self && /(^|\.)kambuyam\.com$/.test(location.hostname)) { document.body.innerHTML = '<p style="padding:24px">Ouvrez <a href="https://kambuyam.com" target="_top">kambuyam.com</a></p>'; throw new Error('framed'); }
const CFG = window.KH_CONFIG || {};
const REAL = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
let sb = null;   // client Supabase, ou base de démonstration locale (voir demo-backend.js)

// ---------- Petits outils ----------
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fcfa = n => Math.round(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' FCFA';
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fd = s => s ? new Date(s + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
const safeUrl = u => /^(https:\/\/[^\s"'<>]+|img\/[\w.-]+|data:image\/jpeg;base64,[A-Za-z0-9+\/=]+)$/.test(u || '') ? u : '';
const phoneOk = t => /^6\d{8}$/.test(t);
const fmtPhone = t => String(t || '').replace(/^(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
const cleanPhone = v => String(v || '').replace(/\D/g, '').replace(/^237/, '');
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
const CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Bamenda', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Ebolowa', 'Buea', 'Limbé', 'Kribi', 'Kumba', 'Édéa', 'Dschang', 'Nkongsamba', 'Foumban', 'Mbalmayo', 'Sangmélima', 'Bafang'];
const TYPES = ['Appartement meublé', 'Chambre / studio', 'Appartement', 'Maison', 'Terrain'];
const MODES = {nuit: 'Séjourner (à la nuit)', mois: 'Louer (au mois)', vente: 'Acheter'};
const UNIT = {nuit: '/ nuit', mois: '/ mois', vente: ''};
const ST = {pending: 'En attente de validation', published: 'Publiée', rejected: 'Refusée', archived: 'Retirée',
  requested: 'Demande envoyée', confirmed: 'Confirmée', declined: 'Refusée', cancelled: 'Annulée', completed: 'Terminée',
  open: 'Ouverte', in_progress: 'En cours de traitement', waiting_user: 'En attente de votre réponse', resolved: 'Résolue'};
const PST = {unpaid: 'Non payé', pending: 'Paiement en cours', paid: 'Payé', simulated: 'Payé (simulation)', failed: 'Paiement échoué', refund_pending: 'Remboursement en cours', refunded: 'Remboursé'};
const CLAIM_CAT = {logement: 'Problème avec le logement', paiement: 'Paiement ou remboursement', annulation: 'Annulation', comportement: 'Comportement d\'un client ou d\'un propriétaire', fraude: 'Annonce frauduleuse ou arnaque', securite: 'Sécurité', autre: 'Autre'};
const PRIO = {low: 'Basse', normal: 'Normale', high: 'Haute', urgent: 'Urgente'};
const ROLE = {client: 'Client', owner: 'Propriétaire', admin: 'Administrateur'};
const OPS = {orange_money: {n: 'Orange Money', c: 'var(--orange)', s: 'OM'}, mtn_momo: {n: 'MTN Mobile Money', c: 'var(--mtn)', s: 'MoMo'}};
const badge = s => `<span class="st ${esc(s)}">${esc(ST[s] || s)}</span>`;
const pbadge = s => s && s !== 'unpaid' ? `<span class="st pay-${esc(s)}">${esc(PST[s] || s)}</span>` : '';
const ago = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t)) / 6e4)); return m < 60 ? `il y a ${m || 1} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${plural(Math.round(m / 1440), 'jour')}`; };
const fdt = t => t ? new Date(t).toLocaleString('fr-FR', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!RM && 'IntersectionObserver' in window) document.documentElement.classList.add('js');   // active les apparitions animées
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 4000); }
function friendly(e) {
  const m = (e && (e.message || e.error_description || e)) + '';
  const map = [[/no_overlap|plus disponibles/i, 'Ces dates ne sont plus disponibles. Choisissez d\'autres dates.'],
    [/Invalid login/i, 'E-mail ou mot de passe incorrect.'], [/already registered/i, 'Un compte existe déjà avec cet e-mail. Connectez-vous.'],
    [/Email not confirmed/i, 'Confirmez d\'abord votre e-mail : cliquez sur le lien reçu dans votre boîte mail.'],
    [/Password should be|weak password/i, 'Le mot de passe doit faire au moins 8 caractères, avec des lettres et des chiffres.'], [/rate limit/i, 'Trop de tentatives. Réessayez dans quelques minutes.'],
    [/Failed to fetch|NetworkError/i, 'Connexion internet impossible. Vérifiez votre réseau et réessayez.'],
    [/row-level security|permission denied/i, 'Action non autorisée pour votre compte.']];
  for (const [r, t] of map) if (r.test(m)) return t;
  if (/^[A-ZÀ-Ü][^{}<>]{4,200}$/.test(m)) return m;   // messages clairs venant de la base (en français)
  return 'Une erreur est survenue. Réessayez dans un instant.';
}

// ---------- Données de démonstration (utilisées seulement sans Supabase) ----------
const imgs = (p, n, c) => { const a = Array.from({length: n}, (_, i) => `img/${p}-${i + 1}.jpg`); return [a[c], ...a.filter((_, i) => i !== c)]; };
const amST = ['Climatisation', 'Wifi gratuit', 'Écran plat', 'Cuisine équipée', 'Sécurité 24h/24', 'Accueil 24h/24'];
const SOFT = 'Résidence Soft Time', BON = 'Bonamoussadi (Terminus)';
const DEMO = [
  {id: 'apt1', title: 'Appartement #1, Soft Time', type: TYPES[0], city: 'Douala', area: BON, mode: 'nuit', price: 35000, photos: imgs('apt1', 10, 1), partner: SOFT, amenities: amST, featured: true, description: 'Grand appartement meublé haut standing : salon spacieux avec coin repas, chambre lumineuse, cuisine équipée et salle d\'eau.'},
  {id: 'apt2', title: 'Appartement #2, Soft Time', type: TYPES[0], city: 'Douala', area: BON, mode: 'nuit', price: 35000, photos: imgs('apt2', 10, 1), partner: SOFT, amenities: amST, description: 'Appartement meublé avec salon double, salle à manger, chambre climatisée, cuisine et salle d\'eau.'},
  {id: 'apt3', title: 'Appartement #3, Soft Time', type: TYPES[0], city: 'Douala', area: BON, mode: 'nuit', price: 35000, photos: imgs('apt3', 10, 0), partner: SOFT, amenities: amST, featured: true, description: 'Appartement meublé clair avec home cinéma, coin repas, chambre et cuisine équipée.'},
  {id: 'apt4', title: 'Appartement #4, Soft Time', type: TYPES[0], city: 'Douala', area: BON, mode: 'nuit', price: 35000, photos: imgs('apt4', 10, 1), partner: SOFT, amenities: amST, description: 'Appartement meublé avec grand salon, salle à manger, chambre, cuisine et salle d\'eau.'},
  {id: 'apt5', title: 'Appartement #5, Soft Time', type: TYPES[0], city: 'Douala', area: BON, mode: 'nuit', price: 40000, photos: imgs('apt5', 10, 1), partner: SOFT, amenities: amST, description: 'Appartement meublé sur deux niveaux avec escalier intérieur, salon, chambre, cuisine et salle d\'eau.'},
  {id: 'chambre', title: 'Chambre meublée, Soft Time', type: TYPES[1], city: 'Douala', area: BON, mode: 'nuit', price: 20000, photos: imgs('chambre', 6, 2), partner: SOFT, amenities: ['Climatisation', 'Wifi gratuit', 'Écran plat', 'Kitchenette', 'Sécurité 24h/24'], featured: true, description: 'Chambre meublée avec kitchenette (micro-ondes, réfrigérateur), télévision et salle d\'eau privée.'},
  {id: 'bastos', title: 'Appartement 3 chambres à Bastos', type: TYPES[2], city: 'Yaoundé', area: 'Bastos', mode: 'mois', price: 250000, ex: 1, amenities: ['Parking', 'Gardien', 'Forage'], featured: true, description: 'Appartement non meublé de 3 chambres, salon, cuisine et 2 douches dans un immeuble calme.'},
  {id: 'ngoa', title: 'Studio meublé près de l\'université', type: TYPES[1], city: 'Yaoundé', area: 'Ngoa-Ekellé', mode: 'nuit', price: 15000, ex: 1, amenities: ['Wifi', 'Ventilateur', 'Douche privée'], description: 'Studio meublé idéal pour un séjour court, à deux pas de l\'université de Yaoundé I.'},
  {id: 'odza', title: 'Maison 4 chambres à vendre', type: TYPES[3], city: 'Yaoundé', area: 'Odza', mode: 'vente', price: 45000000, ex: 1, amenities: ['Titre foncier', 'Clôturée', 'Garage'], description: 'Maison de 4 chambres sur 400 m², clôturée, avec titre foncier.'},
  {id: 'bonapriso', title: 'Maison 3 chambres à Bonapriso', type: TYPES[3], city: 'Douala', area: 'Bonapriso', mode: 'mois', price: 125000, ex: 1, amenities: ['Cour', 'Gardien', 'Eau et électricité'], description: 'Maison de 3 chambres avec salon, cuisine et cour, dans un quartier résidentiel.'},
  {id: 'logbessou', title: 'Terrain de 500 m² à Logbessou', type: TYPES[4], city: 'Douala', area: 'Logbessou', mode: 'vente', price: 8000000, ex: 1, amenities: ['Titre foncier', 'Accès route'], description: 'Terrain plat de 500 m², titré, accessible en voiture toute l\'année.'},
  {id: 'kribi', title: 'Villa 2 chambres près de la plage', type: TYPES[3], city: 'Kribi', area: 'Mpangou', mode: 'nuit', price: 45000, ex: 1, amenities: ['Plage à 5 min', 'Climatisation', 'Terrasse', 'Gardien'], featured: true, description: 'Villa meublée de 2 chambres avec terrasse, à quelques minutes à pied de la plage.'},
  {id: 'bafoussam', title: 'Appartement 2 chambres à Tamdja', type: TYPES[2], city: 'Bafoussam', area: 'Tamdja', mode: 'mois', price: 60000, ex: 1, amenities: ['Forage', 'Parking'], description: 'Appartement de 2 chambres, salon et cuisine, dans un quartier calme.'},
  {id: 'limbe', title: 'Studio meublé vue sur mer', type: TYPES[1], city: 'Limbé', area: 'Down Beach', mode: 'nuit', price: 18000, ex: 1, amenities: ['Vue mer', 'Wifi', 'Ventilateur'], description: 'Studio meublé lumineux avec vue sur l\'océan, idéal pour un week-end.'},
  {id: 'nkolbisson', title: 'Terrain de 600 m² à Nkolbisson', type: TYPES[4], city: 'Yaoundé', area: 'Nkolbisson', mode: 'vente', price: 12500000, ex: 1, amenities: ['Titre foncier', 'Proche route bitumée'], description: 'Terrain de 600 m² avec titre foncier, proche de la route bitumée.'}
];

// Capacité [voyageurs, chambres] (Soft Time : indicatif, à confirmer).
const CAP = {apt1: [2, 1], apt2: [2, 1], apt3: [2, 1], apt4: [2, 1], apt5: [3, 1], chambre: [2, 0], bastos: [6, 3], ngoa: [1, 0], odza: [8, 4], bonapriso: [6, 3], kribi: [4, 2], bafoussam: [4, 2], limbe: [2, 0]};
DEMO.forEach(l => { if (CAP[l.id]) [l.max_guests, l.bedrooms] = CAP[l.id]; });
['bastos', 'kribi', 'odza'].forEach(id => DEMO.find(l => l.id === id).amenities.push('Groupe électrogène'));

sb = REAL ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : window.khDemoClient(DEMO);

// ---------- Accès aux données ----------
let me = null;          // {id, email, full_name, phone, role, status, payout_method, payout_phone}
let cache = null;       // annonces publiées
let ratings = null;     // notes moyennes {listing_id: {avg, n}}
let SET = {commission_rate: 0.03, payment_mode: 'simulation', free_cancel_days: 2, support_phone: '', support_whatsapp: '', support_email: ''};
const need = r => { if (r.error) throw r.error; return r.data; };
const isUuid = id => /^[0-9a-f-]{36}$/.test(id);
async function fnError(e) { try { const j = await e.context.json(); return j.error || e.message; } catch (x) { return e.message; } }
const api = {
  async settings() { const r = await sb.from('app_settings').select('*').maybeSingle(); if (r.data) SET = r.data; return SET; },
  async saveSettings(p) { need(await sb.from('app_settings').update(p).eq('id', true)); Object.assign(SET, p); },
  async listings(force) {
    if (cache && !force) return cache;
    cache = need(await sb.from('listings').select('*').eq('status', 'published').order('featured', {ascending: false}).order('created_at'));
    return cache;
  },
  async ratings(force) {
    if (ratings && !force) return ratings;
    try { ratings = Object.fromEntries((need(await sb.rpc('listing_ratings')) || []).map(r => [r.listing_id, r])); } catch (e) { ratings = {}; }
    return ratings;
  },
  async listing(id) {
    if (REAL && !isUuid(id)) return null;
    return need(await sb.from('listings').select('*').eq('id', id).maybeSingle());
  },
  async taken(id) { return need(await sb.rpc('taken_dates', {p_listing: id})) || []; },
  async busy(din, dout) { return need(await sb.rpc('busy_listings', {p_in: din, p_out: dout})) || []; },
  async reviews(id) { return need(await sb.rpc('listing_reviews', {p_listing: id})) || []; },
  async addReview(booking_id, rating, comment) { ratings = null; need(await sb.from('reviews').insert({booking_id, rating, comment}).select().single()); },
  async book(b) {
    const row = {listing_id: b.listing_id, check_in: b.check_in, check_out: b.check_out || null, guests: b.guests || 1,
      contact_phone: b.contact_phone || '', message: b.message || '', payment_method: b.payment_method || null};
    return need(await sb.from('bookings').insert(row).select().single());
  },
  async booking(id) { return need(await sb.from('booking_details').select('*').eq('id', id).maybeSingle()); },
  async myBookings() {
    return need(await sb.from('booking_details').select('*').eq('client_id', me.id).order('created_at', {ascending: false}));
  },
  async ownerListings() { return need(await sb.from('listings').select('*').eq('owner_id', me.id).order('created_at', {ascending: false})); },
  async ownerBookings() { return need(await sb.from('booking_details').select('*').eq('owner_id', me.id).order('created_at', {ascending: false})); },
  async setBooking(id, status, extra) { need(await sb.from('bookings').update({status, ...(extra || {})}).eq('id', id)); },
  async adminBooking(id, patch) { need(await sb.from('bookings').update(patch).eq('id', id)); },
  async saveListing(data, id) {
    const q = id ? sb.from('listings').update(data).eq('id', id) : sb.from('listings').insert({...data, owner_id: me.id});
    cache = null; return need(await q.select().single());
  },
  async setListing(id, patch) { cache = null; need(await sb.from('listings').update(patch).eq('id', id)); },
  async upload(file, i) {
    const blob = await shrink(file);
    const path = `${me.id}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    need(await sb.storage.from('photos').upload(path, blob, {contentType: 'image/jpeg'}));
    return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  },
  // Réclamations
  async claims() { return need(await sb.from('claim_details').select('*').order('updated_at', {ascending: false}).limit(500)); },
  async claim(id) { return REAL && !isUuid(id) ? null : need(await sb.from('claim_details').select('*').eq('id', id).maybeSingle()); },
  async claimMessages(id) { return need(await sb.from('claim_messages').select('*').eq('claim_id', id).order('created_at')); },
  async newClaim(c) { return need(await sb.from('claims').insert(c).select().single()); },
  async sendClaimMessage(claim_id, body, internal) { need(await sb.from('claim_messages').insert({claim_id, body, internal: !!internal}).select().single()); },
  async setClaim(id, patch) { need(await sb.from('claims').update(patch).eq('id', id)); },
  // Paiements : simulation tant que les vrais paiements ne sont pas activés (voir supabase/functions/pay).
  async payStart(b, method, phone) {
    if (!REAL || SET.payment_mode !== 'live') { need(await sb.rpc('simulate_payment', {p_booking: b.id, p_method: method, p_phone: phone})); return {status: 'success', simulated: true}; }
    const r = await sb.functions.invoke('pay', {body: {action: 'start', booking_id: b.id, method, phone}});
    if (r.error) throw new Error(await fnError(r.error));
    return r.data;
  },
  async payStatus(id) {
    const r = await sb.functions.invoke('pay', {body: {action: 'status', payment_id: id}});
    if (r.error) throw new Error(await fnError(r.error));
    return r.data.status;
  },
  // Administration
  async adminListings() { return need(await sb.from('listings').select('*, owner:profiles(full_name, phone)').order('created_at', {ascending: false})); },
  async adminBookings() { return need(await sb.from('booking_details').select('*').order('created_at', {ascending: false}).limit(500)); },
  async users() { return need(await sb.from('profiles').select('*').order('created_at', {ascending: false})); },
  async setUser(id, patch) { need(await sb.from('profiles').update(patch).eq('id', id)); },
  async allReviews() { return need(await sb.from('reviews').select('*').order('created_at', {ascending: false}).limit(300)); },
  async setReview(id, patch) { ratings = null; need(await sb.from('reviews').update(patch).eq('id', id)); },
  async contacts() { return need(await sb.from('contact_messages').select('*').order('created_at', {ascending: false}).limit(300)); },
  async setContact(id, status) { need(await sb.from('contact_messages').update({status}).eq('id', id)); },
  async audit() { return need(await sb.from('audit_log').select('*').order('at', {ascending: false}).limit(150)); },
  async contact(m) { need(await sb.from('contact_messages').insert(m)); },
  async saveProfile(p) { need(await sb.from('profiles').update(p).eq('id', me.id)); Object.assign(me, p); }
};
function shrink(file) {
  return new Promise((ok, ko) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : ko(new Error('Image illisible')), 'image/jpeg', .8); };
    im.onerror = () => ko(new Error('Image illisible : ' + file.name)); im.src = u;
  });
}

// ---------- Rendu des annonces ----------
const art = l => { const c = {'Terrain': '#9bd36b', 'Maison': '#f0a35e'}[l.type] || '#7fd0dc';
  return `<svg viewBox="0 0 400 300" role="img" aria-label="Photo à venir"><rect width="400" height="300" fill="${c}"/><rect y="210" width="400" height="90" fill="#24b562" opacity=".55"/><circle cx="320" cy="70" r="34" fill="#fff" opacity=".7"/>${l.type === 'Terrain' ? '<path d="M60 230 L340 230 L300 190 L100 190Z" fill="#fff" opacity=".5"/><path d="M110 190 v-40 M290 190 v-40" stroke="#0f3c44" stroke-width="5"/><rect x="110" y="140" width="180" height="10" fill="#0f3c44"/>' : '<path d="M120 140 L200 80 L280 140Z" fill="#c8483c"/><rect x="135" y="140" width="130" height="80" fill="#fff"/><rect x="185" y="175" width="30" height="45" fill="#137c8b"/><rect x="150" y="155" width="24" height="20" fill="#7fd0dc"/><rect x="226" y="155" width="24" height="20" fill="#7fd0dc"/>'}<text x="200" y="275" text-anchor="middle" font-family="Nunito Sans,sans-serif" font-size="18" font-weight="700" fill="#0f3c44">Photo à venir</text></svg>`; };
const photos = l => (l.photos || []).map(safeUrl).filter(Boolean);
const pic = l => { const p = photos(l)[0]; return p ? `<img src="${esc(p)}" alt="" loading="lazy">` : art(l); };
const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
const capa = l => [l.max_guests && plural(l.max_guests, 'voyageur'), l.bedrooms != null && l.type !== 'Terrain' && (l.bedrooms ? plural(l.bedrooms, 'chambre') : 'Studio')].filter(Boolean).join(' · ');
// Favoris : gardés dans le navigateur.
const favs = new Set(store.get('kh-favs', []));
const heart = id => `<button type="button" class="fav" data-fav="${esc(id)}" aria-pressed="${favs.has(id)}" aria-label="${favs.has(id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg></button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const id = b.dataset.fav, on = !favs.has(id);
  on ? favs.add(id) : favs.delete(id); store.set('kh-favs', [...favs]);
  $$(`[data-fav="${CSS.escape(id)}"]`).forEach(x => { x.setAttribute('aria-pressed', on); x.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris'); x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); });
  toast(on ? 'Ajouté à vos favoris.' : 'Retiré de vos favoris.');
}, true);
const stars = r => r && r.n ? `<span class="rate" aria-label="Note ${r.avg} sur 5, ${plural(r.n, 'avis')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.8l-5.4 2.9 1.2-5.9-4.4-4.1 6-.7z"/></svg>${String(r.avg).replace('.', ',')} <small>(${r.n})</small></span>` : '';
const card = (l, n) => `<a class="card" href="#annonce-${esc(l.id)}"><div class="ph">${pic(l)}<span class="tag">${esc(l.city)}</span>${l.ex ? '<span class="tag p ex">exemple</span>' : l.partner ? '<span class="tag p">Partenaire</span>' : ''}${heart(l.id)}</div><div class="tx"><div class="th"><h3>${esc(l.title)}</h3>${stars((ratings || {})[l.id])}</div><span class="loc">${esc(l.type)} · ${esc(l.area)}</span>${capa(l) ? `<span class="meta">${esc(capa(l))}</span>` : ''}<span class="price">${fcfa(l.price)} <small>${UNIT[l.mode] || ''}</small></span>${n > 0 && l.mode === 'nuit' ? `<span class="tot">${fcfa(l.price * n)} au total pour ${plural(n, 'nuit')}</span>` : ''}</div></a>`;
const loading = '<div class="empty"><div class="spin"></div>Chargement…</div>';
const skel = n => Array.from({length: n}, () => '<div class="card skel" aria-hidden="true"><div class="ph"></div><div class="tx"><i></i><i></i><i class="s"></i></div></div>').join('');
if (!REAL) { const pr = $('#proto'); pr.hidden = false; pr.innerHTML = '<b>Version de démonstration</b> · les paiements sont simulés et les données restent dans votre navigateur. <a href="#connexion">Essayer les espaces client, propriétaire et admin</a>'; }
const fail = e => `<div class="empty"><h3>Oups</h3><p>${esc(friendly(e))}</p></div>`;

// Équipements reconnus par les filtres (les propriétaires les cochent dans leur formulaire).
const AMEN = [['wifi', 'Wifi', /wi-?fi/i], ['clim', 'Climatisation', /climatis/i], ['groupe', 'Groupe électrogène', /groupe|électrogène/i],
  ['eau', 'Forage / eau courante', /forage|eau(?! chaude)/i], ['parking', 'Parking', /parking|garage/i], ['cuisine', 'Cuisine équipée', /cuisine|kitchenette/i],
  ['securite', 'Sécurité / gardien', /sécurité|gardien|vigile/i], ['tv', 'Télévision', /écran|télé|\btv\b/i], ['chaude', 'Eau chaude', /eau chaude|chauffe-eau/i]];
const amenRe = Object.fromEntries(AMEN.map(([k, , r]) => [k, r]));
const ICO = {
  '': '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  'Appartement meublé': '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z"/><path d="M6 18v2M18 18v2"/>',
  'Chambre / studio': '<path d="M3 19V6M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7V15"/><circle cx="7" cy="12" r="1.8"/>',
  'Appartement': '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.5 20.5v-4h3v4"/>',
  'Maison': '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  'Terrain': '<path d="M3 20h18"/><path d="M4 20l5-9 4 6 3-4 4 7"/><path d="M15 8V3.5l3.5 1.5L15 6.5"/>'};
const CATS = [['', 'Tout'], ['Appartement meublé', 'Meublés'], ['Chambre / studio', 'Chambres et studios'], ['Appartement', 'Appartements'], ['Maison', 'Maisons'], ['Terrain', 'Terrains']];

$$('.cities').forEach(s => s.innerHTML = '<option value="">Toutes</option>' + CITIES.map(c => `<option>${c}</option>`).join(''));
$$('.types').forEach(s => s.innerHTML = '<option value="">Tous</option>' + TYPES.map(t => `<option>${t}</option>`).join(''));
$$('.guests').forEach(s => s.innerHTML = '<option value="">Peu importe</option>' + [1, 2, 3, 4, 5, 6, 8, 10].map(n => `<option value="${n}">${n === 10 ? '10 et plus' : plural(n, 'voyageur')}</option>`).join(''));
$('#f-cats').innerHTML = CATS.map(([t, n]) => `<button type="button" data-t="${esc(t)}" aria-pressed="${!t}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[t]}</svg>${n}</button>`).join('');

// ---------- Calendrier (dates d'arrivée et de départ) ----------
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const fds = s => s ? new Date(s + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short'}) : '';
const nightsOf = (a, b) => a && b ? Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5) : 0;
const calTaken = {};   // dates déjà réservées, par calendrier (fiche annonce)
let calEl = null;
function showDates(p) {
  const a = $(`#${p}-in`).value, b = $(`#${p}-out`).value;
  [[`#${p}-d1`, a], [`#${p}-d2`, b]].forEach(([s, v]) => { const el = $(s); if (el) { el.textContent = v ? fds(v) : 'Ajouter une date'; el.classList.toggle('set', !!v); } });
}
function closeCal() { if (calEl) { calEl.remove(); calEl = null; } }
function openCal(btn, p) {
  if (calEl && calEl.dataset.p === p) return closeCal();
  closeCal();
  const inp = $(`#${p}-in`), outp = $(`#${p}-out`), tk = calTaken[p] || [], today = iso(new Date());
  let a = inp.value, b = outp.value, view = new Date((a || today) + 'T12:00'); view.setDate(1);
  const isTk = s => tk.some(t => s >= t.check_in && s < t.check_out);
  const blocked = (s, e) => tk.some(t => s < t.check_out && e > t.check_in);
  const el = calEl = document.createElement('div');
  el.className = 'cal'; el.dataset.p = p; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choisir les dates du séjour');
  const month = m => {
    const y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), endMode = a && !b;
    let h = `<div class="cal-m"><b>${MOIS[mo]} ${y}</b><div class="cal-g">${['lu', 'ma', 'me', 'je', 've', 'sa', 'di'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(first)}`;
    for (let d = 1; d <= n; d++) {
      const s = `${y}-${pad(mo + 1)}-${pad(d)}`;
      const off = s < today || (endMode && s > a ? blocked(a, s) : isTk(s));
      const cls = [s === a && 'a', s === b && 'b', a && b && s > a && s < b && 'in', s === today && 'td', isTk(s) && 'tk'].filter(Boolean).join(' ');
      h += `<button type="button" data-d="${s}" class="${cls}" ${off ? 'disabled' : ''} aria-label="${fd(s)}">${d}</button>`;
    }
    return h + '</div></div>';
  };
  const apply = () => { inp.value = a; outp.value = b; showDates(p); [inp, outp].forEach(i => i.dispatchEvent(new Event('input', {bubbles: true}))); };
  const draw = () => {
    const nx = new Date(view); nx.setMonth(nx.getMonth() + 1);
    const cur = new Date(today + 'T12:00'); cur.setDate(1);
    const n = nightsOf(a, b);
    el.innerHTML = `<div class="cal-h"><button type="button" class="cal-nav" data-nav="-1" aria-label="Mois précédent" ${view <= cur ? 'disabled' : ''}>‹</button><span>${a && b ? `<b>${plural(n, 'nuit')}</b> · ${fds(a)} → ${fds(b)}` : a ? 'Choisissez la date de <b>départ</b>' : 'Choisissez la date d\'<b>arrivée</b>'}</span><button type="button" class="cal-nav" data-nav="1" aria-label="Mois suivant">›</button></div>
      <div class="cal-ms">${month(view)}${month(nx)}</div>
      ${tk.length ? '<p class="note cal-leg"><i class="tkd"></i> Dates déjà réservées</p>' : ''}
      <div class="cal-f"><button type="button" class="linkbtn" data-clear>Effacer les dates</button><button type="button" class="btn" data-ok>${a && b ? 'Valider' : 'Fermer'}</button></div>`;
  };
  el.addEventListener('click', e => {
    e.stopPropagation();
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.dataset.nav) { view.setMonth(view.getMonth() + +t.dataset.nav); return draw(); }
    if (t.hasAttribute('data-clear')) { a = b = ''; apply(); return draw(); }
    if (t.hasAttribute('data-ok')) return closeCal();
    const s = t.dataset.d; if (!s) return;
    if (!a || b || s <= a) { a = s; b = ''; } else b = s;
    apply(); draw();
  });
  draw(); document.body.appendChild(el);
  if (innerWidth > 700) { const r = btn.getBoundingClientRect(), w = el.offsetWidth;
    el.style.top = (r.bottom + scrollY + 8) + 'px'; el.style.left = Math.max(8, Math.min(r.left + scrollX, innerWidth - w - 16)) + 'px'; }
  el.querySelector('button:not([disabled])[data-d]')?.focus({preventScroll: true});
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cal]'); if (b) { e.stopPropagation(); openCal(b, b.dataset.cal); } else if (calEl && !calEl.contains(e.target)) closeCal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeCal(); });

// ---------- Recherche et filtres ----------
const X = {min: 0, max: 0, beds: 0, amen: [], partner: false};   // filtres avancés (fenêtre « Filtres »)
const xCount = x => (x.min || x.max ? 1 : 0) + (x.beds ? 1 : 0) + x.amen.length + (x.partner ? 1 : 0);
function setMode(p, m) {
  $(`#${p}-mode`).value = m;
  const form = p === 'hs' ? $('#hs') : $('#flt');
  form.querySelectorAll('.mtabs [data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  form.querySelectorAll('.m-nuit').forEach(d => d.hidden = !(m === '' || m === 'nuit'));
  form.querySelectorAll('.m-g').forEach(d => d.hidden = m === 'vente');
  form.querySelectorAll('.m-other').forEach(d => d.hidden = m === 'nuit');
  if (m && m !== 'nuit') { $(`#${p}-in`).value = $(`#${p}-out`).value = ''; showDates(p); }
}
$$('.mtabs').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; setMode(g.dataset.p, b.dataset.m); if (g.dataset.p === 'f') renderList(); }));
$('#f-cats').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; $('#f-type').value = b.dataset.t; renderList(); });

async function renderFeat() {
  if (!renderFeat.done) { renderFeat.done = true; countUp($('.trustband')); }
  if (!cache) $('#feat').innerHTML = skel(4);
  try { const [l] = await Promise.all([api.listings(), api.ratings()]); const f = l.filter(x => x.featured); $('#feat').innerHTML = (f.length ? f : l).slice(0, 8).map(l => card(l)).join('') || '<div class="empty">Les premières annonces arrivent bientôt.</div>'; reveal($('#feat')); }
  catch (e) { $('#feat').innerHTML = fail(e); }
}
let lastQ = null;   // dernière recherche (sert au compteur de la fenêtre « Filtres »)
const matchL = (l, q, x) => (!q.c || l.city === q.c) && (!q.t || l.type === q.t) && (!q.m || l.mode === q.m)
  && (!q.n || (l.mode === 'nuit' && !q.busy.has(l.id))) && (!q.g || (l.max_guests || 0) >= q.g)
  && (!x.min || l.price >= x.min) && (!x.max || l.price <= x.max) && (!x.beds || (l.bedrooms || 0) >= x.beds)
  && x.amen.every(k => (l.amenities || []).some(a => amenRe[k].test(a))) && (!x.partner || !!l.partner);
async function renderList() {
  const din = $('#f-in').value, dout = $('#f-out').value, n = Math.max(0, nightsOf(din, dout));
  const q = {c: $('#f-city').value, t: $('#f-type').value, m: $('#f-mode').value, n, g: +$('#f-g').value || 0, busy: new Set()};
  $$('#f-cats [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === q.t));
  const k = xCount(X); $('#f-n').hidden = !k; $('#f-n').textContent = k;
  $('#f-clear').hidden = !(q.c || q.t || q.m || din || q.g || k);
  if (!cache) $('#list').innerHTML = skel(6);
  let all; try { [all] = await Promise.all([api.listings(), api.ratings()]); if (n > 0) q.busy = new Set(await api.busy(din, dout)); } catch (e) { $('#list').innerHTML = fail(e); return; }
  lastQ = {q, all};
  let r = all.filter(l => matchL(l, q, X));
  const so = $('#f-sort').value; if (so) r = [...r].sort((a, b) => so === 'asc' ? a.price - b.price : b.price - a.price);
  $('#count').innerHTML = `<b>${plural(r.length, 'logement')}</b>` + (q.c ? ' à ' + esc(q.c) : '') + (n > 0 ? ` disponible${r.length > 1 ? 's' : ''} du ${esc(fds(din))} au ${esc(fds(dout))}` : '') + (X.partner ? ' chez nos partenaires' : '');
  $('#list').innerHTML = r.length ? r.map(l => card(l, n)).join('') : `<div class="empty"><h3>Aucun logement ne correspond</h3><p>${n > 0 ? 'Essayez d\'autres dates, ' : 'Essayez '}une autre ville ou retirez quelques filtres.</p><button type="button" class="btn ghost" data-reset>Effacer les filtres</button></div>`;
  reveal($('#list'));
}
function resetFilters() {
  ['#f-city', '#f-type', '#f-in', '#f-out', '#f-g'].forEach(s => $(s).value = ''); Object.assign(X, {min: 0, max: 0, beds: 0, amen: [], partner: false});
  setMode('f', ''); showDates('f'); renderList();
}
$('#f-clear').onclick = resetFilters;
$('#list').addEventListener('click', e => { if (e.target.closest('[data-reset]')) resetFilters(); });
['#f-city', '#f-g', '#f-sort', '#f-in', '#f-out'].forEach(s => $(s).addEventListener('input', renderList));
$('#flt').addEventListener('submit', e => { e.preventDefault(); renderList(); $('#count').scrollIntoView({behavior: 'smooth', block: 'center'}); });
$('#f-more').onclick = openFilters;
function openFilters() {
  const d = {...X, amen: [...X.amen]};
  const cnt = () => lastQ ? lastQ.all.filter(l => matchL(l, lastQ.q, d)).length : 0;
  body.innerHTML = shell(-1, 'Filtres', `<div class="fsec"><h3>Prix</h3><div class="row2"><div><label for="x-min">Minimum (FCFA)</label><input id="x-min" type="number" min="0" step="5000" inputmode="numeric" placeholder="0" value="${d.min || ''}"></div><div><label for="x-max">Maximum (FCFA)</label><input id="x-max" type="number" min="0" step="5000" inputmode="numeric" placeholder="Sans limite" value="${d.max || ''}"></div></div><p class="note">Par nuit pour un séjour, par mois pour une location, prix total pour un achat.</p></div>
    <div class="fsec"><h3>Chambres</h3><div class="seg" id="x-beds">${[0, 1, 2, 3, 4].map(n => `<button type="button" data-b="${n}" aria-pressed="${d.beds === n}">${n ? n + (n === 4 ? ' et +' : '') : 'Peu importe'}</button>`).join('')}</div></div>
    <div class="fsec"><h3>Équipements</h3><div class="amchk">${AMEN.map(([k, n]) => `<label><input type="checkbox" value="${k}" ${d.amen.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
    <div class="fsec"><label class="amchk1"><input type="checkbox" id="x-part" ${d.partner ? 'checked' : ''}>Uniquement les partenaires vérifiés par Kambuyam</label></div>
    <div class="ffoot"><button type="button" class="linkbtn" id="x-clear">Tout effacer</button><button type="button" class="btn" id="x-ok"></button></div>`);
  const upd = () => { const n = cnt(); $('#x-ok').textContent = n ? `Afficher ${plural(n, 'logement')}` : 'Aucun logement'; };
  body.querySelector('#x-min').oninput = e => { d.min = +e.target.value || 0; upd(); };
  body.querySelector('#x-max').oninput = e => { d.max = +e.target.value || 0; upd(); };
  body.querySelector('#x-beds').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; d.beds = +b.dataset.b; $$('#x-beds [data-b]').forEach(x => x.setAttribute('aria-pressed', x === b)); upd(); };
  $$('.amchk input').forEach(c => c.onchange = () => { d.amen = $$('.amchk input:checked').map(x => x.value); upd(); });
  $('#x-part').onchange = e => { d.partner = e.target.checked; upd(); };
  $('#x-clear').onclick = () => { Object.assign(d, {min: 0, max: 0, beds: 0, amen: [], partner: false}); $('#x-min').value = $('#x-max').value = ''; $$('.amchk input').forEach(c => c.checked = false); $('#x-part').checked = false; $$('#x-beds [data-b]').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === '0')); upd(); };
  $('#x-ok').onclick = () => { Object.assign(X, d); dlg.close(); renderList(); };
  upd(); dlg.showModal();
}
function goSearch(o) {
  setMode('f', o.mode || ''); $('#f-city').value = o.city || ''; $('#f-type').value = o.type || ''; $('#f-g').value = o.g || '';
  $('#f-in').value = o.in || ''; $('#f-out').value = o.out || ''; showDates('f');
  Object.assign(X, {min: 0, max: +o.max || 0, beds: 0, amen: [], partner: !!o.partner});
  if (location.hash === '#annonces') renderList(); else location.hash = 'annonces';
}
$('#hs').addEventListener('submit', e => {
  e.preventDefault(); const m = $('#hs-mode').value, nuit = m === 'nuit';
  goSearch({mode: m, city: $('#hs-city').value, in: nuit ? $('#hs-in').value : '', out: nuit ? $('#hs-out').value : '', g: m !== 'vente' ? $('#hs-g').value : '', type: nuit ? '' : $('#hs-type').value, max: nuit ? '' : $('#hs-max').value});
});
$$('.chip').forEach(b => b.addEventListener('click', () => { const [city, mode] = b.dataset.q.split('|'); goSearch({city, mode}); }));
$('#partner-btn').addEventListener('click', () => goSearch({partner: true}));
setMode('hs', 'nuit'); setMode('f', '');

// ---------- Animations (motion design) ----------
// Apparition douce des éléments au défilement, compteurs animés. Tout est coupé si le visiteur a demandé « réduire les animations ».
const io = !RM && 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -6% 0px'}) : null;
function reveal(root) {
  if (!root) return; let i = 0;
  root.querySelectorAll('.card:not(.in):not(.skel), .rv:not(.in), .item:not(.in), .kpis>div:not(.in), .claim:not(.in)').forEach(el => { el.style.setProperty('--i', Math.min(i++, 8)); io ? io.observe(el) : el.classList.add('in'); });
}
function countUp(root) {
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count || 0, f = v => el.dataset.fmt === 'fcfa' ? fcfa(v) : Math.round(v).toLocaleString('fr-FR').replace(/ | /g, ' ');
    if (RM || !to) { el.textContent = f(to); return; }
    const t0 = performance.now(), d = 1000;
    const step = t => { const k = Math.min(1, (t - t0) / d); el.textContent = f(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const kpi = (v, label, fmt) => `<div><b data-count="${+v || 0}" ${fmt ? `data-fmt="${fmt}"` : ''}>${fmt === 'fcfa' ? fcfa(v) : v}</b><span>${label}</span></div>`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checkSvg = '<svg class="okdraw" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="m15 27 7 7 15-16"/></svg>';
{ // Titre de l'accueil : la ville change toute seule.
  const el = $('#rot'), w = ['à Douala', 'à Yaoundé', 'à Kribi', 'à Bafoussam', 'à Limbé', 'partout au Cameroun'];
  if (el && !RM) { let i = w.length - 1; setInterval(() => { if (document.hidden || !$('#v-accueil').classList.contains('on')) return; i = (i + 1) % w.length; el.classList.remove('go'); void el.offsetWidth; el.textContent = w[i]; el.classList.add('go'); }, 2800); }
}
addEventListener('scroll', () => $('header').classList.toggle('scrolled', scrollY > 8), {passive: true});

// ---------- Fiche annonce ----------
let cur = null, taken = [];
const overlaps = (a, b) => taken.some(t => a < t.check_out && b > t.check_in);
const cancelNote = () => `Annulation gratuite jusqu'à ${plural(SET.free_cancel_days, 'jour')} avant l'arrivée. Après, la première nuit est retenue.`;
async function renderDetail(id) {
  const box = $('#detail'); box.innerHTML = loading;
  let l; try { l = await api.listing(id); taken = l && l.mode === 'nuit' ? await api.taken(l.id) : []; await api.ratings(); } catch (e) { box.innerHTML = fail(e); return; }
  if (!l) { box.innerHTML = '<div class="empty"><h3>Annonce introuvable</h3><a href="#annonces">Retour aux annonces</a></div>'; return; }
  cur = l; const ph = photos(l), today = new Date(), mine = me && me.id === l.owner_id, rt = ratings[l.id];
  document.title = l.title + ' · Kambuyam Home';
  // Reprend les dates et voyageurs de la recherche quand elles sont libres pour ce logement.
  let sIn = $('#f-in').value, sOut = $('#f-out').value;
  if (!(sIn >= iso(today) && nightsOf(sIn, sOut) > 0 && !overlaps(sIn, sOut))) { sIn = iso(addD(today, 1)); sOut = iso(addD(today, 3)); if (overlaps(sIn, sOut)) sIn = sOut = ''; }
  calTaken.d = taken;
  const maxG = l.max_guests || 6, sG = Math.min(+$('#f-g').value || 1, maxG);
  const side = l.status && l.status !== 'published' ? `<p>${badge(l.status)}</p>${l.reject_reason ? `<p class="note">Motif : ${esc(l.reject_reason)}</p>` : ''}<p class="note">Cette annonce n'est pas visible du public tant qu'elle n'est pas validée.</p>${mine ? `<a class="btn" href="#modifier-${esc(l.id)}">Modifier</a>` : ''}`
   : mine ? `<p>C'est votre annonce.</p><a class="btn" href="#modifier-${esc(l.id)}">Modifier</a>`
   : l.mode === 'nuit' ? `<h3><span class="price">${fcfa(l.price)}</span> <small class="note">/ nuit</small></h3>
    <div class="row2 dpair"><div><label for="d-d1">Arrivée</label><button type="button" class="dfield" id="d-d1" data-cal="d"></button></div><div><label for="d-d2">Départ</label><button type="button" class="dfield" id="d-d2" data-cal="d"></button></div></div>
    <input type="hidden" id="d-in" value="${sIn}"><input type="hidden" id="d-out" value="${sOut}">
    <label for="d-g">Voyageurs</label><select id="d-g">${Array.from({length: maxG}, (_, i) => i + 1).map(n => `<option ${n === sG ? 'selected' : ''}>${n}</option>`).join('')}</select>
    ${l.max_guests ? `<p class="note">Jusqu'à ${plural(l.max_guests, 'voyageur')}.</p>` : ''}
    <table class="sum" id="d-sum"></table><button class="btn" style="width:100%" id="d-book">Réserver</button>
    ${taken.length ? `<p class="note">Déjà réservé : ${taken.map(t => `${fd(t.check_in)} → ${fd(t.check_out)}`).map(esc).join(' ; ')}</p>` : ''}
    <ul class="trust"><li>Paiement Orange Money ou MTN MoMo</li><li>Le propriétaire confirme sous 24 h, sinon vous êtes remboursé</li><li>${esc(cancelNote())}</li></ul>`
   : `<h3><span class="price">${fcfa(l.price)}</span> <small class="note">${UNIT[l.mode]}</small></h3>
    <p>${l.mode === 'vente' ? 'Bien à vendre : planifiez une visite avec le vendeur.' : 'Location longue durée : planifiez une visite avant de signer le bail.'}</p>
    <label for="d-vis">Date de visite souhaitée</label><input type="date" id="d-vis" value="${iso(addD(today, 2))}" min="${iso(today)}" style="margin-bottom:12px">
    <button class="btn" style="width:100%" id="d-visit">Demander une visite</button><p class="note">Gratuit. Ne versez jamais d'argent avant d'avoir visité le bien et vérifié les papiers.</p>`;
  const share = `https://wa.me/?text=${encodeURIComponent(l.title + ' sur Kambuyam Home : ' + location.href)}`;
  box.innerHTML = `<p><a href="#annonces">← Toutes les annonces</a></p>
  <div class="dhead"><div><h1>${esc(l.title)}</h1><p class="loc">${stars(rt)} ${esc(l.type)} · ${esc(l.area)}, ${esc(l.city)}${l.partner ? ' · proposé par <b>' + esc(l.partner) + '</b>' : ''}${l.ex ? ' · <b>annonce d\'exemple</b>' : ''}${capa(l) ? ' · ' + esc(capa(l)) : ''}</p></div>
    <div class="dact">${heart(l.id)}<a class="btn sm ghost" href="${esc(share)}" target="_blank" rel="noopener">Partager</a>${!mine ? `<a class="linkbtn" href="#signaler-${esc(l.id)}">Signaler</a>` : ''}</div></div>
  <div class="detail"><div>
    ${ph.length ? `<div class="gal" id="gal" tabindex="0">${ph.map((p, i) => `<img src="${esc(p)}" alt="Photo ${i + 1}" ${i ? 'loading="lazy"' : ''}>`).join('')}</div>
    <div class="galnav"><button id="gp" aria-label="Photo précédente">‹</button><button id="gn" aria-label="Photo suivante">›</button><span class="note" id="gc">1 / ${ph.length}</span><div class="thumbs">${ph.map((p, i) => `<img src="${esc(p)}" alt="" data-i="${i}" loading="lazy">`).join('')}</div></div>` : `<div class="card" style="margin-bottom:18px"><div class="ph">${art(l)}</div></div>`}
    <h2>Le logement</h2><p style="white-space:pre-line">${esc(l.description || '')}</p>
    ${(l.amenities || []).length ? `<h3>Équipements</h3><ul class="amen">${l.amenities.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    ${l.partner === SOFT ? '<p class="note">Photos issues du site de la Résidence Soft Time. Prix indicatif à confirmer.</p>' : ''}
    <div id="revs"></div>
  </div><aside class="box">${side}</aside></div>`;
  if (ph.length) { const g = $('#gal'), go = i => g.scrollTo({left: Math.max(0, Math.min(ph.length - 1, i)) * g.clientWidth, behavior: RM ? 'auto' : 'smooth'}), idx = () => Math.round(g.scrollLeft / g.clientWidth);
    $('#gp').onclick = () => go(idx() - 1); $('#gn').onclick = () => go(idx() + 1);
    g.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(idx() - 1); if (e.key === 'ArrowRight') go(idx() + 1); });
    g.addEventListener('scroll', () => { $('#gc').textContent = (idx() + 1) + ' / ' + ph.length; $$('.thumbs img').forEach((t, i) => t.classList.toggle('on', i === idx())); });
    $$('.thumbs img').forEach(t => t.onclick = () => go(+t.dataset.i)); $('.thumbs img')?.classList.add('on'); }
  if ($('#d-book')) { showDates('d'); const upd = () => { const n = nights() || 0, bad = n > 0 && overlaps($('#d-in').value, $('#d-out').value);
      $('#d-sum').innerHTML = n <= 0 ? '<tr><td class="err">' + ($('#d-in').value && $('#d-out').value ? 'La date de départ doit être après l\'arrivée.' : 'Choisissez vos dates d\'arrivée et de départ.') + '</td></tr>' : bad ? '<tr><td class="err">Ces dates chevauchent une réservation existante.</td></tr>'
        : n > 90 ? '<tr><td class="err">90 nuits maximum. Pour plus longtemps, cherchez une location au mois.</td></tr>'
        : `<tr><td>${fcfa(l.price)} × ${plural(n, 'nuit')}</td><td>${fcfa(l.price * n)}</td></tr><tr><td>Frais de service</td><td>0 FCFA</td></tr><tr class="t"><td>Total</td><td>${fcfa(l.price * n)}</td></tr>`;
      $('#d-book').disabled = n <= 0 || bad || n > 90; };
    ['#d-in', '#d-out'].forEach(s => $(s).addEventListener('input', upd)); upd(); $('#d-book').onclick = openPay; }
  if ($('#d-visit')) $('#d-visit').onclick = openVisit;
  api.reviews(l.id).then(rv => { if (cur !== l || !rv.length) return;
    $('#revs').innerHTML = `<h2>${stars(rt)} Avis des voyageurs</h2><div class="revs">${rv.map(r => `<div class="rev rv"><div class="rstars" aria-label="${r.rating} sur 5">${'★'.repeat(r.rating)}<i>${'★'.repeat(5 - r.rating)}</i></div><p>${esc(r.comment)}</p><span class="note">${esc(r.author || 'Voyageur')} · ${fd(String(r.created_at).slice(0, 10))}</span></div>`).join('')}</div>`;
    reveal($('#revs')); }).catch(() => {});
}
const nights = () => Math.round((new Date($('#d-out').value) - new Date($('#d-in').value)) / 864e5);

// ---------- Réservation et paiement ----------
const dlg = $('#dlg'), body = $('#dlgb');
const shell = (step, title, html) => `<button class="x" aria-label="Fermer" data-close>×</button><h2>${title}</h2>${step >= 0 ? `<div class="steps" style="--s:${step}">${[0, 1, 2].map(i => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>` : ''}${html}`;
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
function needLogin(what) {
  body.innerHTML = shell(-1, 'Connectez-vous', `<p>Pour ${what}, connectez-vous ou créez un compte gratuit. Cela prend une minute.</p><a class="btn" style="width:100%" href="#connexion" data-close data-back>Se connecter ou créer un compte</a>`);
  body.querySelector('[data-back]').addEventListener('click', () => sessionStorage.setItem('kh-back', location.hash), {capture: true});
  dlg.showModal();
}
let bk = {};
function openPay() {
  if (!me) return needLogin('réserver');
  bk = {l: cur, in: $('#d-in').value, out: $('#d-out').value, g: +$('#d-g').value, n: nights(), booking: null}; bk.total = bk.l.price * bk.n;
  stepInfo(); dlg.showModal();
}
// Payer plus tard une demande déjà envoyée (depuis « Mes réservations »).
function payLater(b) {
  bk = {l: {id: b.listing_id, title: b.listing_title, price: b.listing_price}, in: b.check_in, out: b.check_out, g: b.guests, n: b.nights, total: b.total, booking: b, ph: b.contact_phone, op: b.payment_method};
  stepPay(); dlg.showModal();
}
function stepInfo() {
  body.innerHTML = shell(0, 'Réservation', `<p class="note">${esc(bk.l.title)} · du ${fd(bk.in)} au ${fd(bk.out)} · ${plural(bk.n, 'nuit')} · <b>${fcfa(bk.total)}</b></p>
  <form id="s1" class="stack"><div><label for="b-name">Nom complet</label><input id="b-name" required autocomplete="name" maxlength="80" value="${esc(me ? me.full_name : bk.name || '')}"></div>
  <div><label for="b-ph">Téléphone pour vous joindre</label><input id="b-ph" type="tel" required inputmode="tel" placeholder="6XX XX XX XX" value="${esc(me ? me.phone : bk.ph || '')}"></div>
  <div><label for="b-msg">Message au propriétaire (optionnel)</label><textarea id="b-msg" maxlength="1000" placeholder="Heure d'arrivée, questions…">${esc(bk.msg || '')}</textarea></div>
  <p class="err" id="b-e1"></p><button class="btn" style="width:100%">Continuer vers le paiement</button></form>`);
  $('#s1').onsubmit = e => { e.preventDefault(); const ph = cleanPhone($('#b-ph').value); if (!phoneOk(ph)) return $('#b-e1').textContent = 'Numéro camerounais à 9 chiffres commençant par 6.';
    bk.name = $('#b-name').value.trim(); bk.ph = ph; bk.msg = $('#b-msg').value.trim(); stepPay(); };
}
function guessOp(p) { if (/^6(5[5-9]|9\d|8[6-9])/.test(p)) return 'orange_money'; if (/^6(5[0-4]|7\d|8[0-3])/.test(p)) return 'mtn_momo'; return ''; }
const live = () => REAL && SET.payment_mode === 'live';
function stepPay() {
  body.innerHTML = shell(1, 'Paiement', `<p>Total à payer : <b>${fcfa(bk.total)}</b></p>
  <div class="ops">${Object.entries(OPS).map(([k, o]) => `<button type="button" class="op" data-op="${k}" aria-pressed="${bk.op === k}"><span class="dot" style="background:${o.c}">${o.s}</span>${o.n}</button>`).join('')}</div>
  <form id="s2"><label for="b-tel">Numéro mobile money</label><div style="display:flex;gap:8px"><input value="+237" disabled style="width:80px;flex:none" aria-label="Indicatif"><input id="b-tel" type="tel" inputmode="numeric" placeholder="6XX XX XX XX" value="${esc(bk.tel || bk.ph || '')}"></div>
  <p class="err" id="b-err"></p><button class="btn" style="width:100%">Payer ${fcfa(bk.total)}</button>
  <p class="note">${live() ? 'Vous allez recevoir une demande sur votre téléphone : validez-la avec votre code secret. Kambuyam ne vous demandera jamais votre code par téléphone ou par message.' : 'Paiement simulé : aucun débit réel. Les vrais paiements Orange Money et MTN MoMo seront activés au lancement.'}</p>
  <p class="note">L'argent est gardé par Kambuyam et versé au propriétaire après votre arrivée. S'il refuse votre demande, vous êtes remboursé.</p></form>`);
  if (!bk.op) { const g = guessOp(cleanPhone(bk.tel || bk.ph || '')); if (g) { bk.op = g; $(`.op[data-op="${g}"]`).setAttribute('aria-pressed', 'true'); } }
  $$('.op').forEach(b => b.onclick = () => { bk.op = b.dataset.op; $$('.op').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#s2').onsubmit = e => { e.preventDefault(); const t = cleanPhone($('#b-tel').value);
    if (!bk.op) return $('#b-err').textContent = 'Choisissez Orange Money ou MTN Mobile Money.';
    if (!phoneOk(t)) return $('#b-err').textContent = 'Entrez un numéro camerounais à 9 chiffres commençant par 6.';
    const g = guessOp(t); if (g && g !== bk.op) return $('#b-err').textContent = `Ce numéro semble être un numéro ${OPS[g].n}. Changez d'opérateur ou de numéro.`;
    bk.tel = t; stepWait(); };
}
async function stepWait() {
  const waitUi = extra => shell(2, 'Paiement', `<div class="wait"><div class="phone" aria-hidden="true"><i></i><i></i><span></span></div><h3>Validez le paiement sur votre téléphone</h3><p>Une demande de <b>${fcfa(bk.total)}</b> est envoyée au +237 ${fmtPhone(bk.tel)} (${OPS[bk.op].n}).</p>${extra || ''}</div>`);
  body.innerHTML = waitUi(live() ? '<p class="note">Rien ne s\'affiche ? Composez le code de votre opérateur pour voir les paiements en attente.</p>' : '<p class="note">Simulation : confirmation automatique dans quelques secondes.</p>');
  try {
    if (!bk.booking) bk.booking = await api.book({listing_id: bk.l.id, check_in: bk.in, check_out: bk.out, guests: bk.g, contact_phone: bk.ph, message: bk.msg, payment_method: bk.op});
    const r = await api.payStart(bk.booking, bk.op, bk.tel);
    if (r.simulated) { await sleep(2200); return payDone(); }
    if (r.ussd && dlg.open) body.innerHTML = waitUi(`<p class="note">Rien ne s'affiche ? Composez <b>${esc(r.ussd)}</b> pour valider.</p>`);
    const t0 = Date.now();
    while (dlg.open && Date.now() - t0 < 180000) {
      await sleep(4000);
      const st = await api.payStatus(r.payment_id);
      if (st === 'success') return payDone();
      if (st === 'failed') throw new Error('Le paiement n\'a pas abouti (refusé, annulé ou solde insuffisant).');
    }
    if (dlg.open) throw new Error('Pas de réponse de votre opérateur pour le moment. Si vous avez validé, le paiement apparaîtra dans « Mes réservations ».');
  } catch (e) {
    if (!dlg.open) return;
    body.innerHTML = shell(1, 'Paiement non abouti', `<p class="err">${esc(friendly(e))}</p>${bk.booking ? '<p class="note">Votre demande est enregistrée. Vous pouvez réessayer maintenant, ou plus tard depuis « Mes réservations ».</p><div class="btnrow"><button class="btn" id="retry">Réessayer</button><button class="btn ghost" data-close>Fermer</button></div>' : '<button class="btn" data-close>Fermer</button>'}`);
    if ($('#retry')) $('#retry').onclick = stepPay;
  }
}
function payDone() {
  if (!dlg.open) return;
  const b = bk.booking;
  body.innerHTML = shell(-1, 'Paiement reçu', `<div class="wait">${checkSvg}<p>Référence <b>${esc(b.reference)}</b><br>${esc(bk.l.title)}<br>du ${fd(bk.in)} au ${fd(bk.out)} · ${fcfa(b.total ?? bk.total)}</p><p>Le propriétaire va confirmer votre réservation. S'il refuse, vous êtes remboursé. Suivez tout dans « Mes réservations ».</p><a class="btn" href="#compte" data-close>Voir mes réservations</a></div>`);
}
function openVisit() {
  if (!me) return needLogin('demander une visite');
  const v = $('#d-vis').value;
  body.innerHTML = shell(-1, 'Demander une visite', `<p class="note">${esc(cur.title)} · ${fd(v)}</p><form id="vf" class="stack"><div><label for="v-n">Nom</label><input id="v-n" required maxlength="80" value="${esc(me ? me.full_name : '')}"></div><div><label for="v-t">Téléphone</label><input id="v-t" type="tel" required placeholder="6XX XX XX XX" value="${esc(me ? me.phone : '')}"></div><div><label for="v-m">Message (optionnel)</label><textarea id="v-m" maxlength="1000"></textarea></div><p class="err" id="v-e"></p><button class="btn" style="width:100%">Envoyer la demande</button></form>`);
  dlg.showModal();
  $('#vf').onsubmit = async e => { e.preventDefault(); const t = cleanPhone($('#v-t').value); if (!phoneOk(t)) return $('#v-e').textContent = 'Numéro à 9 chiffres commençant par 6.';
    const btn = e.target.querySelector('.btn'); btn.disabled = true;
    try { await api.book({listing_id: cur.id, check_in: v, contact_phone: t, message: $('#v-m').value.trim()});
      body.innerHTML = shell(-1, 'Demande envoyée', `<div class="wait">${checkSvg}<p>Le propriétaire vous rappelle pour confirmer la visite du ${fd(v)}.</p><p class="note">Conseil : ne versez aucune somme avant d'avoir visité le bien et vérifié les papiers.</p><button class="btn" data-close>Fermer</button></div>`);
    } catch (err) { $('#v-e').textContent = friendly(err); btn.disabled = false; } };
}

// Annulation (client, propriétaire) et refus, avec le montant remboursé affiché à l'avance.
function refundOf(b, byClient) {
  if (!['paid', 'simulated'].includes(b.payment_status)) return null;
  const late = byClient && b.status === 'confirmed' && nightsOf(iso(new Date()), b.check_in) < SET.free_cancel_days;
  return late ? Math.max(0, b.total - (b.listing_price || 0)) : b.total;
}
function openCancel(b, status, again) {
  const byClient = me && b.client_id === me.id, refund = refundOf(b, byClient);
  const title = status === 'declined' ? 'Refuser la demande' : 'Annuler la réservation';
  body.innerHTML = shell(-1, title, `<p class="note">${esc(b.listing_title)} · ${esc(b.reference)}${b.kind === 'stay' ? ' · ' + fd(b.check_in) + ' → ' + fd(b.check_out) : ''}</p>
    ${refund != null ? `<p>${byClient ? 'Vous serez remboursé de' : 'Le client sera remboursé de'} <b>${fcfa(refund)}</b>${refund < b.total ? ` sur ${fcfa(b.total)} (annulation à moins de ${plural(SET.free_cancel_days, 'jour')} de l'arrivée)` : ''}.</p>` : ''}
    <form id="cf" class="stack"><div><label for="c-why">Motif (optionnel)</label><textarea id="c-why" maxlength="300" placeholder="${status === 'declined' ? 'Ex. logement indisponible à ces dates' : 'Ex. changement de programme'}"></textarea></div>
    <p class="err" id="c-e"></p><div class="btnrow"><button class="btn red">${title}</button><button type="button" class="btn ghost" data-close>Retour</button></div></form>`);
  dlg.showModal();
  $('#cf').onsubmit = async e => { e.preventDefault(); const btn = e.target.querySelector('.btn'); btn.disabled = true;
    try { await api.setBooking(b.id, status, {cancel_reason: $('#c-why').value.trim()}); dlg.close(); toast(status === 'declined' ? 'Demande refusée.' : 'Réservation annulée.'); again(); }
    catch (x) { $('#c-e').textContent = friendly(x); btn.disabled = false; } };
}
function openReview(b, again) {
  let rating = 5;
  body.innerHTML = shell(-1, 'Votre avis', `<p class="note">${esc(b.listing_title)} · ${fd(b.check_in)} → ${fd(b.check_out)}</p><form id="rf" class="stack">
    <div class="starpick" role="radiogroup" aria-label="Note">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-r="${n}" aria-checked="${n === rating}" aria-label="${n} sur 5">★</button>`).join('')}</div>
    <div><label for="r-c">Votre commentaire</label><textarea id="r-c" maxlength="1000" placeholder="Propreté, accueil, emplacement, rapport qualité-prix…"></textarea></div>
    <p class="note">Votre prénom et votre avis seront visibles sur l'annonce.</p><p class="err" id="r-e"></p><button class="btn" style="width:100%">Publier mon avis</button></form>`);
  const paint = () => $$('.starpick [data-r]').forEach(x => { x.classList.toggle('on', +x.dataset.r <= rating); x.setAttribute('aria-checked', +x.dataset.r === rating); });
  $$('.starpick [data-r]').forEach(x => x.onclick = () => { rating = +x.dataset.r; paint(); }); paint();
  dlg.showModal();
  $('#rf').onsubmit = async e => { e.preventDefault(); const btn = e.target.querySelector('.btn'); btn.disabled = true;
    try { await api.addReview(b.id, rating, $('#r-c').value.trim()); dlg.close(); toast('Merci pour votre avis !'); again(); }
    catch (x) { $('#r-e').textContent = friendly(x); btn.disabled = false; } };
}

// ---------- Connexion / inscription ----------
let authMode = 'login';
function renderAuth() {
  const box = $('#auth');
  if (me && authMode !== 'reset') { location.hash = 'compte'; return; }
  const tabs = authMode === 'reset' ? '' : `<div class="tabs" role="tablist"><button role="tab" data-m="login" aria-selected="${authMode === 'login'}">Se connecter</button><button role="tab" data-m="signup" aria-selected="${authMode === 'signup' || authMode === 'owner'}">Créer un compte</button></div>`;
  const pw = `<div><label for="a-pw">Mot de passe (8 caractères minimum, avec des chiffres)</label><input id="a-pw" type="password" required minlength="8" autocomplete="new-password"></div>`;
  const f = authMode === 'login' ? `<form id="af" class="stack"><div><label for="a-mail">E-mail</label><input id="a-mail" type="email" required autocomplete="email"></div>
      <div><label for="a-pw">Mot de passe</label><input id="a-pw" type="password" required autocomplete="current-password"></div>
      <p class="err" id="a-e"></p><button class="btn" style="width:100%">Se connecter</button><p><a href="#connexion" id="a-forgot">Mot de passe oublié ?</a></p></form>`
    : authMode === 'forgot' ? `<form id="af" class="stack"><p>Entrez votre e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.</p><div><label for="a-mail">E-mail</label><input id="a-mail" type="email" required autocomplete="email"></div><p class="err" id="a-e"></p><button class="btn" style="width:100%">Envoyer le lien</button></form>`
    : authMode === 'reset' ? `<form id="af" class="stack"><h2>Nouveau mot de passe</h2>${pw}<p class="err" id="a-e"></p><button class="btn" style="width:100%">Enregistrer</button></form>`
    : `<form id="af" class="stack"><div class="roles"><label><input type="radio" name="role" value="client" ${authMode !== 'owner' ? 'checked' : ''}> Je cherche un logement</label><label><input type="radio" name="role" value="owner" ${authMode === 'owner' ? 'checked' : ''}> Je propose des biens</label></div>
      <div><label for="a-name">Nom complet</label><input id="a-name" required maxlength="80" autocomplete="name"></div>
      <div><label for="a-ph">Téléphone</label><input id="a-ph" type="tel" required inputmode="tel" placeholder="6XX XX XX XX" autocomplete="tel-national"></div>
      <div><label for="a-mail">E-mail</label><input id="a-mail" type="email" required autocomplete="email"></div>${pw}
      <label class="amchk1"><input type="checkbox" id="a-cgu" required> <span>J'accepte les <a href="#cgu" target="_blank">conditions d'utilisation</a> et la <a href="#confidentialite" target="_blank">politique de confidentialité</a></span></label>
      <p class="err" id="a-e"></p><button class="btn" style="width:100%">Créer mon compte</button></form>`;
  const demo = REAL || authMode === 'reset' ? '' : `<div class="auth demo-box"><h3>Version de démonstration</h3><p class="note" style="margin-top:0">Essayez chaque espace en un clic. Les données restent dans votre navigateur.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-demo="client@demo.cm">Client</button><button class="btn sm" data-demo="proprio@demo.cm">Propriétaire</button><button class="btn sm" data-demo="admin@demo.cm">Admin</button><button class="btn sm ghost" id="demo-reset">Réinitialiser la démo</button></div></div>`;
  box.innerHTML = `<div style="max-width:440px;margin:0 auto">${demo}<div class="auth rv">${tabs}${f}</div></div>`;
  reveal(box);
  $$('[data-demo]').forEach(b => b.onclick = () => sb.auth.signInWithPassword({email: b.dataset.demo, password: 'demo1234'}));
  if ($('#demo-reset')) $('#demo-reset').onclick = () => { sb.reset(); cache = ratings = null; toast('Démonstration remise à zéro.'); };
  $$('.tabs button').forEach(b => b.onclick = () => { authMode = b.dataset.m; renderAuth(); });
  if ($('#a-forgot')) $('#a-forgot').onclick = e => { e.preventDefault(); authMode = 'forgot'; renderAuth(); };
  const strong = p => p.length >= 8 && /\d/.test(p) && /[a-zA-ZÀ-ÿ]/.test(p);
  $('#af').onsubmit = async e => {
    e.preventDefault(); const err = $('#a-e'), btn = e.target.querySelector('button.btn'); err.textContent = ''; btn.disabled = true;
    try {
      if (authMode === 'login') { need(await sb.auth.signInWithPassword({email: $('#a-mail').value.trim(), password: $('#a-pw').value})); }
      else if (authMode === 'forgot') { need(await sb.auth.resetPasswordForEmail($('#a-mail').value.trim(), {redirectTo: location.origin + location.pathname}));
        box.innerHTML = '<div class="auth"><h2>E-mail envoyé</h2><p>Si un compte existe avec cette adresse, vous recevrez un lien pour choisir un nouveau mot de passe.</p></div>'; authMode = 'login'; }
      else if (authMode === 'reset') { if (!strong($('#a-pw').value)) throw new Error('Mot de passe : 8 caractères minimum, avec des lettres et des chiffres.');
        need(await sb.auth.updateUser({password: $('#a-pw').value})); authMode = 'login'; toast('Mot de passe modifié.'); location.hash = 'compte'; }
      else { const ph = cleanPhone($('#a-ph').value); if (!phoneOk(ph)) throw new Error('Téléphone : 9 chiffres commençant par 6.');
        if (!strong($('#a-pw').value)) throw new Error('Mot de passe : 8 caractères minimum, avec des lettres et des chiffres.');
        const role = e.target.querySelector('input[name=role]:checked').value;
        const r = need(await sb.auth.signUp({email: $('#a-mail').value.trim(), password: $('#a-pw').value, options: {emailRedirectTo: location.origin + location.pathname, data: {full_name: $('#a-name').value.trim(), phone: ph, role, accepted_terms: true}}}));
        if (!r.session) box.innerHTML = `<div class="auth"><div class="wait">${checkSvg}</div><h2>Compte créé</h2><p>Nous vous avons envoyé un e-mail. Cliquez sur le lien qu'il contient pour activer votre compte, puis connectez-vous.</p></div>`;
        authMode = 'login'; }
    } catch (x) { err.textContent = /Téléphone|Mot de passe/.test(x.message) ? x.message : friendly(x); }
    btn.disabled = false;
  };
}
async function loadMe(session) {
  if (!session) { me = null; return; }
  const {data} = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  me = {id: session.user.id, email: session.user.email, full_name: '', phone: '', role: 'client', status: 'active', ...(data || {})};
}
function renderNav() {
  $('#nav-login').hidden = !!me; $('#nav-me').hidden = !me;
  if (me) { const n = (me.full_name || me.email).split(' ')[0]; $('#nav-me').innerHTML = `<span class="av">${esc(n.charAt(0).toUpperCase())}</span>${esc(n)}`; $('#nav-me').title = 'Mon compte'; }
  $('#nav-owner').hidden = !(me && (me.role === 'owner' || me.role === 'admin'));
  $('#nav-admin').hidden = !(me && me.role === 'admin');
  $('#nav-pub').hidden = !!(me && (me.role === 'owner' || me.role === 'admin'));
  $('#nav-res').hidden = !!me;
  navBadges();
}
// Petites pastilles : demandes à traiter (propriétaire), annonces et réclamations en attente (admin).
async function navBadges() {
  const set = (sel, n) => { const a = $(sel); if (!a) return; let s = a.querySelector('.nb'); if (!n) { s && s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = 'nb'; a.appendChild(s); } s.textContent = n > 99 ? '99+' : n; };
  if (!me) { set('#nav-owner', 0); set('#nav-admin', 0); return; }
  try {
    if (me.role === 'owner' || me.role === 'admin') set('#nav-owner', (await api.ownerBookings()).filter(b => b.status === 'requested' && (b.kind === 'visit' || ['paid', 'simulated'].includes(b.payment_status))).length);
    if (me.role === 'admin') { const [ls, cs] = await Promise.all([api.adminListings(), api.claims()]); set('#nav-admin', ls.filter(l => l.status === 'pending').length + cs.filter(c => ['open'].includes(c.status)).length); }
  } catch (e) { /* pastilles facultatives */ }
}

// ---------- Mon compte (client) ----------
const resRow = r => {
  const paid = ['paid', 'simulated'].includes(r.payment_status), canPay = r.kind === 'stay' && r.status === 'requested' && ['unpaid', 'failed'].includes(r.payment_status);
  return `<div class="item"><div class="ph">${r.cover && safeUrl(r.cover) ? `<img src="${esc(r.cover)}" alt="" loading="lazy">` : ''}</div><div><b>${esc(r.listing_title || '')}</b> ${badge(r.status || 'requested')} ${pbadge(r.payment_status)}<br><span class="note">${esc(r.reference)} · ${r.kind === 'visit' ? 'Visite le ' + fd(r.check_in) : fd(r.check_in) + ' → ' + fd(r.check_out) + ' · ' + fcfa(r.total)}${r.refund_amount ? ' · remboursement ' + fcfa(r.refund_amount) : ''}</span>
    ${['confirmed', 'completed'].includes(r.status) && r.owner_phone ? `<br><span class="note">Propriétaire : ${esc(r.owner_name || '')} · <a href="tel:+237${esc(r.owner_phone)}">${esc(fmtPhone(r.owner_phone))}</a></span>` : ''}
    ${canPay ? `<br><span class="note warn">${r.payment_status === 'failed' ? 'Le paiement a échoué.' : 'Paiement non effectué.'} Le propriétaire ne verra votre demande qu'une fois payée.</span>` : ''}</div>
    <div class="act">${canPay ? `<button class="btn sm green" data-pay="${esc(r.id)}">Payer</button>` : ''}${r.status === 'completed' && !r.reviewed && paid ? `<button class="btn sm" data-rev="${esc(r.id)}">Donner mon avis</button>` : ''}${r.listing_id ? `<a class="btn sm ghost" href="#annonce-${esc(r.listing_id)}">Voir</a>` : ''}${['requested', 'confirmed'].includes(r.status) ? `<button class="btn sm red" data-cancel="${esc(r.id)}">Annuler</button>` : ''}<a class="btn sm grey" href="#reclamer-${esc(r.id)}">Un problème ?</a></div></div>`;
};
async function renderCompte() {
  const box = $('#compte');
  if (!me) return goLogin();
  box.innerHTML = loading;
  let rs; try { [rs] = await Promise.all([api.myBookings(), api.listings()]); } catch (e) { box.innerHTML = fail(e); return; }
  const fl = (cache || []).filter(l => favs.has(l.id)), own = me.role !== 'client';
  const prof = `<div class="auth rv" style="margin:0;max-width:none"><h2>Mon profil</h2><form id="pf" class="form"><div><label for="p-n">Nom complet</label><input id="p-n" maxlength="80" value="${esc(me.full_name)}" required></div><div><label for="p-t">Téléphone</label><input id="p-t" type="tel" value="${esc(me.phone)}" required></div>
    ${own ? `<div class="full"><h3 style="margin:8px 0 0">Où recevoir vos revenus</h3><p class="note" style="margin:0">Kambuyam vous verse le montant de vos réservations (moins 3 %) sur ce compte mobile money.</p></div>
    <div><label for="p-pm">Opérateur</label><select id="p-pm"><option value="">Choisir</option>${Object.entries(OPS).map(([k, o]) => `<option value="${k}" ${me.payout_method === k ? 'selected' : ''}>${o.n}</option>`).join('')}</select></div>
    <div><label for="p-pp">Numéro mobile money</label><input id="p-pp" type="tel" placeholder="6XX XX XX XX" value="${esc(me.payout_phone || '')}"></div>` : ''}
    <div class="full note">E-mail : ${esc(me.email)} · Compte ${esc(ROLE[me.role] || me.role)}</div><div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn">Enregistrer</button><button class="btn ghost" type="button" id="logout">Se déconnecter</button>${me.role === 'client' ? '<button class="btn ghost" type="button" id="become">Je veux aussi proposer des biens</button>' : ''}</div><p class="err full" id="p-e"></p></form></div>`;
  box.innerHTML = `<div class="dash"><div><h1>Mes réservations</h1><div class="rows" id="myres">${rs.length ? rs.map(resRow).join('')
    : '<div class="empty"><h3>Aucune réservation pour le moment</h3><p><a href="#annonces">Trouvez un logement</a> et réservez en quelques minutes.</p></div>'}</div></div>
    <div><h2>Mes favoris</h2>${fl.length ? `<div class="grid">${fl.map(l => card(l)).join('')}</div>` : '<p class="note">Touchez le cœur d\'une annonce pour la retrouver ici.</p>'}</div>
    <div class="helpline rv"><div><h3>Un souci avec une réservation ?</h3><p class="note" style="margin:0">Déposez une réclamation : notre équipe vous répond et suit le dossier jusqu'à sa résolution.</p></div><a class="btn ghost" href="#aide">Mes réclamations</a></div>
    ${prof}</div>`;
  reveal(box);
  const byId = id => rs.find(r => r.id === id);
  $$('[data-cancel]').forEach(b => b.onclick = () => openCancel(byId(b.dataset.cancel), 'cancelled', renderCompte));
  $$('[data-pay]').forEach(b => b.onclick = () => payLater(byId(b.dataset.pay)));
  $$('[data-rev]').forEach(b => b.onclick = () => openReview(byId(b.dataset.rev), renderCompte));
  $('#pf').onsubmit = async e => { e.preventDefault(); const ph = cleanPhone($('#p-t').value); if (!phoneOk(ph)) return $('#p-e').textContent = 'Téléphone : 9 chiffres commençant par 6.';
    const p = {full_name: $('#p-n').value.trim(), phone: ph};
    if (own) { const pp = cleanPhone($('#p-pp').value); if (pp && !phoneOk(pp)) return $('#p-e').textContent = 'Numéro mobile money : 9 chiffres commençant par 6.'; p.payout_method = $('#p-pm').value || null; p.payout_phone = pp; }
    try { await api.saveProfile(p); renderNav(); toast('Profil enregistré.'); } catch (x) { $('#p-e').textContent = friendly(x); } };
  $('#logout').onclick = async () => { await sb.auth.signOut(); location.hash = 'accueil'; };
  if ($('#become')) $('#become').onclick = async () => { try { await api.saveProfile({role: 'owner'}); renderNav(); location.hash = 'espace'; } catch (x) { toast(friendly(x)); } };
}
function goLogin() { sessionStorage.setItem('kh-back', location.hash); authMode = 'login'; location.hash = 'connexion'; }

// ---------- Espace propriétaire ----------
const net = b => b.total - (b.refund_amount || 0) - b.commission;
async function renderEspace() {
  const box = $('#espace');
  if (!me) return goLogin();
  if (me.role === 'client') { box.innerHTML = '<div class="empty"><h3>Vous proposez des biens ?</h3><p>Activez l\'espace propriétaire pour publier vos annonces.</p><button class="btn" id="become2">Activer mon espace propriétaire</button></div>';
    $('#become2').onclick = async () => { try { await api.saveProfile({role: 'owner'}); renderNav(); renderEspace(); } catch (x) { toast(friendly(x)); } }; return; }
  box.innerHTML = loading;
  let ls, bs; try { [ls, bs] = await Promise.all([api.ownerListings(), api.ownerBookings()]); } catch (e) { box.innerHTML = fail(e); return; }
  const ready = b => b.kind === 'visit' || ['paid', 'simulated'].includes(b.payment_status);
  const wait = bs.filter(b => b.status === 'requested' && ready(b));
  const due = bs.filter(b => b.payout_status === 'due').reduce((s, b) => s + net(b), 0), got = bs.filter(b => b.payout_status === 'paid').reduce((s, b) => s + net(b), 0);
  box.innerHTML = `<div class="dash"><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center"><h1 style="margin:0">Espace propriétaire</h1><a class="btn green" href="#nouvelle-annonce">+ Nouvelle annonce</a></div>
  ${!me.payout_phone ? '<div class="helpline warn rv"><div><h3>Où voulez-vous recevoir votre argent ?</h3><p class="note" style="margin:0">Ajoutez votre numéro Orange Money ou MTN MoMo pour recevoir vos revenus.</p></div><a class="btn" href="#compte">Ajouter mon numéro</a></div>' : ''}
  <div class="kpis">${kpi(ls.filter(l => l.status === 'published').length, 'annonces en ligne')}${kpi(wait.length, 'demandes à traiter')}${kpi(bs.filter(b => b.status === 'confirmed').length, 'réservations confirmées')}${kpi(due, 'à recevoir (après 3 %)', 'fcfa')}${kpi(got, 'déjà reçu', 'fcfa')}</div>
  <div><h2>Demandes et réservations</h2><div class="rows">${bs.length ? bs.map(bookingRow('owner')).join('') : '<div class="empty">Aucune demande pour le moment.</div>'}</div></div>
  <div><h2>Mes annonces</h2><div class="rows">${ls.length ? ls.map(l => `<div class="item"><div class="ph">${pic(l)}</div><div><b>${esc(l.title)}</b> ${badge(l.status)}<br><span class="note">${esc(l.city)} · ${esc(l.area)} · ${fcfa(l.price)} ${UNIT[l.mode]}</span>${l.status === 'rejected' && l.reject_reason ? `<br><span class="note warn">Motif du refus : ${esc(l.reject_reason)}. Modifiez l'annonce pour la renvoyer en validation.</span>` : ''}</div>
    <div class="act"><a class="btn sm ghost" href="#annonce-${esc(l.id)}">Voir</a><a class="btn sm" href="#modifier-${esc(l.id)}">Modifier</a>${l.status !== 'archived' ? `<button class="btn sm grey" data-arch="${esc(l.id)}">Retirer</button>` : ''}</div></div>`).join('') : '<div class="empty"><h3>Pas encore d\'annonce</h3><p>Publiez votre premier bien : il sera visible après validation par notre équipe.</p></div>'}</div></div></div>`;
  reveal(box); countUp(box);
  bindBookingActions(bs, renderEspace);
  $$('[data-arch]').forEach(b => b.onclick = async () => { try { await api.setListing(b.dataset.arch, {status: 'archived'}); toast('Annonce retirée du site.'); renderEspace(); } catch (e) { toast(friendly(e)); } });
}
const bookingRow = who => b => {
  const ready = b.kind === 'visit' || ['paid', 'simulated'].includes(b.payment_status), owner = who === 'owner';
  return `<div class="item noimg"><div><b>${esc(b.listing_title)}</b> · ${badge(b.status)} ${pbadge(b.payment_status)}<br>
  <span class="note">${esc(b.reference)} · ${b.kind === 'visit' ? 'Visite le ' + fd(b.check_in) : `${fd(b.check_in)} → ${fd(b.check_out)} · ${plural(b.nights, 'nuit')} · ${b.guests} pers. · ${fcfa(b.total)}${owner ? ' (vous recevez ' + fcfa(net(b)) + ')' : ' · commission ' + fcfa(b.commission)}`}</span><br>
  <span>${esc(b.client_name || 'Client')} · <a href="tel:+237${esc(b.contact_phone || b.client_phone || '')}">${esc(fmtPhone(b.contact_phone || b.client_phone || ''))}</a></span>${b.message ? `<br><span class="note">« ${esc(b.message)} »</span>` : ''}${b.cancel_reason ? `<br><span class="note">Motif : ${esc(b.cancel_reason)}</span>` : ''}
  ${b.status === 'requested' && !ready ? '<br><span class="note warn">En attente du paiement du client : vous pourrez confirmer dès qu\'il aura payé.</span>' : ''}</div>
  <div class="act">${b.status === 'requested' ? `${ready ? `<button class="btn sm green" data-bs="confirmed" data-id="${esc(b.id)}">Confirmer</button>` : ''}<button class="btn sm red" data-decline="${esc(b.id)}">Refuser</button>`
   : b.status === 'confirmed' ? `<button class="btn sm" data-bs="completed" data-id="${esc(b.id)}">Séjour terminé</button><button class="btn sm grey" data-ocancel="${esc(b.id)}">Annuler</button>` : ''}${owner ? `<a class="btn sm ghost" href="#reclamer-${esc(b.id)}">Signaler</a>` : ''}</div></div>`;
};
function bindBookingActions(bs, again) {
  const byId = id => bs.find(b => b.id === id);
  $$('[data-bs]').forEach(b => b.onclick = async () => { b.disabled = true;
    try { await api.setBooking(b.dataset.id, b.dataset.bs); toast('Réservation ' + ST[b.dataset.bs].toLowerCase() + '.'); again(); } catch (e) { toast(friendly(e)); b.disabled = false; } });
  $$('[data-decline]').forEach(b => b.onclick = () => openCancel(byId(b.dataset.decline), 'declined', again));
  $$('[data-ocancel]').forEach(b => b.onclick = () => openCancel(byId(b.dataset.ocancel), 'cancelled', again));
}

// ---------- Formulaire d'annonce (créer / modifier) ----------
async function renderForm(id) {
  const box = $('#lform');
  if (!me) return goLogin();
  let l = {city: 'Douala', type: TYPES[0], mode: 'nuit', photos: [], amenities: []};
  if (id) { box.innerHTML = loading; try { l = await api.listing(id); } catch (e) { box.innerHTML = fail(e); return; }
    if (!l || (l.owner_id !== me.id && me.role !== 'admin')) { box.innerHTML = '<div class="empty">Annonce introuvable.</div>'; return; } }
  let keep = photos(l);
  box.innerHTML = `<p><a href="#espace">← Espace propriétaire</a></p><h1>${id ? 'Modifier l\'annonce' : 'Nouvelle annonce'}</h1>${id && l.status === 'published' && me.role !== 'admin' ? '<p class="note">Après modification, l\'annonce repasse en validation avant de réapparaître sur le site.</p>' : ''}
  <form class="form" id="lf">
    <div class="full"><label for="l-title">Titre de l'annonce</label><input id="l-title" required minlength="3" maxlength="100" placeholder="Ex. Studio meublé à Bastos" value="${esc(l.title || '')}"></div>
    <div><label for="l-city">Ville</label><select id="l-city">${CITIES.map(c => `<option ${c === l.city ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div><label for="l-area">Quartier</label><input id="l-area" required maxlength="60" placeholder="Ex. Bonapriso" value="${esc(l.area || '')}"></div>
    <div><label for="l-type">Type de bien</label><select id="l-type">${TYPES.map(t => `<option ${t === l.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div><label for="l-mode">Proposé</label><select id="l-mode">${[['nuit', 'À la nuit (séjour)'], ['mois', 'Au mois (location)'], ['vente', 'À la vente']].map(([k, v]) => `<option value="${k}" ${k === l.mode ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label for="l-price">Prix (FCFA)</label><input id="l-price" type="number" min="500" step="500" required inputmode="numeric" value="${esc(l.price || '')}"></div>
    <div><label for="l-gmax">Voyageurs maximum</label><input id="l-gmax" type="number" min="1" max="50" inputmode="numeric" placeholder="Ex. 2" value="${esc(l.max_guests || '')}"></div>
    <div><label for="l-beds">Nombre de chambres</label><input id="l-beds" type="number" min="0" max="50" inputmode="numeric" placeholder="0 pour un studio" value="${esc(l.bedrooms ?? '')}"></div>
    <div class="full"><label>Équipements</label><div class="amchk" id="l-amck">${AMEN.map(([k, n, r]) => `<label><input type="checkbox" value="${esc(n)}" ${(l.amenities || []).some(a => r.test(a)) ? 'checked' : ''}>${n}</label>`).join('')}</div></div>
    <div class="full"><label for="l-am">Autres équipements (séparés par des virgules)</label><input id="l-am" maxlength="300" placeholder="Ex. Balcon, Vue mer, Piscine" value="${esc((l.amenities || []).filter(a => !AMEN.some(([, , r]) => r.test(a))).join(', '))}"></div>
    <div class="full"><label for="l-desc">Description</label><textarea id="l-desc" maxlength="4000" placeholder="Pièces, équipements, accès, règles de la maison…">${esc(l.description || '')}</textarea></div>
    <div class="full"><label for="l-ph">Photos (8 maximum, la première sert de couverture)</label><input id="l-ph" type="file" accept="image/jpeg,image/png,image/webp" multiple><div class="prev" id="l-prev"></div></div>
    <div class="full"><p class="note">En publiant, vous confirmez être propriétaire du bien ou mandaté pour le louer ou le vendre. Les annonces trompeuses sont supprimées et le compte suspendu.</p><p class="err" id="l-e"></p><button class="btn green" id="l-save">${id ? 'Enregistrer' : 'Envoyer pour validation'}</button></div>
  </form>`;
  let files = [];
  const prev = () => { $('#l-prev').innerHTML = keep.map((u, i) => `<span class="pv"><img src="${esc(u)}" alt=""><button type="button" data-rm="${i}" aria-label="Retirer la photo">×</button></span>`).join('') + files.map(f => `<span class="note">${esc(f.name)}</span>`).join(' ');
    $$('[data-rm]').forEach(b => b.onclick = () => { keep.splice(+b.dataset.rm, 1); prev(); }); };
  prev();
  $('#l-ph').onchange = e => { files = [...e.target.files].filter(f => /^image\//.test(f.type)).slice(0, Math.max(0, 8 - keep.length)); prev(); };
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const btn = $('#l-save'), err = $('#l-e'); err.textContent = ''; btn.disabled = true; btn.textContent = 'Envoi en cours…';
    try {
      const up = []; for (let i = 0; i < files.length; i++) { btn.textContent = `Envoi des photos ${i + 1}/${files.length}…`; up.push(await api.upload(files[i], i)); }
      const data = {title: $('#l-title').value.trim(), city: $('#l-city').value, area: $('#l-area').value.trim(), type: $('#l-type').value, mode: $('#l-mode').value,
        price: Math.round(+$('#l-price').value), description: $('#l-desc').value.trim(), amenities: [...$$('#l-amck input:checked').map(c => c.value), ...$('#l-am').value.split(',').map(s => s.trim().slice(0, 40)).filter(Boolean)].slice(0, 20),
        max_guests: Math.min(50, Math.max(1, Math.round(+$('#l-gmax').value))) || null, bedrooms: $('#l-beds').value === '' ? null : Math.min(50, Math.max(0, Math.round(+$('#l-beds').value))), photos: [...keep, ...up].slice(0, 8)};
      await api.saveListing(data, id);
      toast(me.role === 'admin' ? 'Annonce enregistrée.' : 'Annonce envoyée : elle sera visible après validation.'); location.hash = 'espace';
    } catch (x) { err.textContent = friendly(x); btn.disabled = false; btn.textContent = id ? 'Enregistrer' : 'Envoyer pour validation'; }
  };
}

// ---------- Aide et réclamations ----------
const claimCard = c => `<a class="claim" href="#reclamation-${esc(c.id)}"><div><b>${esc(c.subject)}</b> ${badge(c.status)}${['high', 'urgent'].includes(c.priority) ? ` <span class="st prio-${esc(c.priority)}">${esc(PRIO[c.priority])}</span>` : ''}<br>
  <span class="note">${esc(c.reference)} · ${esc(CLAIM_CAT[c.category] || c.category)}${c.booking_ref ? ' · réservation ' + esc(c.booking_ref) : ''} · mis à jour ${esc(ago(c.updated_at))}</span>
  ${me && c.respondent_id === me.id ? '<br><span class="note warn">Cette réclamation vous concerne : vous pouvez répondre.</span>' : ''}${me && me.role === 'admin' ? `<br><span class="note">Par ${esc(c.author_name || '')} (${esc(ROLE[c.author_role] || '')})</span>` : ''}</div><span class="chev" aria-hidden="true">›</span></a>`;
async function renderAide() {
  const box = $('#aide-mine');
  applySettings();
  if (!me) { box.innerHTML = '<div class="helpline rv"><div><h3>Un problème avec une réservation ?</h3><p class="note" style="margin:0">Connectez-vous pour déposer une réclamation et suivre sa résolution.</p></div><a class="btn" href="#connexion" id="aide-login">Se connecter</a></div>';
    $('#aide-login').onclick = () => sessionStorage.setItem('kh-back', '#aide'); reveal(box); return; }
  box.innerHTML = loading;
  let cs; try { cs = await api.claims(); } catch (e) { box.innerHTML = fail(e); return; }
  if (me.role === 'admin') cs = cs.filter(c => c.author_id === me.id || c.respondent_id === me.id);
  box.innerHTML = `<div class="sechead"><h2>Mes réclamations</h2><a class="btn" href="#reclamer">+ Nouvelle réclamation</a></div>
    <div class="rows">${cs.length ? cs.map(claimCard).join('') : '<div class="empty"><h3>Aucune réclamation</h3><p>Tout va bien ! Si un problème survient, nous sommes là.</p></div>'}</div>`;
  reveal(box);
}
async function renderClaimForm(h) {
  const box = $('#cform');
  if (!me) return goLogin();
  box.innerHTML = loading;
  const bookingId = h.startsWith('reclamer-') ? h.slice(9) : '', listingId = h.startsWith('signaler-') ? h.slice(9) : '';
  let bs = [], lst = null;
  try {
    const [mine, theirs] = await Promise.all([api.myBookings(), me.role !== 'client' ? api.ownerBookings() : []]);
    bs = [...mine, ...theirs.filter(t => !mine.some(m => m.id === t.id))];
    if (listingId) lst = await api.listing(listingId);
  } catch (e) { box.innerHTML = fail(e); return; }
  const cat = listingId ? 'fraude' : bookingId ? 'logement' : '';
  box.innerHTML = `<p><a href="#aide">← Aide et réclamations</a></p><h1>${listingId ? 'Signaler une annonce' : 'Déposer une réclamation'}</h1>
  <p style="max-width:680px">Expliquez-nous ce qui s'est passé. Notre équipe vous répond sous 24 h et suit votre dossier jusqu'à sa résolution.${bookingId ? ' L\'autre partie (client ou propriétaire) pourra lire votre réclamation et y répondre.' : ''}</p>
  ${lst ? `<p class="note">Annonce : <b>${esc(lst.title)}</b> · ${esc(lst.city)}. Le propriétaire de l'annonce ne verra pas votre signalement.</p>` : ''}
  <form class="form rv" id="clf">
    <div><label for="cl-cat">Type de problème</label><select id="cl-cat" required><option value="">Choisir</option>${Object.entries(CLAIM_CAT).map(([k, v]) => `<option value="${k}" ${k === cat ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    ${listingId ? '' : `<div><label for="cl-b">Réservation concernée</label><select id="cl-b"><option value="">Aucune / autre sujet</option>${bs.map(b => `<option value="${esc(b.id)}" ${b.id === bookingId ? 'selected' : ''}>${esc(b.reference)} · ${esc(b.listing_title || '')}${b.kind === 'stay' ? ' · ' + esc(fd(b.check_in)) : ''}</option>`).join('')}</select></div>`}
    <div class="full"><label for="cl-s">Résumé en une phrase</label><input id="cl-s" required minlength="3" maxlength="120" placeholder="Ex. Pas d'eau chaude depuis mon arrivée"></div>
    <div class="full"><label for="cl-d">Ce qui s'est passé</label><textarea id="cl-d" required minlength="10" maxlength="4000" placeholder="Dates, ce que vous avez constaté, ce que vous attendez de nous (remboursement, intervention…)"></textarea></div>
    <div class="full"><label for="cl-ph">Photos (facultatif, 4 maximum)</label><input id="cl-ph" type="file" accept="image/jpeg,image/png,image/webp" multiple></div>
    <div class="full"><p class="note">En cas d'urgence pour votre sécurité, appelez d'abord la police (117) ou les pompiers (118).</p><p class="err" id="cl-e"></p><button class="btn">Envoyer la réclamation</button></div>
  </form>`;
  reveal(box);
  $('#clf').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('.btn'), err = $('#cl-e'); btn.disabled = true; err.textContent = '';
    try {
      const files = [...$('#cl-ph').files].filter(f => /^image\//.test(f.type)).slice(0, 4), ph = [];
      for (let i = 0; i < files.length; i++) { btn.textContent = `Envoi des photos ${i + 1}/${files.length}…`; ph.push(await api.upload(files[i], i)); }
      const c = await api.newClaim({category: $('#cl-cat').value, booking_id: ($('#cl-b') && $('#cl-b').value) || null, listing_id: listingId || null,
        subject: $('#cl-s').value.trim(), description: $('#cl-d').value.trim(), photos: ph});
      toast(`Réclamation ${c.reference} enregistrée. Nous revenons vers vous sous 24 h.`); navBadges();
      location.hash = 'reclamation-' + c.id;
    } catch (x) { err.textContent = friendly(x); btn.disabled = false; btn.textContent = 'Envoyer la réclamation'; }
  };
}
async function renderClaim(id) {
  const box = $('#claim');
  if (!me) return goLogin();
  box.innerHTML = loading;
  let c, ms; try { [c, ms] = await Promise.all([api.claim(id), api.claimMessages(id)]); } catch (e) { box.innerHTML = fail(e); return; }
  if (!c) { box.innerHTML = '<div class="empty"><h3>Réclamation introuvable</h3><a href="#aide">Retour</a></div>'; return; }
  const adm = me.role === 'admin', closed = ['resolved', 'rejected'].includes(c.status), mine = c.author_id === me.id;
  const stepI = {open: 0, in_progress: 1, waiting_user: 1, resolved: 2, rejected: 2}[c.status];
  const who = m => m.author_id === me.id ? 'Vous' : m.author_id === c.author_id ? (c.author_name || 'Auteur') : m.author_id === c.respondent_id ? (c.respondent_name || 'Autre partie') : 'Équipe Kambuyam';
  const team = m => m.author_id !== c.author_id && m.author_id !== c.respondent_id;
  box.innerHTML = `<p><a href="${adm ? '#admin' : '#aide'}">← ${adm ? 'Administration' : 'Mes réclamations'}</a></p>
  <div class="dhead"><div><h1>${esc(c.subject)}</h1><p class="loc">${esc(c.reference)} · ${esc(CLAIM_CAT[c.category] || c.category)} · ouverte le ${esc(fdt(c.created_at))}${c.booking_ref ? ' · réservation ' + esc(c.booking_ref) : ''}${c.listing_title ? ' · ' + esc(c.listing_title) : ''}</p></div><div>${badge(c.status)}</div></div>
  <ol class="track" style="--p:${stepI}">${['Reçue', 'En cours', c.status === 'rejected' ? 'Clôturée' : 'Résolue'].map((t, i) => `<li class="${i <= stepI ? 'on' : ''}"><i></i>${t}</li>`).join('')}</ol>
  ${c.status === 'waiting_user' && mine ? '<p class="helpline warn">L\'équipe attend votre réponse pour avancer : répondez ci-dessous.</p>' : ''}
  ${c.resolution ? `<div class="helpline good"><div><h3>Décision de l'équipe</h3><p style="margin:0;white-space:pre-line">${esc(c.resolution)}</p></div></div>` : ''}
  <div class="detail"><div>
    <div class="msg first"><span class="mwho">${esc(mine ? 'Vous' : c.author_name || 'Auteur')} · ${esc(fdt(c.created_at))}</span><p>${esc(c.description)}</p>${(c.photos || []).map(safeUrl).filter(Boolean).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Photo jointe" class="cph"></a>`).join('')}</div>
    <div id="thread">${ms.map(m => `<div class="msg ${m.author_id === me.id ? 'me' : ''} ${team(m) ? 'team' : ''} ${m.internal ? 'internal' : ''}"><span class="mwho">${esc(who(m))}${m.internal ? ' · note interne' : ''} · ${esc(fdt(m.created_at))}</span><p>${esc(m.body)}</p></div>`).join('')}</div>
    ${closed && !adm ? `<p class="note">Cette réclamation est clôturée. Besoin d'aide à nouveau ? <a href="#reclamer">Déposez une nouvelle réclamation</a>.</p>` : `<form id="mf" class="stack reply"><label for="m-b">Votre message</label><textarea id="m-b" required maxlength="2000" placeholder="Écrivez votre réponse…"></textarea>
      ${adm ? '<label class="amchk1"><input type="checkbox" id="m-int"> Note interne (invisible pour le client et le propriétaire)</label>' : ''}<p class="err" id="m-e"></p><div class="btnrow"><button class="btn">Envoyer</button>${mine && !closed ? '<button type="button" class="btn ghost" id="c-ok">Mon problème est réglé</button>' : ''}</div></form>`}
  </div><aside class="box">
    <h3>Infos</h3><p class="note">Priorité : <b>${esc(PRIO[c.priority])}</b><br>Dernière mise à jour : ${esc(ago(c.updated_at))}${c.resolved_at ? '<br>Clôturée le ' + esc(fdt(c.resolved_at)) : ''}</p>
    ${adm ? `<p class="note">Auteur : ${esc(c.author_name || '')} · ${esc(ROLE[c.author_role] || '')}${c.author_phone ? ` · <a href="tel:+237${esc(c.author_phone)}">${esc(fmtPhone(c.author_phone))}</a>` : ''}${c.respondent_name ? '<br>Autre partie : ' + esc(c.respondent_name) : ''}</p>
    <form id="af2" class="stack"><div><label for="a-st">Statut</label><select id="a-st">${['open', 'in_progress', 'waiting_user', 'resolved', 'rejected'].map(s => `<option value="${s}" ${s === c.status ? 'selected' : ''}>${esc(s === 'waiting_user' ? 'En attente de l\'utilisateur' : s === 'rejected' ? 'Clôturée sans suite' : ST[s])}</option>`).join('')}</select></div>
    <div><label for="a-pr">Priorité</label><select id="a-pr">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${k === c.priority ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label for="a-res">Décision (visible par les deux parties)</label><textarea id="a-res" maxlength="2000" placeholder="Ex. Remboursement de 35 000 FCFA accordé">${esc(c.resolution || '')}</textarea></div>
    <p class="err" id="a-e2"></p><button class="btn">Enregistrer</button></form>` : `<p class="note">Notre équipe vous répond ici. Vous pouvez aussi nous joindre${SET.support_whatsapp ? ` sur <a href="https://wa.me/237${esc(SET.support_whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>` : ''} en donnant la référence <b>${esc(c.reference)}</b>.</p>`}
  </aside></div>`;
  if (!RM) $$('#thread .msg').forEach((m, i) => m.style.setProperty('--i', i));
  if ($('#mf')) $('#mf').onsubmit = async e => { e.preventDefault(); const btn = e.target.querySelector('.btn'); btn.disabled = true;
    try { await api.sendClaimMessage(c.id, $('#m-b').value.trim(), $('#m-int') && $('#m-int').checked); renderClaim(id); } catch (x) { $('#m-e').textContent = friendly(x); btn.disabled = false; } };
  if ($('#c-ok')) $('#c-ok').onclick = async () => { try { await api.setClaim(c.id, {status: 'resolved'}); toast('Merci ! Réclamation clôturée.'); renderClaim(id); } catch (x) { toast(friendly(x)); } };
  if ($('#af2')) $('#af2').onsubmit = async e => { e.preventDefault();
    try { await api.setClaim(c.id, {status: $('#a-st').value, priority: $('#a-pr').value, resolution: $('#a-res').value.trim()}); toast('Réclamation mise à jour.'); navBadges(); renderClaim(id); } catch (x) { $('#a-e2').textContent = friendly(x); } };
}

// ---------- Administration ----------
let adminTab = 'pending', claimFilter = 'todo';
function csv(rows, name) {
  const cell = v => { const s = String(v ?? ''); return /[";\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(['﻿' + rows.map(r => r.map(cell).join(';')).join('\n')], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function renderAdmin() {
  const box = $('#admin');
  if (!me) return goLogin();
  if (me.role !== 'admin') { box.innerHTML = '<div class="empty">Accès réservé à l\'équipe Kambuyam.</div>'; return; }
  if (!box.querySelector('.dash')) box.innerHTML = loading;
  let ls, bs, us, cs; try { [ls, bs, us, cs] = await Promise.all([api.adminListings(), api.adminBookings(), api.users(), api.claims()]); } catch (e) { box.innerHTML = fail(e); return; }
  const user = id => us.find(u => u.id === id) || {};
  const conf = bs.filter(b => ['confirmed', 'completed'].includes(b.status)), pend = ls.filter(l => l.status === 'pending');
  const openC = cs.filter(c => !['resolved', 'rejected'].includes(c.status));
  const kept = bs.filter(b => b.payout_status !== 'none' || (['confirmed', 'completed'].includes(b.status) && ['paid', 'simulated'].includes(b.payment_status)));
  const toPay = bs.filter(b => b.payout_status === 'due'), toRefund = bs.filter(b => b.payment_status === 'refund_pending');
  const tabs = [['pending', `À valider (${pend.length})`], ['claims', `Réclamations (${openC.length})`], ['bookings', 'Réservations'], ['finance', `Finances${toPay.length + toRefund.length ? ` (${toPay.length + toRefund.length})` : ''}`], ['listings', 'Annonces'], ['users', 'Utilisateurs'], ['reviews', 'Avis'], ['messages', 'Messages'], ['settings', 'Réglages'], ['journal', 'Journal']];
  const lrow = l => `<div class="item"><div class="ph">${pic(l)}</div><div><b>${esc(l.title)}</b> ${badge(l.status)}${l.featured ? ' <span class="st">À la une</span>' : ''}<br><span class="note">${esc(l.type)} · ${esc(l.city)}, ${esc(l.area)} · ${fcfa(l.price)} ${UNIT[l.mode]}</span><br><span class="note">Par ${esc(l.owner ? l.owner.full_name : '')} · ${esc(l.owner ? fmtPhone(l.owner.phone) : '')}</span></div>
    <div class="act"><a class="btn sm ghost" href="#annonce-${esc(l.id)}">Voir</a>${l.status !== 'published' ? `<button class="btn sm green" data-ls="published" data-id="${esc(l.id)}">Publier</button>` : `<button class="btn sm" data-feat="${l.featured ? 0 : 1}" data-id="${esc(l.id)}">${l.featured ? 'Retirer de la une' : 'Mettre à la une'}</button>`}${l.status === 'pending' ? `<button class="btn sm red" data-reject="${esc(l.id)}">Refuser</button>` : ''}${l.status === 'published' ? `<button class="btn sm grey" data-ls="archived" data-id="${esc(l.id)}">Retirer</button>` : ''}</div></div>`;
  let content = '';
  if (adminTab === 'pending') content = pend.length ? `<p class="note">Vérifiez les photos, le prix et le numéro du propriétaire (appelez-le en cas de doute) avant de publier.</p>${pend.map(lrow).join('')}` : '<div class="empty">Aucune annonce en attente. 👍</div>';
  else if (adminTab === 'listings') content = ls.map(lrow).join('');
  else if (adminTab === 'bookings') content = `<div class="sechead"><span class="note">${plural(bs.length, 'réservation')}</span><button class="btn sm ghost" id="exp">Exporter (Excel / CSV)</button></div>` + (bs.length ? bs.map(bookingRow('admin')).join('') : '<div class="empty">Aucune réservation.</div>');
  else if (adminTab === 'claims') {
    const f = {todo: c => !['resolved', 'rejected'].includes(c.status), open: c => c.status === 'open', waiting_user: c => c.status === 'waiting_user', closed: c => ['resolved', 'rejected'].includes(c.status), all: () => true}[claimFilter];
    const order = {urgent: 0, high: 1, normal: 2, low: 3}, list = cs.filter(f).sort((a, b) => order[a.priority] - order[b.priority] || new Date(a.updated_at) - new Date(b.updated_at));
    const late = cs.filter(c => c.status === 'open' && Date.now() - new Date(c.created_at) > 864e5).length;
    content = `<div class="seg sm">${[['todo', 'À traiter'], ['open', 'Nouvelles'], ['waiting_user', 'En attente utilisateur'], ['closed', 'Clôturées'], ['all', 'Toutes']].map(([k, v]) => `<button data-cf="${k}" aria-pressed="${k === claimFilter}">${v}</button>`).join('')}</div>
      ${late ? `<p class="helpline warn">${plural(late, 'réclamation')} sans réponse depuis plus de 24 h.</p>` : ''}${list.length ? list.map(claimCard).join('') : '<div class="empty">Rien ici. 👍</div>'}`;
  } else if (adminTab === 'finance') {
    const cashed = bs.filter(b => ['paid', 'simulated', 'refund_pending', 'refunded'].includes(b.payment_status));
    content = `<div class="kpis">${kpi(cashed.reduce((s, b) => s + b.total, 0), 'encaissé', 'fcfa')}${kpi(kept.reduce((s, b) => s + b.commission, 0), 'commissions Kambuyam', 'fcfa')}${kpi(toPay.reduce((s, b) => s + net(b), 0), 'à reverser aux propriétaires', 'fcfa')}${kpi(toRefund.reduce((s, b) => s + b.refund_amount, 0), 'à rembourser aux clients', 'fcfa')}</div>
      <p class="note">Les versements et remboursements se font depuis votre compte chez l'agrégateur de paiement (ou à la main par mobile money), puis vous les marquez ici comme faits.</p>
      <h3>À reverser aux propriétaires</h3>${toPay.length ? toPay.map(b => { const o = user(b.owner_id); return `<div class="item noimg"><div><b>${esc(b.listing_title)}</b> · ${esc(b.reference)}<br><span class="note">${esc(o.full_name || '')} · ${o.payout_phone ? esc((OPS[o.payout_method] || {}).n || '') + ' ' + esc(fmtPhone(o.payout_phone)) : '<span class="warn">numéro de versement manquant</span>'}</span></div><div class="act"><b>${fcfa(net(b))}</b><button class="btn sm green" data-payout="${esc(b.id)}">Marquer comme versé</button></div></div>`; }).join('') : '<p class="note">Rien à reverser.</p>'}
      <h3>À rembourser aux clients</h3>${toRefund.length ? toRefund.map(b => `<div class="item noimg"><div><b>${esc(b.listing_title)}</b> · ${esc(b.reference)} · ${badge(b.status)}<br><span class="note">${esc(b.client_name || '')} · ${esc((OPS[b.payment_method] || {}).n || '')} ${esc(fmtPhone(b.contact_phone))}</span></div><div class="act"><b>${fcfa(b.refund_amount)}</b><button class="btn sm green" data-refund="${esc(b.id)}">Marquer comme remboursé</button></div></div>`).join('') : '<p class="note">Rien à rembourser.</p>'}`;
  } else if (adminTab === 'users') content = us.map(u => `<div class="item noimg"><div><b>${esc(u.full_name || '(sans nom)')}</b> · ${esc(fmtPhone(u.phone))} ${u.status === 'suspended' ? '<span class="st rejected">Suspendu</span>' : ''}<br><span class="note">Inscrit le ${fd(String(u.created_at).slice(0, 10))}${u.payout_phone ? ' · versements : ' + esc((OPS[u.payout_method] || {}).n || '') + ' ' + esc(fmtPhone(u.payout_phone)) : ''}</span></div><div class="act"><label class="note" for="r-${esc(u.id)}">Rôle</label><select id="r-${esc(u.id)}" data-role="${esc(u.id)}" style="width:auto">${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${v}</option>`).join('')}</select>${u.id !== me.id ? `<button class="btn sm ${u.status === 'suspended' ? 'green' : 'grey'}" data-susp="${esc(u.id)}" data-to="${u.status === 'suspended' ? 'active' : 'suspended'}">${u.status === 'suspended' ? 'Réactiver' : 'Suspendre'}</button>` : ''}</div></div>`).join('');
  else if (adminTab === 'reviews') { const rv = await api.allReviews().catch(() => []); const lt = id => (ls.find(l => l.id === id) || {}).title || '';
    content = rv.length ? rv.map(r => `<div class="item noimg"><div><b>${'★'.repeat(r.rating)}</b> · ${esc(lt(r.listing_id))} ${r.hidden ? '<span class="st archived">Masqué</span>' : ''}<br><span>${esc(r.comment)}</span><br><span class="note">${esc(user(r.author_id).full_name || '')} · ${fd(String(r.created_at).slice(0, 10))}</span></div><div class="act"><button class="btn sm grey" data-hide="${esc(r.id)}" data-to="${r.hidden ? 0 : 1}">${r.hidden ? 'Réafficher' : 'Masquer'}</button></div></div>`).join('') : '<div class="empty">Aucun avis pour le moment.</div>'; }
  else if (adminTab === 'messages') { const ms = await api.contacts().catch(() => []);
    content = ms.length ? ms.map(m => `<div class="item noimg"><div><b>${esc(m.name)}</b> · ${esc(m.contact)} ${m.status === 'new' ? '<span class="st pending">Nouveau</span>' : ''}<br><span style="white-space:pre-line">${esc(m.message)}</span><br><span class="note">${esc(fdt(m.created_at))}</span></div><div class="act">${m.status === 'new' ? `<button class="btn sm green" data-done="${esc(m.id)}">Traité</button>` : ''}</div></div>`).join('') : '<div class="empty">Aucun message.</div>'; }
  else if (adminTab === 'settings') content = `<form id="sf" class="form auth" style="max-width:760px;margin:0">
      <div class="full"><h3 style="margin:0">Contact affiché sur le site</h3></div>
      <div><label for="s-wa">WhatsApp (9 chiffres)</label><input id="s-wa" type="tel" placeholder="6XX XX XX XX" value="${esc(SET.support_whatsapp)}"></div>
      <div><label for="s-ph">Téléphone</label><input id="s-ph" type="tel" placeholder="6XX XX XX XX" value="${esc(SET.support_phone)}"></div>
      <div class="full"><label for="s-em">E-mail</label><input id="s-em" type="email" maxlength="120" value="${esc(SET.support_email)}"></div>
      <div class="full"><h3 style="margin:8px 0 0">Règles commerciales</h3></div>
      <div><label for="s-co">Commission Kambuyam (%)</label><input id="s-co" type="number" min="0" max="50" step="0.5" value="${Math.round(SET.commission_rate * 1000) / 10}"></div>
      <div><label for="s-fc">Annulation gratuite jusqu'à (jours avant l'arrivée)</label><input id="s-fc" type="number" min="0" max="30" value="${SET.free_cancel_days}"></div>
      <div class="full"><label for="s-pm">Paiements</label><select id="s-pm" ${REAL ? '' : 'disabled'}><option value="simulation" ${SET.payment_mode !== 'live' ? 'selected' : ''}>Simulation (aucun débit réel)</option><option value="live" ${SET.payment_mode === 'live' ? 'selected' : ''}>Réels (Orange Money / MTN MoMo via la fonction « pay »)</option></select>
      <p class="note">${REAL ? 'Passez en « Réels » seulement après avoir installé la fonction de paiement et fait un test avec un petit montant (voir le guide).' : 'Indisponible en démonstration.'}</p></div>
      <div class="full"><p class="err" id="s-e"></p><button class="btn">Enregistrer les réglages</button></div></form>`;
  else if (adminTab === 'journal') { const au = await api.audit().catch(() => []); const lab = {listings: 'Annonce', bookings: 'Réservation', claims: 'Réclamation', profiles: 'Compte', payments: 'Paiement'};
    content = au.length ? `<div class="log">${au.map(a => `<div><span class="note">${esc(fdt(a.at))}</span> <b>${esc(lab[a.entity] || a.entity)}</b> ${esc(a.detail.reference || a.detail.title || '')} → ${esc(ST[a.detail.status] || a.detail.status || a.detail.role || '')}${a.detail.payment ? ' · ' + esc(PST[a.detail.payment] || a.detail.payment) : ''}${a.detail.payout && a.detail.payout !== 'none' ? ' · reversement ' + esc(a.detail.payout === 'paid' ? 'fait' : 'à faire') : ''} <span class="note">par ${esc(a.actor_id ? user(a.actor_id).full_name || 'utilisateur' : 'système')}</span></div>`).join('')}</div>` : '<div class="empty">Journal vide.</div>'; }
  box.innerHTML = `<div class="dash"><h1>Administration</h1>
  <div class="kpis">${kpi(ls.filter(l => l.status === 'published').length, 'annonces en ligne')}${kpi(pend.length, 'à valider')}${kpi(openC.length, 'réclamations ouvertes')}${kpi(bs.filter(b => b.status === 'requested').length, 'demandes en attente')}${kpi(conf.length, 'réservations confirmées')}${kpi(kept.reduce((s, b) => s + b.commission, 0), 'commissions', 'fcfa')}${kpi(us.length, 'utilisateurs')}</div>
  <div><div class="seg tabsbar" role="tablist">${tabs.map(([k, v]) => `<button role="tab" data-tab="${k}" aria-pressed="${k === adminTab}">${v}</button>`).join('')}</div><div class="rows" id="admin-c">${content}</div></div></div>`;
  reveal(box); countUp(box);
  const act = (fn, msg) => async e => { const b = e.currentTarget; b.disabled = true; try { await fn(b); if (msg) toast(msg); navBadges(); renderAdmin(); } catch (x) { toast(friendly(x)); b.disabled = false; } };
  $$('[data-tab]').forEach(b => b.onclick = () => { adminTab = b.dataset.tab; renderAdmin(); });
  $$('[data-cf]').forEach(b => b.onclick = () => { claimFilter = b.dataset.cf; renderAdmin(); });
  $$('[data-ls]').forEach(b => b.onclick = act(b => api.setListing(b.dataset.id, {status: b.dataset.ls, reject_reason: ''}), 'Annonce mise à jour.'));
  $$('[data-feat]').forEach(b => b.onclick = act(b => api.setListing(b.dataset.id, {featured: b.dataset.feat === '1'})));
  $$('[data-reject]').forEach(b => b.onclick = () => {
    body.innerHTML = shell(-1, 'Refuser l\'annonce', `<form id="rj" class="stack"><div><label for="rj-w">Motif (le propriétaire le verra)</label><textarea id="rj-w" required maxlength="300" placeholder="Ex. Photos floues, prix incohérent, adresse imprécise"></textarea></div><button class="btn red">Refuser l'annonce</button></form>`);
    dlg.showModal();
    $('#rj').onsubmit = async e => { e.preventDefault(); try { await api.setListing(b.dataset.reject, {status: 'rejected', reject_reason: $('#rj-w').value.trim()}); dlg.close(); toast('Annonce refusée.'); navBadges(); renderAdmin(); } catch (x) { toast(friendly(x)); } };
  });
  $$('[data-role]').forEach(s => s.onchange = async () => { try { await api.setUser(s.dataset.role, {role: s.value}); toast('Rôle mis à jour.'); } catch (e) { toast(friendly(e)); renderAdmin(); } });
  $$('[data-susp]').forEach(b => b.onclick = act(b => api.setUser(b.dataset.susp, {status: b.dataset.to}), 'Compte mis à jour.'));
  $$('[data-payout]').forEach(b => b.onclick = act(b => api.adminBooking(b.dataset.payout, {payout_status: 'paid'}), 'Versement enregistré.'));
  $$('[data-refund]').forEach(b => b.onclick = act(b => api.adminBooking(b.dataset.refund, {payment_status: 'refunded'}), 'Remboursement enregistré.'));
  $$('[data-hide]').forEach(b => b.onclick = act(b => api.setReview(b.dataset.hide, {hidden: b.dataset.to === '1'}), 'Avis mis à jour.'));
  $$('[data-done]').forEach(b => b.onclick = act(b => api.setContact(b.dataset.done, 'done')));
  if ($('#exp')) $('#exp').onclick = () => csv([['Référence', 'Annonce', 'Ville', 'Client', 'Téléphone', 'Arrivée', 'Départ', 'Nuits', 'Total', 'Commission', 'Remboursé', 'Statut', 'Paiement', 'Reversement', 'Créée le'],
    ...bs.map(b => [b.reference, b.listing_title, b.city, b.client_name, b.contact_phone, b.check_in, b.check_out, b.nights, b.total, b.commission, b.refund_amount, ST[b.status], PST[b.payment_status], b.payout_status, String(b.created_at).slice(0, 10)])], `kambuyam-reservations-${iso(new Date())}.csv`);
  if ($('#sf')) $('#sf').onsubmit = async e => { e.preventDefault();
    const wa = cleanPhone($('#s-wa').value), ph = cleanPhone($('#s-ph').value);
    if ((wa && !phoneOk(wa)) || (ph && !phoneOk(ph))) return $('#s-e').textContent = 'Numéros : 9 chiffres commençant par 6.';
    const p = {support_whatsapp: wa, support_phone: ph, support_email: $('#s-em').value.trim(), commission_rate: Math.min(50, Math.max(0, +$('#s-co').value || 0)) / 100, free_cancel_days: Math.min(30, Math.max(0, Math.round(+$('#s-fc').value || 0))), updated_at: new Date().toISOString()};
    if (REAL) p.payment_mode = $('#s-pm').value;
    try { await api.saveSettings(p); applySettings(); toast('Réglages enregistrés.'); } catch (x) { $('#s-e').textContent = friendly(x); } };
  bindBookingActions(bs, renderAdmin);
}

// ---------- Page propriétaires, contact, réglages publics ----------
function renderOwnerCta() {
  $('#owner-cta').innerHTML = !me ? '<p><a class="btn green" href="#connexion" id="cta-owner">Créer mon compte propriétaire</a> <a class="btn ghost" href="#connexion">J\'ai déjà un compte</a></p>'
    : `<p><a class="btn green" href="${me.role === 'client' ? '#espace' : '#nouvelle-annonce'}">${me.role === 'client' ? 'Activer mon espace propriétaire' : 'Publier une annonce'}</a></p>`;
  if ($('#cta-owner')) $('#cta-owner').addEventListener('click', () => authMode = 'owner');
}
function bars() { const r = +$('#c-rent').value || 0, k = r * (SET.commission_rate || .03), mx = Math.max(r, 1);
  $('#bars').innerHTML = `<div><span>Agence classique</span><b style="width:${r / mx * 60}%"></b><em>${fcfa(r)}</em></div><div><span>Kambuyam Home</span><b class="g" style="width:${Math.max(k / mx * 60, 1)}%"></b><em>${fcfa(k)}</em></div>`; }
$('#c-rent').addEventListener('input', bars); bars();
$('#ct').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('.btn'), msg = $('#ct-msg');
  if ($('#c-web').value) { f.reset(); msg.textContent = 'Merci ! Message envoyé.'; return; }   // piège à robots
  btn.disabled = true; msg.textContent = '';
  try { await api.contact({name: $('#c-name').value.trim(), contact: $('#c-tel').value.trim(), message: $('#c-msg').value.trim()}); f.reset(); msg.textContent = 'Merci ! Message envoyé, nous vous répondons rapidement.'; }
  catch (x) { msg.textContent = friendly(x); }
  btn.disabled = false;
});
function applySettings() {
  const wa = SET.support_whatsapp, w = $('#wa');
  w.hidden = !wa; if (wa) w.href = `https://wa.me/237${wa}?text=${encodeURIComponent('Bonjour Kambuyam Home, ')}`;
  $$('.sup-wa').forEach(a => { a.hidden = !wa; if (wa) a.href = w.href; });
  $$('.sup-ph').forEach(a => { a.hidden = !SET.support_phone; a.href = 'tel:+237' + SET.support_phone; a.textContent = '+237 ' + fmtPhone(SET.support_phone); });
  $$('.sup-em').forEach(a => { a.hidden = !SET.support_email; a.href = 'mailto:' + SET.support_email; a.textContent = SET.support_email; });
  $$('.k-rate').forEach(s => s.textContent = String(Math.round(SET.commission_rate * 1000) / 10).replace('.', ',') + ' %');
  $$('.k-days').forEach(s => s.textContent = plural(SET.free_cancel_days, 'jour'));
  bars();
}

// ---------- Navigation ----------
function menu(open) {
  $('header').classList.toggle('open', open);
  $('#burger').setAttribute('aria-expanded', open);
  $('#burger').setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
}
$('#burger').addEventListener('click', () => menu(!$('header').classList.contains('open')));
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
document.addEventListener('click', e => { if (!e.target.closest('header')) menu(false); });
const TITLES = {accueil: 'Location et séjours au Cameroun', annonces: 'Annonces', proprietaires: 'Publier un bien', connexion: 'Connexion', compte: 'Mon compte', espace: 'Espace propriétaire',
  'annonce-form': 'Annonce', admin: 'Administration', contact: 'Contact', aide: 'Aide et réclamations', 'reclamation-form': 'Réclamation', reclamation: 'Réclamation', cgu: 'Conditions d\'utilisation', confidentialite: 'Confidentialité'};
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'accueil';
  let v = h.startsWith('annonce-') ? 'annonce' : h.startsWith('modifier-') || h === 'nouvelle-annonce' ? 'annonce-form'
    : h === 'reclamer' || h.startsWith('reclamer-') || h.startsWith('signaler-') ? 'reclamation-form' : h.startsWith('reclamation-') ? 'reclamation' : h;
  if (!$('#v-' + v)) v = 'accueil';
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  const navKey = {annonce: 'annonces', 'annonce-form': 'espace', 'reclamation-form': 'aide', reclamation: 'aide', contact: 'aide'}[v] || v;
  $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + navKey));
  document.title = (TITLES[v] || 'Kambuyam Home') + ' · Kambuyam Home';
  if (dlg.open) dlg.close();
  menu(false); closeCal();
  window.scrollTo(0, 0);
  ({accueil: renderFeat, annonces: renderList, annonce: () => renderDetail(h.slice(8)), connexion: renderAuth, compte: renderCompte, espace: renderEspace,
    'annonce-form': () => renderForm(h.startsWith('modifier-') ? h.slice(9) : null), admin: renderAdmin, proprietaires: renderOwnerCta,
    aide: renderAide, 'reclamation-form': () => renderClaimForm(h), reclamation: () => renderClaim(h.slice(12))}[v] || (() => {}))();
  reveal($('#v-' + v));
}
addEventListener('hashchange', route);
$$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.faq details').forEach(x => x !== d && (x.open = false)); }));

{
  let first = true;
  api.settings().then(applySettings).catch(() => {});
  sb.auth.onAuthStateChange((ev, session) => {
    setTimeout(async () => {   // hors du callback (recommandé par Supabase)
      await loadMe(session); renderNav();
      if (me && me.status === 'suspended') toast('Votre compte est suspendu. Contactez Kambuyam pour en savoir plus.');
      if (ev === 'PASSWORD_RECOVERY') { authMode = 'reset'; location.hash = 'connexion'; route(); return; }
      if (ev === 'SIGNED_IN' && location.hash === '#connexion') { const back = sessionStorage.getItem('kh-back'); sessionStorage.removeItem('kh-back'); location.hash = back && back !== '#connexion' ? back.slice(1) : (me && me.role === 'admin' ? 'admin' : me && me.role === 'owner' ? 'espace' : 'compte'); return; }
      if (ev === 'SIGNED_OUT') { cache = null; adminTab = 'pending'; }
      if (first || ev === 'SIGNED_OUT') { first = false; route(); }
    }, 0);
  });
}
}
