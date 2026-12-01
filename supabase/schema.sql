-- =====================================================================
-- Kambuyam Home : base de données et règles de sécurité (Supabase / PostgreSQL)
-- À coller dans Supabase > SQL Editor > New query > Run.
-- Ré-exécutable sans risque : les objets existants sont mis à jour, les données gardées.
--
-- Principe : le site est public, donc TOUTE la sécurité est ici, dans la base.
-- Chaque table a des règles « qui peut lire / écrire quoi » (RLS) et des gardes
-- (triggers) qui recalculent ce qui ne doit jamais venir du navigateur : prix,
-- commission, statut de paiement, rôle, etc.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- 0. Réglages de la plateforme (une seule ligne)
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  id               boolean primary key default true check (id),
  commission_rate  numeric(5,4) not null default 0.03 check (commission_rate between 0 and 0.5),
  -- 'simulation' : paiements simulés (avant le contrat avec l'agrégateur).
  -- 'live'       : vrais paiements Orange Money / MTN MoMo via la fonction « pay ».
  payment_mode     text not null default 'simulation' check (payment_mode in ('simulation','live')),
  free_cancel_days integer not null default 2 check (free_cancel_days between 0 and 30),
  support_phone    text not null default '',
  support_whatsapp text not null default '',
  support_email    text not null default '',
  updated_at       timestamptz not null default now()
);
insert into public.app_settings (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 1. Profils (un par compte). Rôles : client, owner (propriétaire), admin.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  phone       text not null default '',
  role        text not null default 'client' check (role in ('client','owner','admin')),
  created_at  timestamptz not null default now()
);
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists payout_method text;
alter table public.profiles add column if not exists payout_phone text not null default '';
alter table public.profiles add column if not exists accepted_terms_at timestamptz;
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('active','suspended'));
alter table public.profiles drop constraint if exists profiles_payout_method_check;
alter table public.profiles add constraint profiles_payout_method_check check (payout_method is null or payout_method in ('orange_money','mtn_momo'));
alter table public.profiles drop constraint if exists profiles_lengths;
alter table public.profiles add constraint profiles_lengths check (char_length(full_name) <= 80 and char_length(phone) <= 20 and char_length(payout_phone) <= 20);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;

-- Compte connecté et non suspendu.
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active');
$$;

-- Vrai quand la requête vient d'un visiteur du site (et non de l'éditeur SQL ou d'une fonction serveur).
create or replace function public.from_site() returns boolean
language sql stable as $$ select current_user in ('authenticated','anon') $$;

-- Création automatique du profil à l'inscription. Le rôle demandé ne peut être que client ou owner.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, role, accepted_terms_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 80),
    left(coalesce(new.raw_user_meta_data->>'phone', ''), 20),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'client' end,
    case when new.raw_user_meta_data ? 'accepted_terms' then now() end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un utilisateur ne peut ni se faire admin, ni se « dé-suspendre ». Il peut passer de client à propriétaire.
create or replace function public.guard_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.from_site() and not public.is_admin() then
    if new.role is distinct from old.role and not (old.role = 'client' and new.role = 'owner') then
      raise exception 'Changement de rôle non autorisé';
    end if;
    if new.status is distinct from old.status or new.id <> old.id or new.created_at <> old.created_at then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  if public.from_site() and new.id = auth.uid() and new.role <> 'admin' and old.role = 'admin' then
    raise exception 'Un administrateur ne peut pas retirer son propre rôle (demandez à un autre admin)';
  end if;
  return new;
end $$;

drop trigger if exists guard_profile_role on public.profiles;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();
drop function if exists public.guard_profile_role();

-- ---------------------------------------------------------------------
-- 2. Annonces
-- ---------------------------------------------------------------------
create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  partner     text,                       -- ex. « Résidence Soft Time »
  title       text not null check (char_length(title) between 3 and 100),
  type        text not null check (type in ('Appartement meublé','Chambre / studio','Appartement','Maison','Terrain')),
  city        text not null,
  area        text not null default '',
  mode        text not null check (mode in ('nuit','mois','vente')),
  price       integer not null check (price > 0),
  description text not null default '',
  amenities   text[] not null default '{}',
  photos      text[] not null default '{}',  -- URLs publiques
  status      text not null default 'pending' check (status in ('pending','published','rejected','archived')),
  featured    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists listings_search on public.listings (status, city, mode, price);
