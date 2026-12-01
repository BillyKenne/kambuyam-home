// Kambuyam Home : base de données de démonstration, dans le navigateur.
// Utilisée tant que config.js est vide. Elle imite Supabase (comptes, annonces, réservations, paiements simulés,
// avis, réclamations…) avec les mêmes règles que la vraie base (supabase/schema.sql), et garde les données
// dans le navigateur du visiteur uniquement (localStorage). Rien n'est envoyé.
window.khDemoClient = function (seedListings) {
  'use strict';
  const KEY = 'kh-demo-db-v4';
  const now = () => new Date().toISOString();
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const days = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
  const ref = p => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const ADMIN = 'demo-admin', OWNER = 'demo-proprio', CLIENT = 'demo-client';
  function fresh() {
    return {
      users: [
        {id: ADMIN, email: 'admin@demo.cm', password: 'demo1234'},
        {id: OWNER, email: 'proprio@demo.cm', password: 'demo1234'},
        {id: CLIENT, email: 'client@demo.cm', password: 'demo1234'}],
      profiles: [
        {id: ADMIN, full_name: 'Équipe Kambuyam', phone: '699000000', role: 'admin', status: 'active', payout_method: null, payout_phone: '', created_at: now()},
        {id: OWNER, full_name: 'Paul Propriétaire', phone: '677000000', role: 'owner', status: 'active', payout_method: 'mtn_momo', payout_phone: '677000000', created_at: now()},
        {id: CLIENT, full_name: 'Awa Cliente', phone: '655000000', role: 'client', status: 'active', payout_method: null, payout_phone: '', created_at: now()}],
      listings: seedListings.map((l, i) => ({amenities: [], photos: [], featured: false, description: '', reject_reason: '', ...l,
        owner_id: l.partner ? ADMIN : OWNER, status: 'published', created_at: new Date(Date.now() - (100 - i) * 6e4).toISOString()})),
      bookings: [], payments: [], reviews: [], claims: [], claim_messages: [], contact_messages: [], audit_log: [],
      app_settings: [{id: true, commission_rate: 0.03, payment_mode: 'simulation', free_cancel_days: 2, support_phone: '', support_whatsapp: '', support_email: ''}],
      session: null
    };
  }
  let db; try { db = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { db = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { throw new Error('Mémoire du navigateur pleine : retirez des photos de démonstration.'); } };
  const subs = [];
  const emit = ev => subs.forEach(f => f(ev, db.session));
  const deny = m => { throw new Error(m || 'row-level security'); };
  const meId = () => db.session && db.session.user.id;
  const prof = id => db.profiles.find(p => p.id === (id || meId())) || {};
  const isAdmin = () => prof().role === 'admin' && prof().status === 'active';
  const active = () => prof().status === 'active';
  const S = () => db.app_settings[0];
  const listing = id => db.listings.find(l => l.id === id);
  const booking = id => db.bookings.find(b => b.id === id);
  const overlap = (a1, b1, a2, b2) => a1 < b2 && b1 > a2;
  const taken = id => db.bookings.filter(b => b.listing_id === id && b.kind === 'stay' && ['confirmed', 'completed'].includes(b.status));
  const paid = b => ['paid', 'simulated'].includes(b.payment_status);
  const audit = (entity, r, detail) => db.audit_log.unshift({id: db.audit_log.length + 1, at: now(), actor_id: meId(), entity, entity_id: r.id, action: 'update', detail});
  const canSeeClaim = c => c && (c.author_id === meId() || c.respondent_id === meId() || isAdmin());

  // Ce que chaque compte a le droit de voir (mêmes règles que la vraie base).
  function visible(t, r) {
    const me = meId();
    switch (t) {
      case 'listings': return r.status === 'published' || r.owner_id === me || isAdmin();
      case 'bookings': case 'booking_details': { const l = listing(r.listing_id) || {}; return r.client_id === me || l.owner_id === me || isAdmin(); }
      case 'profiles': return r.id === me || isAdmin()
        || db.bookings.some(b => b.client_id === r.id && (listing(b.listing_id) || {}).owner_id === me)
        || db.bookings.some(b => b.client_id === me && (listing(b.listing_id) || {}).owner_id === r.id && ['confirmed', 'completed'].includes(b.status));
      case 'claims': case 'claim_details': return canSeeClaim(r);
      case 'claim_messages': return canSeeClaim(db.claims.find(c => c.id === r.claim_id)) && (!r.internal || isAdmin());
      case 'reviews': return !r.hidden || r.author_id === me || isAdmin();
      case 'app_settings': return true;
      case 'payments': case 'contact_messages': case 'audit_log': return isAdmin();
    }
    return false;
  }
  const pick = (id, ...k) => { if (!visible('profiles', prof(id))) return {}; const p = prof(id); return Object.fromEntries(k.map(x => [x, p[x]])); };
  function details(t, r) {
    if (t === 'booking_details') {
      const l = listing(r.listing_id) || {}, c = pick(r.client_id, 'full_name', 'phone'), o = pick(l.owner_id, 'full_name', 'phone');
      return {...r, listing_title: l.title, city: l.city, area: l.area, owner_id: l.owner_id, mode: l.mode, listing_price: l.price, cover: (l.photos || [])[0],
        client_name: c.full_name, client_phone: c.phone, owner_name: o.full_name, owner_phone: o.phone, reviewed: db.reviews.some(x => x.booking_id === r.id)};
    }
    if (t === 'claim_details') {
      const a = pick(r.author_id, 'full_name', 'phone', 'role'), b = booking(r.booking_id) || {}, l = listing(r.listing_id) || {};
      return {...r, author_name: a.full_name, author_phone: a.phone, author_role: a.role, respondent_name: pick(r.respondent_id, 'full_name').full_name, booking_ref: b.reference, listing_title: l.title};
    }
    return r;
  }

  function insert(t, row) {
    const me = meId();
    if (t === 'contact_messages') {
      if (db.contact_messages.filter(m => Date.now() - new Date(m.created_at) < 6e5).length >= 20) deny('Trop de messages en ce moment. Réessayez dans quelques minutes.');
      const r = {id: uid(), name: row.name, contact: row.contact, message: row.message, status: 'new', created_at: now()};
      if (!(r.name.length >= 2 && r.contact.length >= 3 && r.message.length >= 5)) deny('Message incomplet');
      db.contact_messages.unshift(r); return r;
    }
    if (!me) deny();
    if (!active()) deny('Compte suspendu : contactez Kambuyam');
    if (t === 'listings') {
      if (!['owner', 'admin'].includes(prof().role)) deny();
      const r = {id: uid(), amenities: [], photos: [], description: '', featured: false, reject_reason: '', ...row, owner_id: me, created_at: now()};
      if (!isAdmin()) Object.assign(r, {status: 'pending', featured: false, partner: null}); else r.status = row.status || 'published';
      db.listings.push(r); return r;
    }
    if (t === 'bookings') {
      const l = listing(row.listing_id);
      if (!l || l.status !== 'published') deny('Annonce non disponible');
      if (l.owner_id === me) deny('Vous ne pouvez pas réserver votre propre annonce');
      if (db.bookings.filter(b => b.client_id === me && Date.now() - new Date(b.created_at) < 864e5).length >= 10) deny('Trop de demandes aujourd\'hui. Réessayez demain ou contactez-nous.');
      if (!/^6\d{8}$/.test(row.contact_phone || '')) deny('Téléphone : 9 chiffres commençant par 6');
      if (row.check_in < today()) deny('Date passée');
      const r = {id: uid(), reference: ref('KBY'), guests: 1, message: '', ...row, client_id: me, status: 'requested', created_at: now(), updated_at: now(),
        payment_status: 'unpaid', payout_status: 'none', refund_amount: 0, cancel_reason: '', payment_method: row.payment_method || null};
      if (l.mode === 'nuit') {
        const n = days(r.check_in, r.check_out);
        if (!(n > 0)) deny('Dates invalides');
        if (n > 90) deny('Séjour de 90 nuits maximum (pour plus, louez au mois)');
        if (l.max_guests && r.guests > l.max_guests) deny('Trop de voyageurs pour ce logement');
        if (taken(l.id).some(b => overlap(r.check_in, r.check_out, b.check_in, b.check_out))) deny('Ces dates ne sont plus disponibles');
        Object.assign(r, {kind: 'stay', nights: n, total: l.price * n});
      } else Object.assign(r, {kind: 'visit', check_out: null, nights: 0, total: 0});
      r.commission = Math.round(r.total * S().commission_rate);
      db.bookings.push(r); return r;
    }
    if (t === 'reviews') {
      const b = booking(row.booking_id);
      if (!b || b.client_id !== me || b.status !== 'completed') deny('Vous pourrez donner votre avis après votre séjour');
      if (db.reviews.some(x => x.booking_id === b.id)) deny('Vous avez déjà donné votre avis');
      const r = {id: uid(), booking_id: b.id, listing_id: b.listing_id, author_id: me, rating: Math.max(1, Math.min(5, +row.rating || 5)), comment: String(row.comment || '').slice(0, 1000), hidden: false, created_at: now()};
      db.reviews.push(r); return r;
    }
    if (t === 'claims') {
      if (db.claims.filter(c => c.author_id === me && Date.now() - new Date(c.created_at) < 864e5).length >= 5) deny('Trop de réclamations aujourd\'hui. Écrivez-nous directement si c\'est urgent.');
      if (!row.subject || row.subject.length < 3 || !row.description || row.description.length < 10) deny('Décrivez le problème (10 caractères minimum)');
      const r = {id: uid(), reference: ref('REC'), photos: [], ...row, author_id: me, respondent_id: null, status: 'open', resolution: '', resolved_at: null,
        priority: ['fraude', 'securite'].includes(row.category) ? 'high' : 'normal', created_at: now(), updated_at: now()};
      if (r.booking_id) {
        const b = booking(r.booking_id), l = b && listing(b.listing_id);
        if (!b) deny('Réservation introuvable');
        if (b.client_id === me) r.respondent_id = l.owner_id; else if (l.owner_id === me) r.respondent_id = b.client_id; else deny('Cette réservation ne vous concerne pas');
        r.listing_id = b.listing_id;
      }
      db.claims.unshift(r); audit('claims', r, {reference: r.reference, status: r.status}); return r;
    }
    if (t === 'claim_messages') {
      const c = db.claims.find(x => x.id === row.claim_id);
      if (!canSeeClaim(c)) deny('Action non autorisée');
      const r = {id: uid(), claim_id: c.id, author_id: me, body: String(row.body || '').slice(0, 2000), internal: isAdmin() && !!row.internal, created_at: now()};
      if (!r.body.trim()) deny('Message vide');
      db.claim_messages.push(r);
      c.updated_at = now();
      if (!r.internal && isAdmin() && c.status === 'open') c.status = 'in_progress';
      if (!isAdmin() && c.status === 'waiting_user') c.status = 'in_progress';
      return r;
    }
    deny();
  }

  function update(t, r, patch) {
    const me = meId(); if (!me) deny();
    if (t === 'profiles') {
      if (r.id !== me && !isAdmin()) deny();
      if (!isAdmin()) {
        if (patch.role && patch.role !== r.role && !(r.role === 'client' && patch.role === 'owner')) deny('Changement de rôle non autorisé');
        if (patch.status && patch.status !== r.status) deny('Modification non autorisée');
      }
      if (r.id === me && r.role === 'admin' && patch.role && patch.role !== 'admin') deny('Un administrateur ne peut pas retirer son propre rôle (demandez à un autre admin)');
      if ((patch.role && patch.role !== r.role) || (patch.status && patch.status !== r.status)) audit('profiles', r, {role: patch.role || r.role, status: patch.status || r.status});
      Object.assign(r, patch); return;
    }
    if (t === 'app_settings') { if (!isAdmin()) deny(); Object.assign(r, patch); return; }
    if (t === 'listings') {
      if (r.owner_id !== me && !isAdmin()) deny();
      if (!isAdmin()) {
        if (!active()) deny('Compte suspendu : contactez Kambuyam');
        if (patch.status === 'archived') { r.status = 'archived'; r.updated_at = now(); return; }
        const p = {...patch}; delete p.featured; delete p.partner; delete p.owner_id; p.status = 'pending';
        Object.assign(r, p, {updated_at: now()}); return;
      }
      if (patch.status && patch.status !== r.status) audit('listings', r, {status: patch.status, title: r.title});
      Object.assign(r, patch, {updated_at: now()}); return;
    }
    if (t === 'bookings') {
      const l = listing(r.listing_id) || {}, owner = l.owner_id === me, s = patch.status, adm = isAdmin();
      if (!adm && Object.keys(patch).some(k => !['status', 'cancel_reason'].includes(k))) deny('Modification non autorisée');
      if (s && s !== r.status) {
        if (!adm) {
          const ok = (owner && r.status === 'requested' && ['confirmed', 'declined'].includes(s)) || (owner && r.status === 'confirmed' && ['completed', 'cancelled'].includes(s))
            || (r.client_id === me && ['requested', 'confirmed'].includes(r.status) && s === 'cancelled');
          if (!ok) deny('Changement de statut non autorisé');
        }
        if (s === 'confirmed' && r.kind === 'stay' && !paid(r)) deny('Le client n\'a pas encore payé : attendez le paiement avant de confirmer');
        if (s === 'confirmed' && r.kind === 'stay' && taken(r.listing_id).some(b => b.id !== r.id && overlap(r.check_in, r.check_out, b.check_in, b.check_out))) deny('no_overlap');
        if (['declined', 'cancelled'].includes(s) && paid(r) && !patch.payment_status) {
          const byClient = r.client_id === me && !adm;
          r.refund_amount = byClient && r.status === 'confirmed' && days(today(), r.check_in) < S().free_cancel_days ? Math.max(0, r.total - (l.price || 0)) : r.total;
          r.commission = Math.round((r.total - r.refund_amount) * S().commission_rate);
          if (r.refund_amount > 0) r.payment_status = r.payment_status === 'simulated' ? 'refunded' : 'refund_pending';
          if (r.total - r.refund_amount > 0) r.payout_status = 'due';
        }
        if (s === 'completed' && paid(r) && r.payout_status === 'none') r.payout_status = 'due';
      }
      const before = [r.status, r.payment_status, r.payout_status].join();
      Object.assign(r, patch, {updated_at: now()});
      if ([r.status, r.payment_status, r.payout_status].join() !== before) audit('bookings', r, {reference: r.reference, status: r.status, payment: r.payment_status, payout: r.payout_status});
      return;
    }
    if (t === 'claims') {
      if (!isAdmin()) { if (r.author_id !== me || Object.keys(patch).some(k => k !== 'status') || patch.status !== 'resolved') deny('Modification non autorisée'); }
      if (patch.status && patch.status !== r.status) audit('claims', r, {reference: r.reference, status: patch.status});
      Object.assign(r, patch, {updated_at: now()});
      r.resolved_at = ['resolved', 'rejected'].includes(r.status) ? (r.resolved_at || now()) : null; return;
    }
    if (t === 'reviews' || t === 'contact_messages') { if (!isAdmin()) deny(); Object.assign(r, patch); return; }
    deny();
  }

  function Query(t) { this.t = t; this.filters = []; this.op = 'select'; this.one = 0; this.embedOwner = false; this.max = 0; }
  Query.prototype.select = function (cols) { if (this.op === 'select' && cols && /owner:profiles/.test(cols)) this.embedOwner = true; return this; };
  Query.prototype.eq = function (k, v) { this.filters.push(r => r[k] === v); return this; };
  Query.prototype.neq = function (k, v) { this.filters.push(r => r[k] !== v); return this; };
  Query.prototype.in = function (k, v) { this.filters.push(r => v.includes(r[k])); return this; };
  Query.prototype.order = function (k, o) { (this.sorts = this.sorts || []).push([k, !o || o.ascending !== false]); return this; };
  Query.prototype.limit = function (n) { this.max = n; return this; };
  Query.prototype.insert = function (row) { this.op = 'insert'; this.row = row; return this; };
  Query.prototype.update = function (p) { this.op = 'update'; this.patch = p; return this; };
  Query.prototype.single = function () { this.one = 1; return this; };
  Query.prototype.maybeSingle = function () { this.one = 2; return this; };
  Query.prototype.then = function (ok, ko) { return new Promise(r => setTimeout(r, 150)).then(() => { try { return this.run(); } catch (e) { return {data: null, error: {message: e.message}}; } }).then(ok, ko); };
  Query.prototype.run = function () {
    let rows;
    if (this.op === 'insert') { rows = [insert(this.t, this.row)]; save(); }
    else {
      const base = {booking_details: 'bookings', claim_details: 'claims'}[this.t] || this.t;
      rows = (db[base] || []).filter(r => visible(this.t, r));
      rows = rows.map(r => details(this.t, r));
      rows = rows.filter(r => this.filters.every(f => f(r)));
      if (this.op === 'update') { rows.forEach(r => update(this.t, db[base].find(x => x.id === r.id), this.patch)); save(); rows = rows.map(r => details(this.t, db[base].find(x => x.id === r.id))); }
      if (this.embedOwner) rows = rows.map(l => ({...l, owner: (({full_name, phone}) => ({full_name, phone}))(prof(l.owner_id))}));
      for (const [k, asc] of (this.sorts || []).slice().reverse()) rows = rows.slice().sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1));
      if (this.max) rows = rows.slice(0, this.max);
      rows = rows.map(r => JSON.parse(JSON.stringify(r)));
    }
    if (this.one) { if (!rows.length && this.one === 1) throw new Error('Aucun résultat'); return {data: rows[0] || null, error: null}; }
    return {data: rows, error: null};
  };
  const ok = data => ({data, error: null}), err = m => ({data: null, error: {message: m}});
  const wait = ms => new Promise(r => setTimeout(r, ms));
  return {
    demo: true,
    reset() { db = fresh(); save(); emit('SIGNED_OUT'); },
    from: t => new Query(t),
    async rpc(fn, a) {
      await wait(120);
      try {
        if (fn === 'taken_dates') return ok(taken(a.p_listing).filter(b => b.check_out >= today()).map(({check_in, check_out}) => ({check_in, check_out})));
        if (fn === 'busy_listings') return ok([...new Set(db.bookings.filter(b => b.kind === 'stay' && ['confirmed', 'completed'].includes(b.status) && overlap(b.check_in, b.check_out, a.p_in, a.p_out)).map(b => b.listing_id))]);
        if (fn === 'listing_ratings') { const m = {}; db.reviews.filter(r => !r.hidden).forEach(r => { (m[r.listing_id] = m[r.listing_id] || []).push(r.rating); });
          return ok(Object.entries(m).map(([listing_id, v]) => ({listing_id, avg: Math.round(v.reduce((s, x) => s + x, 0) / v.length * 10) / 10, n: v.length}))); }
        if (fn === 'listing_reviews') return ok(db.reviews.filter(r => r.listing_id === a.p_listing && !r.hidden).map(r => ({id: r.id, rating: r.rating, comment: r.comment, author: (prof(r.author_id).full_name || '').split(' ')[0], created_at: r.created_at})).reverse());
        if (fn === 'simulate_payment') {
          const b = booking(a.p_booking);
          if (S().payment_mode !== 'simulation') return err('Paiement simulé désactivé');
          if (!b || b.client_id !== meId()) return err('Réservation introuvable');
          if (b.status !== 'requested' || !['unpaid', 'failed'].includes(b.payment_status) || b.total <= 0) return err('Rien à payer');
          if (!['orange_money', 'mtn_momo'].includes(a.p_method) || !/^6\d{8}$/.test(a.p_phone)) return err('Moyen de paiement invalide');
          db.payments.unshift({id: uid(), booking_id: b.id, provider: 'simulation', method: a.p_method, phone: a.p_phone, amount: b.total, status: 'success', external_ref: ref('PAY'), created_at: now()});
          Object.assign(b, {payment_status: 'simulated', payment_method: a.p_method}); audit('bookings', b, {reference: b.reference, status: b.status, payment: 'simulated'}); save();
          return ok('simulated');
        }
      } catch (e) { return err(e.message); }
      return ok([]);
    },
    functions: {async invoke() { return err('Paiements réels indisponibles en démonstration'); }},
    storage: {from: () => ({
      async upload(path, blob) { const url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); (db.files = db.files || {})[path] = url; save(); return ok({path}); },
      getPublicUrl: path => ({data: {publicUrl: (db.files || {})[path] || ''}})
    })},
    auth: {
      onAuthStateChange(f) { subs.push(f); setTimeout(() => f('INITIAL_SESSION', db.session), 0); return {data: {subscription: {unsubscribe() {}}}}; },
      async getSession() { return ok({session: db.session}); },
      async signUp({email, password, options}) {
        email = String(email).toLowerCase();
        if (db.users.some(u => u.email === email)) return err('User already registered');
        if (String(password).length < 8) return err('Password should be at least 8 characters');
        const id = uid(), md = (options && options.data) || {};
        db.users.push({id, email, password});
        db.profiles.push({id, full_name: md.full_name || '', phone: md.phone || '', role: md.role === 'owner' ? 'owner' : 'client', status: 'active', payout_method: null, payout_phone: '', accepted_terms_at: md.accepted_terms ? now() : null, created_at: now()});
        db.session = {user: {id, email}}; save(); emit('SIGNED_IN'); return ok({session: db.session, user: db.session.user});
      },
      async signInWithPassword({email, password}) {
        await wait(200);
        const u = db.users.find(x => x.email === String(email).toLowerCase() && x.password === password);
        if (!u) return err('Invalid login credentials');
        db.session = {user: {id: u.id, email: u.email}}; save(); emit('SIGNED_IN'); return ok({session: db.session});
      },
      async signOut() { db.session = null; save(); emit('SIGNED_OUT'); return {error: null}; },
      async resetPasswordForEmail() { return ok({}); },
      async updateUser() { return ok({}); }
    }
  };
};
