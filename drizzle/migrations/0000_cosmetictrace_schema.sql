create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('admin', 'produsen');

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  company_name text not null default '',
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ROLES
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own role read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- signup: first user becomes admin, the rest produsen
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, company_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'company_name',''));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles (user_id, role) values (new.id, 'produsen');
  end if;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid references public.profiles(id) on delete cascade,
  producer_name text not null default '',
  product_name text not null check (char_length(product_name) between 2 and 120),
  brand text not null check (char_length(brand) between 1 and 80),
  category text not null check (category in ('Facial Wash','Toner','Serum','Moisturizer','Sunscreen','Essence')),
  description text not null default '' check (char_length(description) <= 2000),
  ingredients text not null default '' check (char_length(ingredients) <= 3000),
  image_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "products read" on public.products for select to authenticated using (producer_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "products insert" on public.products for insert to authenticated with check (producer_id = auth.uid() and public.has_role(auth.uid(),'produsen'));
create policy "products update" on public.products for update to authenticated using (producer_id = auth.uid() or public.has_role(auth.uid(),'admin')) with check (producer_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "products delete" on public.products for delete to authenticated using (producer_id = auth.uid() or public.has_role(auth.uid(),'admin'));

-- BATCHES
create table public.production_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  batch_number text not null check (char_length(batch_number) between 2 and 40),
  production_date date not null,
  expiry_date date not null,
  ingredients_snapshot text not null check (char_length(ingredients_snapshot) between 1 and 3000),
  approval_status text not null default 'draft' check (approval_status in ('draft','menunggu','disetujui','ditolak')),
  blockchain_status text not null default 'belum' check (blockchain_status in ('belum','menunggu_pencatatan','tercatat','gagal')),
  rejection_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, batch_number),
  check (expiry_date > production_date)
);
grant select, insert, update, delete on public.production_batches to authenticated;
grant all on public.production_batches to service_role;
alter table public.production_batches enable row level security;

create or replace function public.owns_product(_product_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.products where id = _product_id and producer_id = auth.uid())
$$;
create or replace function public.owns_batch(_batch_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.production_batches b join public.products p on p.id = b.product_id where b.id = _batch_id and p.producer_id = auth.uid())
$$;

create policy "batches read" on public.production_batches for select to authenticated using (public.owns_product(product_id) or public.has_role(auth.uid(),'admin'));
create policy "batches insert" on public.production_batches for insert to authenticated with check (public.owns_product(product_id) and approval_status in ('draft','menunggu') and blockchain_status = 'belum');
create policy "batches update owner" on public.production_batches for update to authenticated using (public.owns_product(product_id) and approval_status in ('draft','ditolak')) with check (public.owns_product(product_id) and approval_status in ('draft','menunggu'));
create policy "batches update admin" on public.production_batches for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "batches delete" on public.production_batches for delete to authenticated using ((public.owns_product(product_id) and approval_status in ('draft','ditolak')) or public.has_role(auth.uid(),'admin'));

-- guard: non-admin users cannot touch blockchain status or edit approved data
create or replace function public.guard_batch_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null or public.has_role(auth.uid(),'admin') then return new; end if;
  if new.blockchain_status is distinct from old.blockchain_status or new.rejection_note is distinct from old.rejection_note and new.approval_status <> 'menunggu' then
    raise exception 'Produsen tidak dapat mengubah status blockchain atau catatan admin';
  end if;
  if old.approval_status in ('disetujui','menunggu') then
    raise exception 'Batch yang sedang diperiksa atau telah disetujui tidak dapat diubah';
  end if;
  return new;
end; $$;
create trigger guard_batch_update before update on public.production_batches for each row execute function public.guard_batch_update();

create or replace function public.guard_product_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null or public.has_role(auth.uid(),'admin') then return new; end if;
  new.producer_id := old.producer_id;
  if exists (select 1 from public.production_batches where product_id = old.id and approval_status = 'disetujui') then
    raise exception 'Produk dengan batch yang telah disetujui tidak dapat diubah';
  end if;
  return new;
end; $$;
create trigger guard_product_update before update on public.products for each row execute function public.guard_product_update();

