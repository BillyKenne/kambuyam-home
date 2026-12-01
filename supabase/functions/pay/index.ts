// Kambuyam Home : paiements Orange Money / MTN Mobile Money (fonction serveur Supabase « pay »).
//
// Ce fichier tourne sur les serveurs de Supabase (Edge Function), jamais dans le navigateur :
// c'est ici que vivent les clés secrètes de l'agrégateur de paiement.
//
// Trois actions :
//   POST {action:"start",  booking_id, method, phone}  → lance la demande de paiement sur le téléphone du client
//   POST {action:"status", payment_id}                 → où en est le paiement (interroge l'agrégateur si besoin)
//   GET/POST ?webhook=1                                → appel de l'agrégateur quand le paiement aboutit
//
// Règle d'or : on ne croit jamais ce que dit le navigateur ni le contenu d'un webhook.
// Le statut est toujours redemandé directement à l'agrégateur, avec notre clé secrète.
//
// Réglages (Supabase > Edge Functions > Secrets) :
//   PAY_PROVIDER        campay (par défaut)
//   CAMPAY_BASE_URL     https://demo.campay.net/api (tests)  ou  https://www.campay.net/api (réel)
//   CAMPAY_USERNAME     identifiant « App username » de Campay
//   CAMPAY_PASSWORD     mot de passe « App password » de Campay
//   SITE_ORIGINS        (facultatif) https://kambuyam.com,https://www.kambuyam.com,https://billykenne.github.io
// SUPABASE_URL, SUPABASE_ANON_KEY et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement par Supabase.
// Dans les réglages de la fonction, désactiver « Verify JWT » (la fonction vérifie elle-même la connexion).

import { createClient } from 'npm:@supabase/supabase-js@2';

type Result = { status: 'pending' | 'success' | 'failed'; providerRef?: string; raw?: unknown; ussd?: string };
interface Provider {
  name: string;
  collect(p: { amount: number; phone: string; description: string; externalRef: string }): Promise<Result>;
  check(providerRef: string): Promise<Result>;
}

const env = (k: string, d = '') => Deno.env.get(k) ?? d;