create index if not exists listings_owner on public.listings (owner_id);
alter table public.listings add column if not exists max_guests smallint check (max_guests between 1 and 50);
alter table public.listings add column if not exists bedrooms smallint check (bedrooms between 0 and 50);
alter table public.listings add column if not exists reject_reason text not null default '';

-- Seules des adresses d'images sûres sont acceptées (https ou images du site).
create or replace function public.safe_urls(u text[]) returns boolean
language sql immutable as $$
  select coalesce(bool_and(x ~ '^(https://[^\s"''<>]+|img/[A-Za-z0-9._-]+)$'), true) from unnest(u) x;
$$;

alter table public.listings drop constraint if exists listings_city_check;
alter table public.listings add constraint listings_city_check check (char_length(city) between 2 and 40);
alter table public.listings drop constraint if exists listings_lengths;
alter table public.listings add constraint listings_lengths check (
  char_length(area) <= 60 and char_length(description) <= 4000 and char_length(coalesce(partner, '')) <= 80
  and cardinality(amenities) <= 25 and cardinality(photos) <= 10 and public.safe_urls(photos)
  and price <= 5000000000);

-- Toute modification par un non-admin repasse l'annonce « en attente » de validation.
create or replace function public.guard_listing() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if public.from_site() and not public.is_admin() then
    if not public.is_active() then raise exception 'Compte suspendu : contactez Kambuyam'; end if;
    new.featured := coalesce(old.featured, false);
    new.partner := old.partner;            -- le badge « partenaire » est donné par Kambuyam
    if tg_op = 'INSERT' then
      new.owner_id := auth.uid();
      new.status := 'pending'; new.reject_reason := '';
    elsif new.owner_id <> old.owner_id then
      raise exception 'Modification non autorisée';
    elsif new.status = 'archived' and old.status <> 'archived' then
      new := old; new.status := 'archived'; new.updated_at := now();  -- retirer, sans rien changer d'autre
    else
      new.status := 'pending'; new.reject_reason := old.reject_reason;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_listing on public.listings;
create trigger guard_listing before insert or update on public.listings
  for each row execute function public.guard_listing();

-- ---------------------------------------------------------------------
-- 3. Réservations (séjours à la nuit) et demandes de visite (location au mois / vente)
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  reference      text not null unique default ('KBY-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  kind           text not null default 'stay' check (kind in ('stay','visit')),
  listing_id     uuid not null references public.listings(id) on delete cascade,
  client_id      uuid not null references public.profiles(id) on delete cascade,
  check_in       date not null,
  check_out      date,
  guests         integer not null default 1 check (guests between 1 and 20),
  nights         integer not null default 0,
  total          integer not null default 0,
  commission     integer not null default 0,   -- part de Kambuyam
  contact_phone  text not null default '',
  message        text not null default '',
  payment_method text check (payment_method in ('orange_money','mtn_momo')),
  payment_status text not null default 'unpaid',
  status         text not null default 'requested' check (status in ('requested','confirmed','declined','cancelled','completed')),
  created_at     timestamptz not null default now(),
  constraint stay_dates check (kind = 'visit' or (check_out is not null and check_out > check_in)),
  -- Pas deux réservations confirmées qui se chevauchent sur le même logement.
  constraint no_overlap exclude using gist (
    listing_id with =,
    daterange(check_in, coalesce(check_out, check_in + 1), '[)') with &&
  ) where (kind = 'stay' and status in ('confirmed','completed'))
);
create index if not exists bookings_client on public.bookings (client_id);
create index if not exists bookings_listing on public.bookings (listing_id);
alter table public.bookings add column if not exists refund_amount integer not null default 0;
alter table public.bookings add column if not exists payout_status text not null default 'none';
alter table public.bookings add column if not exists cancel_reason text not null default '';
alter table public.bookings add column if not exists updated_at timestamptz not null default now();
alter table public.bookings drop constraint if exists bookings_payment_status_check;
-- unpaid : pas encore payé · pending : paiement en cours · paid : payé (vrai) · simulated : payé en simulation
-- failed : échec · refund_pending : à rembourser · refunded : remboursé
alter table public.bookings add constraint bookings_payment_status_check
  check (payment_status in ('unpaid','pending','paid','simulated','failed','refund_pending','refunded'));