-- LOCAL KNOWLEDGE (public read)
create table public.local_knowledge (
  id uuid primary key default gen_random_uuid(),
  ingredient_name text not null unique check (char_length(ingredient_name) between 2 and 120),
  alternative_names text[] not null default '{}',
  local_origin text not null default '',
  description text not null default '',
  traditional_use text not null default '',
  "references" text not null default '',
  evidence_note text not null default '',
  created_at timestamptz not null default now()
);
grant select on public.local_knowledge to anon;
grant select, insert, update, delete on public.local_knowledge to authenticated;
grant all on public.local_knowledge to service_role;
alter table public.local_knowledge enable row level security;
create policy "lk read" on public.local_knowledge for select to anon, authenticated using (true);
create policy "lk admin insert" on public.local_knowledge for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "lk admin update" on public.local_knowledge for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "lk admin delete" on public.local_knowledge for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- AI ANALYSIS
create table public.ai_analysis (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.production_batches(id) on delete cascade,
  analysis_result jsonb not null default '{}',
  recognized_ingredients jsonb not null default '[]',
  local_knowledge_matches jsonb not null default '[]',
  unknown_ingredients jsonb not null default '[]',
  engine text not null default 'knowledge_base',
  created_at timestamptz not null default now()
);
grant select, insert on public.ai_analysis to authenticated;
grant all on public.ai_analysis to service_role;
alter table public.ai_analysis enable row level security;
create policy "ai read" on public.ai_analysis for select to authenticated using (public.owns_batch(batch_id) or public.has_role(auth.uid(),'admin'));
create policy "ai insert" on public.ai_analysis for insert to authenticated with check (public.owns_batch(batch_id) or public.has_role(auth.uid(),'admin'));

-- BLOCKCHAIN RECORDS (written only through record function)
create table public.blockchain_records (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.production_batches(id) on delete cascade,
  data_hash text not null,
  transaction_hash text,
  network_name text not null,
  network_mode text not null default 'demo' check (network_mode in ('demo','testnet')),
  transaction_status text not null check (transaction_status in ('simulasi_tercatat','tercatat','gagal')),
  recorded_at timestamptz not null default now()
);
grant select on public.blockchain_records to authenticated;
grant all on public.blockchain_records to service_role;
alter table public.blockchain_records enable row level security;
create policy "bc read" on public.blockchain_records for select to authenticated using (public.owns_batch(batch_id) or public.has_role(auth.uid(),'admin'));