// ---------- Campay (Cameroun : Orange Money et MTN MoMo) ----------
function campay(): Provider {
  const base = env('CAMPAY_BASE_URL', 'https://demo.campay.net/api').replace(/\/$/, '');
  let token = '', tokenUntil = 0;
  async function auth() {
    if (token && Date.now() < tokenUntil) return token;
    const r = await fetch(`${base}/token/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: env('CAMPAY_USERNAME'), password: env('CAMPAY_PASSWORD') }),
    });
    if (!r.ok) throw new Error(`Campay token ${r.status}`);
    const j = await r.json();
    token = j.token; tokenUntil = Date.now() + Math.max(60, (j.expires_in ?? 3600) - 60) * 1000;
    return token;
  }
  const map = (s: string): Result['status'] => (s === 'SUCCESSFUL' ? 'success' : s === 'FAILED' ? 'failed' : 'pending');
  return {
    name: 'campay',
    async collect({ amount, phone, description, externalRef }) {
      const r = await fetch(`${base}/collect/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Token ${await auth()}` },
        body: JSON.stringify({ amount: String(amount), currency: 'XAF', from: '237' + phone, description, external_reference: externalRef }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.reference) return { status: 'failed', raw: j };
      return { status: 'pending', providerRef: j.reference, ussd: j.ussd_code, raw: j };
    },
    async check(ref) {
      const r = await fetch(`${base}/transaction/${encodeURIComponent(ref)}/`, { headers: { Authorization: `Token ${await auth()}` } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return { status: 'pending', raw: j };
      return { status: map(j.status), providerRef: ref, raw: j };
    },
  };
}
// Pour ajouter Notch Pay, CinetPay… : écrire une fonction qui renvoie un Provider, et l'ajouter ici.
const PROVIDERS: Record<string, () => Provider> = { campay };

// ---------- Outils ----------
const ORIGINS = env('SITE_ORIGINS', 'https://kambuyam.com,https://www.kambuyam.com,https://billykenne.github.io').split(',').map((s) => s.trim());
function cors(req: Request) {
  const o = req.headers.get('Origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    Vary: 'Origin',
  };
}
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });

const admin = () => createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

// Applique le résultat d'un paiement à la base (une seule fois, sans jamais revenir en arrière).
// deno-lint-ignore no-explicit-any
async function apply(db: any, pay: any, res: Result) {
  if (pay.status !== 'pending' || res.status === 'pending') return pay.status;
  const amountOk = !res.raw || (res.raw as { amount?: unknown }).amount === undefined || Number((res.raw as { amount?: unknown }).amount) === pay.amount;
  const st = res.status === 'success' && amountOk ? 'success' : 'failed';
  const { data: upd } = await db.from('payments').update({ status: st, raw: res.raw ?? null, updated_at: new Date().toISOString() })
    .eq('id', pay.id).eq('status', 'pending').select('id');
  if (!upd?.length) return st;   // déjà traité par un autre appel
  const { data: b } = await db.from('bookings').select('id, status, total, payment_status').eq('id', pay.booking_id).single();
  if (!b) return st;
  if (st === 'success') {
    // Payé alors que la demande a été annulée entre-temps : à rembourser.
    const cancelled = ['cancelled', 'declined'].includes(b.status);
    await db.from('bookings').update(cancelled ? { payment_status: 'refund_pending', refund_amount: b.total } : { payment_status: 'paid' }).eq('id', b.id);
  } else if (b.payment_status === 'pending') {
    await db.from('bookings').update({ payment_status: 'failed' }).eq('id', b.id);
  }
  return st;
}

// ---------- Point d'entrée ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  const url = new URL(req.url);
  const db = admin();
  const provider = (PROVIDERS[env('PAY_PROVIDER', 'campay')] ?? campay)();

  try {
    // Appel de l'agrégateur : on retrouve le paiement puis on redemande le vrai statut.
    if (url.searchParams.has('webhook')) {
      let p: Record<string, string> = Object.fromEntries(url.searchParams);
      if (req.method === 'POST') p = { ...p, ...(await req.json().catch(() => ({}))) };
      const ext = String(p.external_reference ?? ''), ref = String(p.reference ?? '');
      if (!ext && !ref) return json(req, { ok: false }, 400);
      const q = db.from('payments').select('*').limit(1);
      const { data: pay } = await (ext ? q.eq('external_ref', ext) : q.eq('provider_ref', ref)).maybeSingle();
      if (pay?.provider_ref) await apply(db, pay, await provider.check(pay.provider_ref));
      return json(req, { ok: true });
    }

    if (req.method !== 'POST') return json(req, { error: 'Méthode non autorisée' }, 405);
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s*/i, '').trim();
    const user = jwt ? (await db.auth.getUser(jwt)).data?.user : null;
    if (!user) return json(req, { error: 'Connectez-vous pour payer' }, 401);
    const body = await req.json().catch(() => ({}));

    if (body.action === 'start') {
      const { data: s } = await db.from('app_settings').select('payment_mode').single();
      if (s?.payment_mode !== 'live') return json(req, { error: 'Paiements réels pas encore activés' }, 400);
      const phone = String(body.phone ?? '').replace(/\D/g, '').replace(/^237/, '');
      if (!/^6\d{8}$/.test(phone) || !['orange_money', 'mtn_momo'].includes(body.method)) return json(req, { error: 'Numéro ou opérateur invalide' }, 400);
      const { data: b } = await db.from('bookings').select('id, reference, client_id, status, total, payment_status').eq('id', body.booking_id).maybeSingle();
      if (!b || b.client_id !== user.id) return json(req, { error: 'Réservation introuvable' }, 404);
      if (b.status !== 'requested' || !['unpaid', 'failed', 'pending'].includes(b.payment_status) || b.total <= 0) return json(req, { error: 'Rien à payer pour cette réservation' }, 400);
      // Une seule demande à la fois : si une demande récente attend encore, on la renvoie.
      const { data: open } = await db.from('payments').select('*').eq('booking_id', b.id).eq('status', 'pending')
        .gt('created_at', new Date(Date.now() - 3 * 60e3).toISOString()).limit(1).maybeSingle();
      if (open) return json(req, { payment_id: open.id, status: 'pending' });
      const { data: pay, error } = await db.from('payments').insert({ booking_id: b.id, provider: provider.name, method: body.method, phone, amount: b.total }).select().single();
      if (error) throw error;
      const r = await provider.collect({ amount: b.total, phone, description: `Kambuyam Home ${b.reference}`, externalRef: pay.external_ref });
      await db.from('payments').update({ provider_ref: r.providerRef ?? null, raw: r.raw ?? null, status: r.status === 'failed' ? 'failed' : 'pending' }).eq('id', pay.id);
      await db.from('bookings').update({ payment_status: r.status === 'failed' ? 'failed' : 'pending', payment_method: body.method }).eq('id', b.id);
      if (r.status === 'failed') return json(req, { error: 'La demande de paiement a été refusée par l\'opérateur. Vérifiez le numéro et le solde.' }, 402);
      return json(req, { payment_id: pay.id, status: 'pending', ussd: r.ussd ?? null });
    }

    if (body.action === 'status') {
      const { data: pay } = await db.from('payments').select('*').eq('id', body.payment_id).maybeSingle();
      if (!pay) return json(req, { error: 'Paiement introuvable' }, 404);
      const { data: b } = await db.from('bookings').select('client_id').eq('id', pay.booking_id).single();
      if (b?.client_id !== user.id) return json(req, { error: 'Paiement introuvable' }, 404);
      let st = pay.status;
      if (st === 'pending' && pay.provider_ref) st = await apply(db, pay, await provider.check(pay.provider_ref));
      // Au-delà de 10 minutes sans réponse, on considère la demande expirée.
      if (st === 'pending' && Date.now() - new Date(pay.created_at).getTime() > 10 * 60e3) st = await apply(db, pay, { status: 'failed', raw: { expired: true } });
      return json(req, { status: st });
    }

    return json(req, { error: 'Action inconnue' }, 400);
  } catch (e) {
    console.error(e);
    return json(req, { error: 'Erreur du service de paiement. Réessayez dans un instant.' }, 500);
  }
});