alter table public.bookings drop constraint if exists bookings_payout_status_check;
-- Reversement au propriétaire : none (rien à verser) · due (à verser) · paid (versé)
alter table public.bookings add constraint bookings_payout_status_check check (payout_status in ('none','due','paid'));
alter table public.bookings drop constraint if exists bookings_lengths;
alter table public.bookings add constraint bookings_lengths check (char_length(message) <= 1000 and char_length(contact_phone) <= 20 and char_length(cancel_reason) <= 300);

-- Dates déjà prises (visible par tous, sans dévoiler qui a réservé).
create or replace function public.taken_dates(p_listing uuid)
returns table (check_in date, check_out date)
language sql stable security definer set search_path = public as $$
  select check_in, check_out from public.bookings
  where listing_id = p_listing and kind = 'stay' and status in ('confirmed','completed') and check_out >= current_date;
$$;

-- Logements déjà pris sur une période (filtre par dates de la recherche). Ne renvoie que des identifiants d'annonces.
create or replace function public.busy_listings(p_in date, p_out date)
returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct listing_id from public.bookings
  where kind = 'stay' and status in ('confirmed','completed') and check_in < p_out and check_out > p_in
    and p_out - p_in between 1 and 366;
$$;

-- Prix et commission calculés côté serveur (le navigateur ne peut pas tricher sur le montant),
-- contrôle de qui peut changer quoi, et conséquences automatiques (remboursement, reversement).
create or replace function public.guard_booking() returns trigger
language plpgsql set search_path = public as $$
declare
  l public.listings; s public.app_settings; recent integer;
  site boolean := public.from_site(); adm boolean := public.is_admin();
  was_paid boolean; by_client boolean;
begin
  select * into s from public.app_settings where id;
  select * into l from public.listings where id = new.listing_id;
  new.updated_at := now();

  if tg_op = 'INSERT' then
    if l.id is null then raise exception 'Annonce introuvable'; end if;
    if site then
      if not public.is_active() then raise exception 'Connectez-vous (ou compte suspendu)'; end if;
      if l.status <> 'published' then raise exception 'Annonce non disponible'; end if;
      if l.owner_id = auth.uid() then raise exception 'Vous ne pouvez pas réserver votre propre annonce'; end if;
      select count(*) into recent from public.bookings where client_id = auth.uid() and created_at > now() - interval '1 day';
      if recent >= 10 then raise exception 'Trop de demandes aujourd''hui. Réessayez demain ou contactez-nous.'; end if;
      if new.contact_phone !~ '^6[0-9]{8}$' then raise exception 'Téléphone : 9 chiffres commençant par 6'; end if;
      new.client_id := auth.uid();
      new.status := 'requested';
      new.payment_status := 'unpaid'; new.payout_status := 'none'; new.refund_amount := 0; new.cancel_reason := '';
      if new.check_in < current_date then raise exception 'Date passée'; end if;
    end if;
    if l.mode = 'nuit' then
      new.kind := 'stay';
      if new.check_out is null or new.check_out <= new.check_in then raise exception 'Dates invalides'; end if;
      if new.check_out - new.check_in > 90 then raise exception 'Séjour de 90 nuits maximum (pour plus, louez au mois)'; end if;
      if l.max_guests is not null and new.guests > l.max_guests then raise exception 'Trop de voyageurs pour ce logement'; end if;
      if exists (select 1 from public.taken_dates(new.listing_id) t
                 where daterange(t.check_in, t.check_out, '[)') && daterange(new.check_in, new.check_out, '[)')) then
        raise exception 'Ces dates ne sont plus disponibles';
      end if;
      new.nights := new.check_out - new.check_in;
      new.total := l.price * new.nights;
    else
      new.kind := 'visit'; new.check_out := null; new.nights := 0; new.total := 0;
    end if;
    new.commission := round(new.total * s.commission_rate);
    return new;
  end if;

  -- UPDATE : depuis le site, seuls le statut et le motif d'annulation peuvent changer.
  if site and not adm then
    if new.listing_id <> old.listing_id or new.client_id <> old.client_id or new.check_in <> old.check_in
       or new.check_out is distinct from old.check_out or new.total <> old.total or new.commission <> old.commission
       or new.payment_status <> old.payment_status or new.payout_status <> old.payout_status
       or new.refund_amount <> old.refund_amount or new.nights <> old.nights or new.kind <> old.kind
       or new.reference <> old.reference or new.guests <> old.guests then
      raise exception 'Modification non autorisée';
    end if;
    if new.status <> old.status then
      if l.owner_id = auth.uid() and old.status = 'requested' and new.status in ('confirmed','declined') then null;
      elsif l.owner_id = auth.uid() and old.status = 'confirmed' and new.status in ('completed','cancelled') then null;
      elsif old.client_id = auth.uid() and old.status in ('requested','confirmed') and new.status = 'cancelled' then null;
      else raise exception 'Changement de statut non autorisé';
      end if;
    end if;
  end if;

  if new.status is distinct from old.status then
    -- Un séjour ne peut être confirmé que s'il est payé.
    if new.status = 'confirmed' and new.kind = 'stay' and new.payment_status not in ('paid','simulated') then
      raise exception 'Le client n''a pas encore payé : attendez le paiement avant de confirmer';
    end if;
    was_paid := old.payment_status in ('paid','simulated');
    by_client := site and auth.uid() = old.client_id and not adm;
    if new.status in ('declined','cancelled') and was_paid and new.payment_status = old.payment_status then
      -- Annulation gratuite jusqu'à N jours avant l'arrivée ; ensuite la 1re nuit est retenue.
      if by_client and old.status = 'confirmed' and old.check_in - current_date < s.free_cancel_days then
        new.refund_amount := greatest(0, old.total - l.price);
      else
        new.refund_amount := old.total;
      end if;
      new.commission := round((old.total - new.refund_amount) * s.commission_rate);
      if new.refund_amount > 0 then
        new.payment_status := case when old.payment_status = 'simulated' then 'refunded' else 'refund_pending' end;
      end if;
      if old.total - new.refund_amount > 0 then new.payout_status := 'due'; end if;
    end if;
    if new.status = 'completed' and was_paid and new.payout_status = 'none' then
      new.payout_status := 'due';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_booking on public.bookings;