-- APPROVAL LOGS
create table public.approval_logs (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.production_batches(id) on delete cascade,
  admin_id uuid references public.profiles(id) on delete set null,
  decision text not null check (decision in ('diajukan','disetujui','ditolak','dicatat')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
grant select on public.approval_logs to authenticated;
grant all on public.approval_logs to service_role;
alter table public.approval_logs enable row level security;
create policy "al read" on public.approval_logs for select to authenticated using (public.owns_batch(batch_id) or public.has_role(auth.uid(),'admin'));

-- log submission automatically
create or replace function public.log_submission()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.approval_status = 'menunggu' and (tg_op = 'INSERT' or old.approval_status is distinct from 'menunggu') then
    insert into public.approval_logs (batch_id, admin_id, decision, notes) values (new.id, null, 'diajukan', 'Diajukan oleh produsen');
  end if;
  return new;
end; $$;
create trigger log_submission after insert or update on public.production_batches for each row execute function public.log_submission();

-- VERIFICATION LOGS
create table public.verification_logs (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.production_batches(id) on delete cascade,
  verification_status text not null check (verification_status in ('sesuai','tidak_sesuai','belum_tercatat','tidak_ditemukan')),
  verified_at timestamptz not null default now()
);
grant select on public.verification_logs to authenticated;
grant all on public.verification_logs to service_role;
alter table public.verification_logs enable row level security;
create policy "vl read" on public.verification_logs for select to authenticated using (public.has_role(auth.uid(),'admin') or (batch_id is not null and public.owns_batch(batch_id)));

-- HASH (SHA-256 of a canonical representation)
create or replace function public.batch_canonical(_batch_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'batch_id', b.id, 'product_id', p.id, 'product_name', p.product_name, 'brand', p.brand,
    'category', p.category, 'batch_number', b.batch_number,
    'production_date', b.production_date::text, 'expiry_date', b.expiry_date::text,
    'ingredients', b.ingredients_snapshot)::text
  from public.production_batches b join public.products p on p.id = b.product_id where b.id = _batch_id
$$;
create or replace function public.compute_batch_hash(_batch_id uuid)
returns text language sql stable security definer set search_path = public, extensions as $$
  select encode(extensions.digest(public.batch_canonical(_batch_id), 'sha256'), 'hex')
$$;
revoke execute on function public.batch_canonical(uuid) from anon;

-- ADMIN REVIEW
create or replace function public.review_batch(_batch_id uuid, _decision text, _notes text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Hanya admin'; end if;
  if _decision not in ('disetujui','ditolak') then raise exception 'Keputusan tidak valid'; end if;
  if _decision = 'ditolak' and coalesce(trim(_notes),'') = '' then raise exception 'Alasan penolakan wajib diisi'; end if;
  if not exists (select 1 from public.production_batches where id = _batch_id and approval_status = 'menunggu') then
    raise exception 'Batch tidak dalam status menunggu persetujuan'; end if;
  update public.production_batches set approval_status = _decision,
    blockchain_status = case when _decision = 'disetujui' then 'menunggu_pencatatan' else 'belum' end,
    rejection_note = case when _decision = 'ditolak' then _notes else null end
  where id = _batch_id;
  insert into public.approval_logs (batch_id, admin_id, decision, notes) values (_batch_id, auth.uid(), _decision, coalesce(_notes,''));
end; $$;
revoke execute on function public.review_batch(uuid,text,text) from anon;

-- DEMO-MODE BLOCKCHAIN RECORDING (simulated, clearly labeled)
create or replace function public.record_batch_demo(_batch_id uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare h text; tx text; rec public.blockchain_records;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Hanya admin'; end if;
  if not exists (select 1 from public.production_batches where id = _batch_id and approval_status = 'disetujui') then
    raise exception 'Batch harus disetujui sebelum dicatat'; end if;
  h := public.compute_batch_hash(_batch_id);
  tx := '0xsim' || substr(encode(extensions.digest(h || clock_timestamp()::text || gen_random_uuid()::text, 'sha256'),'hex'),1,60);
  insert into public.blockchain_records (batch_id, data_hash, transaction_hash, network_name, network_mode, transaction_status)
  values (_batch_id, h, tx, 'CosmeticTrace Demo Chain (Simulasi)', 'demo', 'simulasi_tercatat') returning * into rec;
  update public.production_batches set blockchain_status = 'tercatat' where id = _batch_id;
  insert into public.approval_logs (batch_id, admin_id, decision, notes) values (_batch_id, auth.uid(), 'dicatat', 'Hash dicatat dalam Demo Mode (simulasi)');
  return to_jsonb(rec);
end; $$;
revoke execute on function public.record_batch_demo(uuid) from anon;

-- PUBLIC VERIFY (safe fields only)
create or replace function public.verify_batch(_batch_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare b record; latest public.blockchain_records; cur text; st text; ai jsonb; hist jsonb;
begin
  select pb.id, pb.batch_number, pb.production_date, pb.expiry_date, pb.ingredients_snapshot, pb.approval_status, pb.blockchain_status,
         p.product_name, p.brand, p.category, p.description, p.image_url, p.producer_name, p.is_demo
  into b from public.production_batches pb join public.products p on p.id = pb.product_id
  where pb.id = _batch_id and pb.approval_status = 'disetujui';
  if not found then
    insert into public.verification_logs (batch_id, verification_status) values (null, 'tidak_ditemukan');
    return jsonb_build_object('status','tidak_ditemukan');
  end if;
  select * into latest from public.blockchain_records where batch_id = _batch_id and transaction_status <> 'gagal' order by recorded_at desc limit 1;
  if latest.id is null then st := 'belum_tercatat';
  else cur := public.compute_batch_hash(_batch_id); st := case when cur = latest.data_hash then 'sesuai' else 'tidak_sesuai' end; end if;
  insert into public.verification_logs (batch_id, verification_status) values (_batch_id, st);
  select analysis_result into ai from public.ai_analysis where batch_id = _batch_id order by created_at desc limit 1;
  select coalesce(jsonb_agg(jsonb_build_object('data_hash',r.data_hash,'transaction_hash',r.transaction_hash,'network_name',r.network_name,'network_mode',r.network_mode,'transaction_status',r.transaction_status,'recorded_at',r.recorded_at) order by r.recorded_at desc),'[]')
    into hist from public.blockchain_records r where r.batch_id = _batch_id;
  return jsonb_build_object('status', st, 'current_hash', cur,
    'batch', jsonb_build_object('id',b.id,'batch_number',b.batch_number,'production_date',b.production_date,'expiry_date',b.expiry_date,'ingredients',b.ingredients_snapshot,'blockchain_status',b.blockchain_status),
    'product', jsonb_build_object('product_name',b.product_name,'brand',b.brand,'category',b.category,'description',b.description,'image_url',b.image_url,'producer_name',b.producer_name,'is_demo',b.is_demo),
    'ai', ai, 'records', hist);
end; $$;
grant execute on function public.verify_batch(uuid) to anon, authenticated;

create or replace function public.search_batches(_q text)
returns table (batch_id uuid, batch_number text, product_name text, brand text, category text, blockchain_status text, is_demo boolean)
language sql stable security definer set search_path = public as $$
  select pb.id, pb.batch_number, p.product_name, p.brand, p.category, pb.blockchain_status, p.is_demo
  from public.production_batches pb join public.products p on p.id = pb.product_id
  where pb.approval_status = 'disetujui' and char_length(trim(_q)) >= 2
    and (p.product_name ilike '%' || trim(_q) || '%' or pb.batch_number ilike '%' || trim(_q) || '%' or p.brand ilike '%' || trim(_q) || '%')
  order by p.product_name limit 20
$$;
grant execute on function public.search_batches(text) to anon, authenticated;

-- ===== DEMO DATA (SIMULASI — bukan produk/produsen nyata) =====
insert into public.local_knowledge (ingredient_name, alternative_names, local_origin, description, traditional_use, "references", evidence_note) values
('Lidah Buaya', array['Aloe Vera','Aloe Barbadensis Leaf Extract','Aloe Vera Extract'], 'Dibudidayakan luas di Indonesia, antara lain Pontianak (Kalimantan Barat).', 'Tanaman sukulen yang gel daunnya umum digunakan sebagai bahan pelembap dalam produk perawatan kulit.', 'Secara tradisional gel daunnya dioleskan pada kulit dan rambut.', 'Surjushe A. et al. (2008). Aloe vera: a short review. Indian J Dermatol 53(4).', 'Bukti klinis bervariasi; informasi ini bukan klaim khasiat atau keamanan.'),
('Bengkoang', array['Pachyrhizus Erosus Root Extract','Jicama','Yam Bean'], 'Umbi yang banyak ditanam di Jawa dan Sumatra.', 'Ekstrak umbi bengkoang digunakan pada beberapa produk perawatan kulit sebagai bahan kosmetik.', 'Masyarakat menggunakan parutan bengkoang sebagai masker wajah tradisional.', 'Lukitaningsih E. (2009). Studi bahan aktif bengkoang. Universitas Gadjah Mada.', 'Bukti ilmiah terbatas; tidak menyiratkan efek tertentu pada kulit.'),
('Kunyit', array['Curcuma Longa Root Extract','Turmeric','Curcuma Longa'], 'Rimpang asli Asia Tenggara, bagian penting jamu Nusantara.', 'Rimpang berwarna kuning yang mengandung kurkuminoid, dipakai sebagai bahan kosmetik dan pewarna alami.', 'Digunakan dalam lulur dan jamu tradisional Jawa.', 'Vaughn AR et al. (2016). Effects of Turmeric on Skin Health. Phytother Res 30(8).', 'Sebagian besar studi berskala kecil; bukan klaim medis.'),
('Kopi', array['Coffea Arabica Seed Extract','Coffee Extract','Coffea Robusta Seed Extract'], 'Indonesia termasuk produsen kopi besar dunia (Gayo, Toraja, Kintamani).', 'Ekstrak atau bubuk biji kopi digunakan dalam produk pembersih dan scrub.', 'Ampas kopi digunakan sebagai lulur atau scrub tradisional.', 'Rodrigues F. et al. (2015). Coffee in cosmetics. Food Res Int.', 'Bukti terbatas; tidak menunjukkan keamanan atau khasiat khusus.'),
('Minyak Kelapa', array['Cocos Nucifera Oil','Coconut Oil','Virgin Coconut Oil'], 'Kelapa tumbuh di hampir seluruh pesisir Indonesia.', 'Minyak nabati yang digunakan sebagai emolien dalam kosmetik.', 'Digunakan untuk perawatan rambut dan kulit secara turun-temurun.', 'Agero AL, Verallo-Rowell VM (2004). Dermatitis 15(3).', 'Hasil penelitian bervariasi antar individu; bukan klaim medis.');

insert into public.products (id, producer_id, producer_name, product_name, brand, category, description, ingredients, image_url, is_demo) values
('11111111-1111-1111-1111-111111111111', null, 'PT NusaSkin Simulasi', 'Nusantara Aloe Vera Gel', 'NusaSkin', 'Moisturizer', 'Gel pelembap berbahan lidah buaya. (DATA SIMULASI)', 'Aloe Vera Extract, Glycerin, Aqua', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800', true),
('22222222-2222-2222-2222-222222222222', null, 'PT NusaSkin Simulasi', 'Bengkoang Brightening Toner', 'NusaSkin', 'Toner', 'Toner dengan ekstrak bengkoang. (DATA SIMULASI)', 'Aqua, Pachyrhizus Erosus Root Extract, Butylene Glycol, Niacinamide', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800', true),
('33333333-3333-3333-3333-333333333333', null, 'CV Rempah Ayu Simulasi', 'Kunyit Glow Serum', 'Rempah Ayu', 'Serum', 'Serum dengan ekstrak kunyit. (DATA SIMULASI)', 'Aqua, Curcuma Longa Root Extract, Glycerin, Phenoxyethanol', 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=800', true),
('44444444-4444-4444-4444-444444444444', null, 'CV Rempah Ayu Simulasi', 'Kopi Gayo Facial Wash', 'Rempah Ayu', 'Facial Wash', 'Sabun wajah dengan ekstrak kopi. (DATA SIMULASI)', 'Aqua, Coffea Arabica Seed Extract, Cocos Nucifera Oil, Sodium Cocoyl Isethionate', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800', true);

insert into public.production_batches (id, product_id, batch_number, production_date, expiry_date, ingredients_snapshot, approval_status, blockchain_status) values
('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'NS-2026-001', '2026-10-01', '2028-10-01', 'Aloe Vera Extract, Glycerin, Aqua', 'disetujui', 'tercatat'),
('aaaaaaaa-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'NS-2026-002', '2026-10-05', '2028-10-05', 'Aqua, Pachyrhizus Erosus Root Extract, Butylene Glycol, Niacinamide', 'menunggu', 'belum'),
('aaaaaaaa-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'RA-2026-010', '2026-09-15', '2028-09-15', 'Aqua, Curcuma Longa Root Extract, Glycerin, Phenoxyethanol', 'disetujui', 'menunggu_pencatatan'),
('aaaaaaaa-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', 'RA-2026-020', '2026-08-20', '2028-08-20', 'Aqua, Coffea Arabica Seed Extract, Cocos Nucifera Oil, Sodium Cocoyl Isethionate', 'disetujui', 'tercatat');

insert into public.blockchain_records (batch_id, data_hash, transaction_hash, network_name, network_mode, transaction_status)
select id, public.compute_batch_hash(id), '0xsim' || substr(encode(extensions.digest(id::text || 'demo', 'sha256'),'hex'),1,60), 'CosmeticTrace Demo Chain (Simulasi)', 'demo', 'simulasi_tercatat'
from public.production_batches where id in ('aaaaaaaa-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000004');

insert into public.approval_logs (batch_id, admin_id, decision, notes) values
('aaaaaaaa-0000-0000-0000-000000000001', null, 'disetujui', 'Data simulasi'),
('aaaaaaaa-0000-0000-0000-000000000003', null, 'disetujui', 'Data simulasi'),
('aaaaaaaa-0000-0000-0000-000000000004', null, 'disetujui', 'Data simulasi');

-- simulate tampering after recording (integrity test)
update public.production_batches set ingredients_snapshot = 'Aqua, Coffea Arabica Seed Extract, Sodium Lauryl Sulfate, Fragrance'
where id = 'aaaaaaaa-0000-0000-0000-000000000004';