create trigger guard_booking before insert or update on public.bookings
  for each row execute function public.guard_booking();

-- ---------------------------------------------------------------------
-- 4. Paiements (Orange Money / MTN MoMo via un agrégateur : Campay, Notch Pay…)
--    Seul le serveur (fonction « pay », clé secrète) écrit ici. Personne ne peut
--    se déclarer « payé » depuis le navigateur.
-- ---------------------------------------------------------------------
create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null references public.bookings(id) on delete cascade,
  provider     text not null default 'simulation',
  method       text check (method in ('orange_money','mtn_momo')),
  phone        text not null default '',
  amount       integer not null check (amount > 0),
  currency     text not null default 'XAF',
  status       text not null default 'pending' check (status in ('pending','success','failed','cancelled')),
  external_ref text not null unique default ('PAY-' || upper(substr(md5(gen_random_uuid()::text), 1, 10))),
  provider_ref text,
  raw          jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists payments_booking on public.payments (booking_id);

-- Paiement simulé (uniquement si app_settings.payment_mode = 'simulation').
create or replace function public.simulate_payment(p_booking uuid, p_method text, p_phone text)
returns text language plpgsql security definer set search_path = public as $$
declare b public.bookings; s public.app_settings;
begin
  select * into s from public.app_settings where id;
  if s.payment_mode <> 'simulation' then raise exception 'Paiement simulé désactivé'; end if;
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null or b.client_id <> auth.uid() then raise exception 'Réservation introuvable'; end if;
  if b.status <> 'requested' or b.payment_status not in ('unpaid','failed') or b.total <= 0 then raise exception 'Rien à payer'; end if;
  if p_method not in ('orange_money','mtn_momo') or p_phone !~ '^6[0-9]{8}$' then raise exception 'Moyen de paiement invalide'; end if;
  insert into public.payments (booking_id, provider, method, phone, amount, status)
    values (b.id, 'simulation', p_method, p_phone, b.total, 'success');
  update public.bookings set payment_status = 'simulated', payment_method = p_method where id = b.id;
  return 'simulated';
end $$;

-- ---------------------------------------------------------------------
-- 5. Avis des voyageurs (après un séjour terminé)
-- ---------------------------------------------------------------------
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null unique references public.bookings(id) on delete cascade,
  listing_id  uuid not null references public.listings(id) on delete cascade,
  author_id   uuid not null references public.profiles(id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text not null default '' check (char_length(comment) <= 1000),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists reviews_listing on public.reviews (listing_id);

create or replace function public.guard_review() returns trigger
language plpgsql set search_path = public as $$
declare b public.bookings;
begin
  if public.from_site() and not public.is_admin() then
    if tg_op = 'UPDATE' then raise exception 'Modification non autorisée'; end if;
    select * into b from public.bookings where id = new.booking_id;
    if b.id is null or b.client_id <> auth.uid() or b.status <> 'completed' then
      raise exception 'Vous pourrez donner votre avis après votre séjour';
    end if;
    new.author_id := auth.uid(); new.listing_id := b.listing_id; new.hidden := false; new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists guard_review on public.reviews;
create trigger guard_review before insert or update on public.reviews
  for each row execute function public.guard_review();

-- Avis publics d'une annonce (prénom seulement).
create or replace function public.listing_reviews(p_listing uuid)
returns table (id uuid, rating smallint, comment text, author text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.rating, r.comment, split_part(p.full_name, ' ', 1), r.created_at
  from public.reviews r join public.profiles p on p.id = r.author_id
  where r.listing_id = p_listing and not r.hidden order by r.created_at desc limit 50;
$$;

-- Note moyenne de chaque annonce.
create or replace function public.listing_ratings()
returns table (listing_id uuid, avg numeric, n integer)
language sql stable security definer set search_path = public as $$
  select listing_id, round(avg(rating), 1), count(*)::int from public.reviews where not hidden group by listing_id;
$$;

-- ---------------------------------------------------------------------
-- 6. Réclamations (clients et propriétaires) et leurs échanges avec l'équipe
-- ---------------------------------------------------------------------
create table if not exists public.claims (
  id            uuid primary key default gen_random_uuid(),
  reference     text not null unique default ('REC-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  author_id     uuid not null references public.profiles(id) on delete cascade,
  respondent_id uuid references public.profiles(id) on delete set null,   -- l'autre partie (propriétaire ou client)
  booking_id    uuid references public.bookings(id) on delete set null,
  listing_id    uuid references public.listings(id) on delete set null,
  category      text not null check (category in ('logement','paiement','annulation','comportement','fraude','securite','autre')),
  subject       text not null check (char_length(subject) between 3 and 120),
  description   text not null check (char_length(description) between 10 and 4000),
  photos        text[] not null default '{}' check (cardinality(photos) <= 4 and public.safe_urls(photos)),
  status        text not null default 'open' check (status in ('open','in_progress','waiting_user','resolved','rejected')),
  priority      text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  resolution    text not null default '' check (char_length(resolution) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  resolved_at   timestamptz
);
create index if not exists claims_author on public.claims (author_id);
create index if not exists claims_respondent on public.claims (respondent_id);
create index if not exists claims_status on public.claims (status, priority);

create table if not exists public.claim_messages (
  id         uuid primary key default gen_random_uuid(),
  claim_id   uuid not null references public.claims(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  internal   boolean not null default false,   -- note interne visible seulement par l'équipe
  created_at timestamptz not null default now()
);
create index if not exists claim_messages_claim on public.claim_messages (claim_id, created_at);

create or replace function public.can_see_claim(p_claim uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.claims c where c.id = p_claim
    and (c.author_id = auth.uid() or c.respondent_id = auth.uid() or public.is_admin()));
$$;

create or replace function public.guard_claim() returns trigger
language plpgsql set search_path = public as $$
declare b record; recent integer;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if public.from_site() then
      if not public.is_active() then raise exception 'Connectez-vous (ou compte suspendu)'; end if;
      select count(*) into recent from public.claims where author_id = auth.uid() and created_at > now() - interval '1 day';
      if recent >= 5 then raise exception 'Trop de réclamations aujourd''hui. Écrivez-nous directement si c''est urgent.'; end if;
      new.author_id := auth.uid(); new.status := 'open'; new.resolution := ''; new.resolved_at := null; new.created_at := now();
      new.priority := case when new.category in ('fraude','securite') then 'high' else 'normal' end;
    end if;
    new.respondent_id := null;
    if new.booking_id is not null then
      select bk.client_id, bk.listing_id, li.owner_id into b
        from public.bookings bk join public.listings li on li.id = bk.listing_id where bk.id = new.booking_id;
      if not found then raise exception 'Réservation introuvable'; end if;
      if b.client_id = new.author_id then new.respondent_id := b.owner_id;
      elsif b.owner_id = new.author_id then new.respondent_id := b.client_id;
      elsif public.from_site() then raise exception 'Cette réservation ne vous concerne pas';
      end if;
      new.listing_id := b.listing_id;
    end if;
    -- Un signalement d'annonce (sans réservation) n'est pas montré au propriétaire signalé.
    return new;
  end if;

  if public.from_site() and not public.is_admin() then
    -- L'auteur peut seulement clore sa réclamation (« problème réglé »).
    if old.author_id <> auth.uid() or new.status <> 'resolved'
       or (new.subject, new.description, new.category, new.priority, new.resolution, new.booking_id, new.listing_id, new.respondent_id, new.author_id, new.photos)
          is distinct from (old.subject, old.description, old.category, old.priority, old.resolution, old.booking_id, old.listing_id, old.respondent_id, old.author_id, old.photos) then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  if new.status in ('resolved','rejected') and old.status not in ('resolved','rejected') then new.resolved_at := now();
  elsif new.status not in ('resolved','rejected') then new.resolved_at := null;
  end if;
  return new;
end $$;
drop trigger if exists guard_claim on public.claims;
create trigger guard_claim before insert or update on public.claims
  for each row execute function public.guard_claim();

create or replace function public.guard_claim_message() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.from_site() then
    if not public.is_active() or not public.can_see_claim(new.claim_id) then raise exception 'Action non autorisée'; end if;
    new.author_id := auth.uid(); new.created_at := now();
    if not public.is_admin() then new.internal := false; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_claim_message on public.claim_messages;
create trigger guard_claim_message before insert on public.claim_messages
  for each row execute function public.guard_claim_message();

-- Après un message : la réclamation passe « en cours » (réponse de l'équipe ou retour de l'utilisateur).
create or replace function public.after_claim_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare adm boolean;
begin
  select role = 'admin' into adm from public.profiles where id = new.author_id;
  update public.claims set updated_at = now(),
    status = case
      when not new.internal and coalesce(adm, false) and status = 'open' then 'in_progress'
      when not coalesce(adm, false) and status = 'waiting_user' then 'in_progress'
      else status end
  where id = new.claim_id;
  return new;
end $$;
drop trigger if exists after_claim_message on public.claim_messages;
create trigger after_claim_message after insert on public.claim_messages
  for each row execute function public.after_claim_message();

-- ---------------------------------------------------------------------
-- 7. Messages du formulaire de contact
-- ---------------------------------------------------------------------
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 80),
  contact    text not null check (char_length(contact) between 3 and 120),
  message    text not null check (char_length(message) between 5 and 2000),
  status     text not null default 'new' check (status in ('new','done')),
  created_at timestamptz not null default now()
);
create or replace function public.guard_contact() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.from_site() and not public.is_admin() then
    -- Anti-inondation : 20 messages maximum toutes les 10 minutes pour tout le site.
    if (select count(*) from public.contact_messages where created_at > now() - interval '10 minutes') >= 20 then
      raise exception 'Trop de messages en ce moment. Réessayez dans quelques minutes.';
    end if;
    new.status := 'new'; new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists guard_contact on public.contact_messages;
create trigger guard_contact before insert on public.contact_messages
  for each row execute function public.guard_contact();

-- ---------------------------------------------------------------------
-- 8. Journal des actions importantes (preuve en cas de litige)
-- ---------------------------------------------------------------------
create table if not exists public.audit_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  actor_id  uuid,
  entity    text not null,
  entity_id uuid,
  action    text not null,
  detail    jsonb not null default '{}'
);
create index if not exists audit_entity on public.audit_log (entity, entity_id);

create or replace function public.audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb := '{}'; act text := lower(tg_op);
begin
  if tg_table_name = 'listings' then
    if tg_op = 'UPDATE' and new.status is not distinct from old.status and new.featured is not distinct from old.featured then return new; end if;
    d := jsonb_build_object('status', new.status, 'featured', new.featured, 'title', new.title);
  elsif tg_table_name = 'bookings' then
    if tg_op = 'UPDATE' and (new.status, new.payment_status, new.payout_status) is not distinct from (old.status, old.payment_status, old.payout_status) then return new; end if;
    d := jsonb_build_object('reference', new.reference, 'status', new.status, 'payment', new.payment_status, 'payout', new.payout_status, 'total', new.total, 'refund', new.refund_amount);
  elsif tg_table_name = 'claims' then
    if tg_op = 'UPDATE' and (new.status, new.priority) is not distinct from (old.status, old.priority) then return new; end if;
    d := jsonb_build_object('reference', new.reference, 'status', new.status, 'priority', new.priority);
  elsif tg_table_name = 'profiles' then
    if tg_op = 'INSERT' or (new.role, new.status) is not distinct from (old.role, old.status) then return new; end if;
    d := jsonb_build_object('role', new.role, 'status', new.status);
  elsif tg_table_name = 'payments' then
    if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
    d := jsonb_build_object('booking', new.booking_id, 'status', new.status, 'amount', new.amount, 'provider', new.provider);
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, detail) values (auth.uid(), tg_table_name, new.id, act, d);
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['listings','bookings','claims','profiles','payments'] loop
    execute format('drop trigger if exists audit on public.%I', t);
    execute format('create trigger audit after insert or update on public.%I for each row execute function public.audit()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 9. Vues pratiques pour les tableaux de bord (respectent les règles de lecture)
-- ---------------------------------------------------------------------
drop view if exists public.booking_details;
create view public.booking_details with (security_invoker = true) as
  select b.*, l.title as listing_title, l.city, l.area, l.owner_id, l.mode, l.price as listing_price, l.photos[1] as cover,
         c.full_name as client_name, c.phone as client_phone,
         o.full_name as owner_name, o.phone as owner_phone,
         exists (select 1 from public.reviews r where r.booking_id = b.id) as reviewed
  from public.bookings b
  left join public.listings l on l.id = b.listing_id
  left join public.profiles c on c.id = b.client_id
  left join public.profiles o on o.id = l.owner_id;

drop view if exists public.claim_details;
create view public.claim_details with (security_invoker = true) as
  select c.*, a.full_name as author_name, a.phone as author_phone, a.role as author_role,
         r.full_name as respondent_name, b.reference as booking_ref, l.title as listing_title
  from public.claims c
  left join public.profiles a on a.id = c.author_id
  left join public.profiles r on r.id = c.respondent_id
  left join public.bookings b on b.id = c.booking_id
  left join public.listings l on l.id = c.listing_id;

-- ---------------------------------------------------------------------
-- 10. Sécurité ligne par ligne (RLS) et droits
-- ---------------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.claims enable row level security;
alter table public.claim_messages enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_log enable row level security;

-- Droits de base : rien par défaut, puis seulement ce qui est utile.
revoke all on public.app_settings, public.profiles, public.listings, public.bookings, public.payments, public.reviews,
  public.claims, public.claim_messages, public.contact_messages, public.audit_log, public.booking_details, public.claim_details
  from anon, authenticated;
grant select on public.app_settings, public.listings to anon, authenticated;
grant update on public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant insert, update on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant select on public.payments to authenticated;
grant select, insert, update on public.reviews to authenticated;
grant select, insert, update on public.claims to authenticated;
grant select, insert on public.claim_messages to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;
grant select on public.audit_log to authenticated;
grant select on public.booking_details, public.claim_details to authenticated;

revoke execute on function public.simulate_payment(uuid, text, text) from public, anon;
grant execute on function public.simulate_payment(uuid, text, text) to authenticated;

drop policy if exists "réglages: lire" on public.app_settings;
create policy "réglages: lire" on public.app_settings for select using (true);
drop policy if exists "réglages: modifier" on public.app_settings;
create policy "réglages: modifier" on public.app_settings for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "profil: lire" on public.profiles;
create policy "profil: lire" on public.profiles for select using (
  id = auth.uid() or public.is_admin()
  or exists (  -- un propriétaire voit le profil des clients qui ont réservé chez lui
    select 1 from public.bookings b join public.listings l on l.id = b.listing_id
    where b.client_id = profiles.id and l.owner_id = auth.uid())
  or exists (  -- un client voit le contact du propriétaire une fois la réservation confirmée
    select 1 from public.bookings b join public.listings l on l.id = b.listing_id
    where l.owner_id = profiles.id and b.client_id = auth.uid() and b.status in ('confirmed','completed'))
);
drop policy if exists "profil: modifier" on public.profiles;
create policy "profil: modifier" on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

drop policy if exists "annonces: lire" on public.listings;
create policy "annonces: lire" on public.listings for select
  using (status = 'published' or owner_id = auth.uid() or public.is_admin());
drop policy if exists "annonces: créer" on public.listings;
create policy "annonces: créer" on public.listings for insert
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role in ('owner','admin') and status = 'active'));
drop policy if exists "annonces: modifier" on public.listings;
create policy "annonces: modifier" on public.listings for update
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists "annonces: supprimer" on public.listings;
create policy "annonces: supprimer" on public.listings for delete using (public.is_admin());

drop policy if exists "réservations: lire" on public.bookings;
create policy "réservations: lire" on public.bookings for select using (
  client_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
);
drop policy if exists "réservations: créer" on public.bookings;
create policy "réservations: créer" on public.bookings for insert with check (client_id = auth.uid());
drop policy if exists "réservations: modifier" on public.bookings;
create policy "réservations: modifier" on public.bookings for update using (
  client_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid())
);

drop policy if exists "paiements: lire" on public.payments;
create policy "paiements: lire" on public.payments for select using (public.is_admin());

drop policy if exists "avis: lire" on public.reviews;
create policy "avis: lire" on public.reviews for select using (not hidden or author_id = auth.uid() or public.is_admin());
drop policy if exists "avis: créer" on public.reviews;
create policy "avis: créer" on public.reviews for insert with check (auth.uid() is not null);
drop policy if exists "avis: modérer" on public.reviews;
create policy "avis: modérer" on public.reviews for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "réclamations: lire" on public.claims;
create policy "réclamations: lire" on public.claims for select
  using (author_id = auth.uid() or respondent_id = auth.uid() or public.is_admin());
drop policy if exists "réclamations: créer" on public.claims;
create policy "réclamations: créer" on public.claims for insert with check (author_id = auth.uid());
drop policy if exists "réclamations: modifier" on public.claims;
create policy "réclamations: modifier" on public.claims for update
  using (author_id = auth.uid() or public.is_admin()) with check (author_id = auth.uid() or public.is_admin());

drop policy if exists "échanges: lire" on public.claim_messages;
create policy "échanges: lire" on public.claim_messages for select
  using (public.can_see_claim(claim_id) and (not internal or public.is_admin()));
drop policy if exists "échanges: écrire" on public.claim_messages;
create policy "échanges: écrire" on public.claim_messages for insert with check (public.can_see_claim(claim_id));

drop policy if exists "contact: envoyer" on public.contact_messages;
create policy "contact: envoyer" on public.contact_messages for insert with check (true);
drop policy if exists "contact: lire" on public.contact_messages;
create policy "contact: lire" on public.contact_messages for select using (public.is_admin());
drop policy if exists "contact: traiter" on public.contact_messages;
create policy "contact: traiter" on public.contact_messages for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "journal: lire" on public.audit_log;
create policy "journal: lire" on public.audit_log for select using (public.is_admin());

-- ---------------------------------------------------------------------
-- 11. Photos : lecture publique, chaque compte écrit dans son propre dossier.
--     5 Mo maximum par photo, formats image uniquement.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
  on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "photos: lire" on storage.objects;
create policy "photos: lire" on storage.objects for select using (bucket_id = 'photos');
drop policy if exists "photos: envoyer" on storage.objects;
create policy "photos: envoyer" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active());
drop policy if exists "photos: supprimer" on storage.objects;
create policy "photos: supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
