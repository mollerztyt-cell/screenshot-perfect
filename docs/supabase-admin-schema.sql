-- Vyron Launcher — banco do painel admin (Supabase)
-- =====================================================
-- COMO LIGAR (uma vez só):
-- 1. Crie o projeto no Supabase e rode este arquivo inteiro no SQL Editor.
--    (No Lovable, peça pra ele aplicar este schema — a pasta
--    supabase/migrations é gerenciada por ele, não edite na mão.)
-- 2. Authentication > Users: crie as contas admin (e-mail + senha forte).
-- 3. Vincule cada admin em admin_accounts (este arquivo já vincula
--    bielpxl7@gmail.com e arjun.sharmalakh@gmail.com se existirem).
-- 4. No app (Lovable > Secrets / .env), ponha:
--      VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
--      VITE_SUPABASE_ANON_KEY=<chave pública anon/publishable>
--      VITE_VYRON_ADMIN_EMAIL=<seu e-mail>
--    NUNCA ponha a service_role no app: ela ignora todas as travas.
--
-- Segurança: RLS ligado em tudo. Conteúdo ativo (banners, jogos,
-- vídeos, aviso) é leitura pública; escrita é só das contas admin.
-- Licenças e chats: cada pessoa vê os seus; admin vê todos.

create extension if not exists pgcrypto;

-- ---------- Contas admin ----------
create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  -- Hash da senha manual do dono principal (só pedida em /admin pra ele).
  -- Nunca sai do banco: a conferência é por verificar_senha_admin, abaixo.
  senha_hash text,
  created_at timestamptz not null default now()
);

-- Migração de banco antigo: admin_accounts era singleton (id boolean,
-- só uma linha). Troca o id pra uuid pra aceitar o segundo admin,
-- sem apagar a linha existente.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'admin_accounts'
      and column_name = 'id' and data_type = 'boolean'
  ) then
    alter table public.admin_accounts drop constraint if exists admin_accounts_pkey;
    alter table public.admin_accounts alter column id drop default;
    alter table public.admin_accounts
      alter column id type uuid using gen_random_uuid();
    alter table public.admin_accounts alter column id set default gen_random_uuid();
    alter table public.admin_accounts add primary key (id);
  end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_accounts where user_id = auth.uid()
  );
$$;

alter table public.admin_accounts enable row level security;
drop policy if exists "admin ve a propria linha" on public.admin_accounts;
create policy "admin ve a propria linha"
  on public.admin_accounts for select
  using (user_id = auth.uid());
-- Sem policy de insert/update/delete: só pelo SQL Editor (você).

-- ---------- Perfis ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  tag text,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "perfil proprio ou admin" on public.profiles;
create policy "perfil proprio ou admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "editar o proprio perfil" on public.profiles;
create policy "editar o proprio perfil"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());
drop policy if exists "admin edita perfis" on public.profiles;
create policy "admin edita perfis"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Ninguém troca o próprio e-mail no perfil pra se passar por outra conta.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, tag, avatar_url) on public.profiles to authenticated;

-- Perfil nasce junto com a conta.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Licenças (o que cada conta tem direito) ----------
create table if not exists public.entitlements (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null check (product_id in ('comfort', 'mobile', 'vyron-steam', 'expansoes', 'licenca')),
  active boolean not null default true,
  source text, -- 'compra', 'admin', 'chave', 'combo'...
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.entitlements enable row level security;
drop policy if exists "licencas proprias ou admin" on public.entitlements;
create policy "licencas proprias ou admin"
  on public.entitlements for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin edita licencas" on public.entitlements;
create policy "admin edita licencas"
  on public.entitlements for all
  using (public.is_admin())
  with check (public.is_admin());
-- Compra de verdade entra por webhook do pagamento com service_role
-- no servidor (nunca pelo app), gravando aqui com source='compra'.

create table if not exists public.license_keys (
  key text primary key,
  product_id text not null check (product_id in ('comfort', 'mobile', 'vyron-steam', 'expansoes', 'licenca')),
  active boolean not null default true,
  redeemed_by uuid references auth.users (id),
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.license_keys enable row level security;
drop policy if exists "admin gerencia chaves" on public.license_keys;
create policy "admin gerencia chaves"
  on public.license_keys for all
  using (public.is_admin())
  with check (public.is_admin());
-- Resgate de chave: função no servidor (service_role) valida e grava
-- o entitlement; a chave nunca é legível pelo app.

-- ---------- Conteúdo do painel (leitura pública do ativo) ----------
create table if not exists public.home_banners (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  cta text not null default '',
  href text not null default '/consoles',
  art_url text not null,
  position text not null default '50% center',
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.catalog_overrides (
  id text primary key,
  console_key text not null,
  action text not null check (action in ('add', 'hide')),
  title text not null,
  cover_url text not null default '',
  download_url text not null default '',
  badge text not null default 'Grátis' check (badge in ('Grátis', 'Stars Pack')),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_videos (
  key text primary key,
  title text not null,
  url text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.site_videos (key, title) values
  ('vsl-vyron-steam', 'VSL do Vyron Steam'),
  ('tutorial-celular', 'Tutorial Jogar no celular'),
  ('tutorial-multiplayer', 'Tutorial do Multiplayer')
on conflict (key) do nothing;

create table if not exists public.announcements (
  id text primary key,
  title text not null,
  body text not null default '',
  link_label text not null default '',
  link_href text not null default '',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Leitura: todo mundo vê o conteúdo (o app filtra active);
-- escrita: só a conta admin.
do $$
declare t text;
begin
  foreach t in array array['home_banners', 'catalog_overrides', 'site_videos', 'announcements', 'site_settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "leitura publica" on public.%I', t);
    execute format('create policy "leitura publica" on public.%I for select using (true)', t);
    execute format('drop policy if exists "admin escreve" on public.%I', t);
    execute format('create policy "admin escreve" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- ---------- Chats ----------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (conversation_id, user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx
  on public.messages (conversation_id, created_at);
create index if not exists messages_created_idx
  on public.messages (created_at desc);

create or replace function public.is_conversation_member(conv uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conv and user_id = auth.uid()
  );
$$;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists "membros ou admin veem conversa" on public.conversations;
create policy "membros ou admin veem conversa"
  on public.conversations for select
  using (public.is_conversation_member(id) or public.is_admin());
drop policy if exists "logado cria conversa" on public.conversations;
create policy "logado cria conversa"
  on public.conversations for insert
  with check (auth.uid() is not null);

drop policy if exists "membros ou admin veem membros" on public.conversation_members;
create policy "membros ou admin veem membros"
  on public.conversation_members for select
  using (public.is_conversation_member(conversation_id) or public.is_admin());
drop policy if exists "admin gerencia membros" on public.conversation_members;
create policy "admin gerencia membros"
  on public.conversation_members for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "membros ou admin leem mensagens" on public.messages;
create policy "membros ou admin leem mensagens"
  on public.messages for select
  using (public.is_conversation_member(conversation_id) or public.is_admin());
drop policy if exists "membro manda mensagem" on public.messages;
create policy "membro manda mensagem"
  on public.messages for insert
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
drop policy if exists "admin apaga mensagem" on public.messages;
create policy "admin apaga mensagem"
  on public.messages for delete
  using (public.is_admin());

-- ---------- Auditoria do painel ----------
create table if not exists public.admin_audit (
  id bigint generated always as identity primary key,
  admin_id uuid not null default auth.uid(),
  action text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_audit enable row level security;
drop policy if exists "admin registra e le auditoria" on public.admin_audit;
create policy "admin registra e le auditoria"
  on public.admin_audit for all
  using (public.is_admin())
  with check (public.is_admin() and admin_id = auth.uid());

-- ---------- Trava de PC (placa-mãe) ----------
-- O app usa a placa-mãe como chave de cada e-mail: só o PC que entrou
-- primeiro abre a conta. "Liberar PC" no painel admin chama esta função:
-- a conta volta a ficar livre, o PC antigo cai, e o próximo PC que entrar
-- com o e-mail vira o dono. O texto da senha livre tem que ser igual ao
-- freeKey de src/components/arena/login/login-auth.tsx.
create or replace function public.liberar_pc(conta uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  endereco text;
begin
  if not public.is_admin() then
    raise exception 'Só a conta admin pode liberar um PC.';
  end if;
  -- A conta admin entra com senha própria: nunca pode ficar livre.
  if exists (select 1 from public.admin_accounts where user_id = conta) then
    raise exception 'A conta admin não usa trava de PC.';
  end if;
  select lower(email) into endereco from auth.users where id = conta;
  if endereco is null then
    raise exception 'Conta não encontrada.';
  end if;
  update auth.users
    set encrypted_password = extensions.crypt(
          'Vy1!livre-' || left(encode(extensions.digest('vyron-livre|' || endereco, 'sha256'), 'hex'), 40),
          extensions.gen_salt('bf')
        ),
        updated_at = now()
    where id = conta;
  delete from auth.sessions where user_id = conta;
end;
$$;
revoke all on function public.liberar_pc(uuid) from public, anon;
grant execute on function public.liberar_pc(uuid) to authenticated;

-- ---------- Compras anteriores (vyron_purchases) ----------
-- Tabela que já existia (clientes antigos do Vyron Steam). Cada cliente
-- lê só a compra do próprio e-mail; o admin lê todas (aba Contas).
-- Compra 'paid' libera o Vyron Steam no login (syncEntitlementsToLocal).
do $$
begin
  if to_regclass('public.vyron_purchases') is not null then
    execute 'alter table public.vyron_purchases enable row level security';
    execute 'grant select on public.vyron_purchases to authenticated';
    execute 'drop policy if exists "admin le compras" on public.vyron_purchases';
    execute 'drop policy if exists "cliente le a propria compra" on public.vyron_purchases';
    execute $p$create policy "cliente le a propria compra"
      on public.vyron_purchases for select to authenticated
      using (
        public.is_admin()
        or lower(customer_email) = lower(auth.jwt() ->> 'email')
      )$p$;
  end if;
end $$;

-- ---------- Trava de entrada: só compra ou conta manual ----------
-- O login chama esta função antes de criar conta nova. Ela só devolve
-- sim/não, sem expor compra nem dado de ninguém.
create or replace function public.email_pode_entrar(endereco text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  alvo text := lower(btrim(coalesce(endereco, '')));
  achou boolean := false;
begin
  if alvo = '' then return false; end if;
  if alvo in ('bielpxl7@gmail.com', 'arjun.sharmalakh@gmail.com') then return true; end if;
  -- Conta já existente / adicionada manualmente pelo dono.
  if exists (select 1 from auth.users where lower(email) = alvo) then return true; end if;
  if exists (select 1 from public.profiles where lower(email) = alvo) then return true; end if;
  -- Cliente antigo que comprou (vyron_purchases pago e no prazo).
  if to_regclass('public.vyron_purchases') is not null then
    execute 'select exists (
      select 1 from public.vyron_purchases
      where lower(btrim(customer_email)) = $1
        and lower(btrim(payment_status)) = ''paid''
        and coalesce(to_jsonb(vyron_purchases) ->> ''access_expires_at'', ''infinity'')::timestamptz > now()
    )' into achou using alvo;
    if achou then return true; end if;
  end if;
  -- Compra nova paga no checkout.
  if to_regclass('public.pedidos') is not null then
    execute 'select exists (
      select 1 from public.pedidos
      where lower(btrim(email)) = $1 and status = ''pago''
    )' into achou using alvo;
    if achou then return true; end if;
  end if;
  return false;
end;
$$;
revoke all on function public.email_pode_entrar(text) from public;
grant execute on function public.email_pode_entrar(text) to anon, authenticated;

-- ---------- Senha manual do dono, só em /admin ----------
-- O dono entra no Vyron só com o e-mail, igual todo mundo: a senha dele
-- no Auth é a livre (derivada do e-mail). A senha manual que ele escolheu
-- vira trava só do painel: fica guardada como hash em admin_accounts e é
-- conferida por esta função, sem o hash sair do banco.
-- ORDEM IMPORTA ao migrar: 1) coluna, 2) copiar o hash atual do Auth,
-- 3) função e permissões, 4) só então resetar a senha do Auth pra livre.
-- O coalesce no passo 2 impede rodar de novo e sobrescrever a senha
-- manual com o hash da livre depois do reset.
alter table public.admin_accounts add column if not exists senha_hash text;

update public.admin_accounts a
set senha_hash = coalesce(a.senha_hash, u.encrypted_password)
from auth.users u
where u.id = a.user_id
  and lower(u.email) = 'bielpxl7@gmail.com';

create or replace function public.verificar_senha_admin(senha text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if senha is null or senha = '' then return false; end if;
  return exists (
    select 1
    from public.admin_accounts a
    join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid()
      and lower(u.email) in ('bielpxl7@gmail.com', 'arjun.sharmalakh@gmail.com')
      and a.senha_hash is not null
      and extensions.crypt(senha, a.senha_hash) = a.senha_hash
  );
end;
$$;
revoke all on function public.verificar_senha_admin(text) from public, anon;
grant execute on function public.verificar_senha_admin(text) to authenticated;

-- O hash não pode ser lido pela API: só as colunas de identificação.
revoke select on public.admin_accounts from anon, authenticated;
grant select (id, user_id, created_at) on public.admin_accounts to authenticated;

-- Reset da senha do Auth do dono pra livre (igual ao freeKey do login):
-- a partir daqui ele entra no Vyron só com o e-mail, e a manual só vale
-- na tela do painel. Derruba as sessões abertas: ele entra de novo.
update auth.users
set encrypted_password = extensions.crypt(
      'Vy1!livre-' || left(encode(extensions.digest('vyron-livre|bielpxl7@gmail.com', 'sha256'), 'hex'), 40),
      extensions.gen_salt('bf')
    ),
    updated_at = now()
where lower(email) = 'bielpxl7@gmail.com'
  -- Só reseta depois que o hash manual foi copiado (passo 2): sem isso,
  -- rodar o schema antes de vincular o admin apagaria a senha manual.
  and exists (
    select 1 from public.admin_accounts a
    where a.user_id = auth.users.id and a.senha_hash is not null
  );
delete from auth.sessions
where user_id in (
  select a.user_id from public.admin_accounts a
  join auth.users u on u.id = a.user_id
  where lower(u.email) = 'bielpxl7@gmail.com' and a.senha_hash is not null
);

-- ---------- Segundo admin: arjun.sharmalakh@gmail.com ----------
-- Vincula se a conta já existir. Se ainda não existir, ele entra uma vez
-- só com o e-mail (email_pode_entrar libera) e este trecho é rodado de novo.
-- Sem senha manual separada: o painel abre com a sessão autenticada dele
-- + esta linha em admin_accounts (is_admin). A senha do Auth fica a livre
-- e sem trava de PC, igual ao dono principal.
insert into public.admin_accounts (user_id)
select id from auth.users
where lower(email) = 'arjun.sharmalakh@gmail.com'
on conflict (user_id) do nothing;

update auth.users
set encrypted_password = extensions.crypt(
      'Vy1!livre-' || left(encode(extensions.digest('vyron-livre|arjun.sharmalakh@gmail.com', 'sha256'), 'hex'), 40),
      extensions.gen_salt('bf')
    ),
    updated_at = now()
where lower(email) = 'arjun.sharmalakh@gmail.com'
  and exists (
    select 1 from public.admin_accounts a where a.user_id = auth.users.id
  );
delete from auth.sessions
where user_id in (
  select a.user_id from public.admin_accounts a
  join auth.users u on u.id = a.user_id
  where lower(u.email) = 'arjun.sharmalakh@gmail.com'
);

-- ---------- VINCULAR OUTRA CONTA ADMIN (opcional) ----------
-- insert into public.admin_accounts (user_id)
-- select id from auth.users where email = 'SEU-EMAIL@exemplo.com'
-- on conflict (user_id) do nothing;

-- Download nativo: link direto do arquivo do jogo (armazenamento do Vyron).
alter table public.catalog_overrides add column if not exists download_url text not null default '';

-- ---------- Amigos de verdade (pedidos + chat) ----------
-- friend_requests: pending = pedido, accepted = amizade (uma linha pros
-- dois sentidos). Recusar/cancelar/desfazer apaga a linha.
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  receiver_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_id <> receiver_id),
  unique (sender_id, receiver_id)
);
create index if not exists friend_requests_receiver_idx
  on public.friend_requests (receiver_id, status);
create index if not exists friend_requests_sender_idx
  on public.friend_requests (sender_id, status);

-- Ninguém troca os ids nem aceita o próprio pedido: update só de
-- pending pra accepted, feito por quem recebeu.
create or replace function public.friend_requests_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sender_id <> old.sender_id or new.receiver_id <> old.receiver_id then
    raise exception 'Pedido de amizade não muda de dono.';
  end if;
  if not (old.status = 'pending' and new.status = 'accepted' and auth.uid() = old.receiver_id) then
    raise exception 'Só quem recebeu pode aceitar o pedido.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists friend_requests_guard on public.friend_requests;
create trigger friend_requests_guard
  before update on public.friend_requests
  for each row execute function public.friend_requests_guard();

alter table public.friend_requests enable row level security;
drop policy if exists "pedidos meus ou admin" on public.friend_requests;
create policy "pedidos meus ou admin"
  on public.friend_requests for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_admin());
drop policy if exists "mando meu pedido" on public.friend_requests;
create policy "mando meu pedido"
  on public.friend_requests for insert to authenticated
  with check (sender_id = auth.uid() and status = 'pending');
drop policy if exists "aceito pedido recebido" on public.friend_requests;
create policy "aceito pedido recebido"
  on public.friend_requests for update to authenticated
  using (receiver_id = auth.uid() and status = 'pending')
  with check (receiver_id = auth.uid() and status = 'accepted');
drop policy if exists "apago relacao minha" on public.friend_requests;
create policy "apago relacao minha"
  on public.friend_requests for delete to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_admin());
grant select, insert, update, delete on public.friend_requests to authenticated;

-- Busca de pessoas por nome ou nome#tag, sem expor e-mail de ninguém.
create or replace function public.buscar_perfis(termo text)
returns table (id uuid, display_name text, tag text, avatar_url text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.tag, p.avatar_url
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (
      p.display_name ilike '%' || btrim(termo) || '%'
      or (p.display_name || '#' || coalesce(p.tag, '')) ilike '%' || btrim(termo) || '%'
    )
  order by p.display_name
  limit 20;
$$;
revoke all on function public.buscar_perfis(text) from public, anon;
grant execute on function public.buscar_perfis(text) to authenticated;

-- Nome/tag/foto públicos de uma lista de contas (amigos e pedidos).
create or replace function public.perfis_publicos(ids uuid[])
returns table (id uuid, display_name text, tag text, avatar_url text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.tag, p.avatar_url
  from public.profiles p
  where auth.uid() is not null and p.id = any (ids);
$$;
revoke all on function public.perfis_publicos(uuid[]) from public, anon;
grant execute on function public.perfis_publicos(uuid[]) to authenticated;

-- Abre (ou acha) a conversa 1x1 com um amigo aceito. Sem amizade, recusa.
create or replace function public.abrir_conversa(outro uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  eu uuid := auth.uid();
  conversa uuid;
begin
  if eu is null or outro is null or outro = eu then
    raise exception 'Conversa inválida.';
  end if;
  if not exists (
    select 1 from public.friend_requests
    where status = 'accepted'
      and ((sender_id = eu and receiver_id = outro)
        or (sender_id = outro and receiver_id = eu))
  ) then
    raise exception 'Só dá pra conversar com amigo aceito.';
  end if;
  select cm.conversation_id into conversa
  from public.conversation_members cm
  where cm.user_id = eu
    and exists (
      select 1 from public.conversation_members o
      where o.conversation_id = cm.conversation_id and o.user_id = outro
    )
    and (select count(*) from public.conversation_members t
         where t.conversation_id = cm.conversation_id) = 2
  limit 1;
  if conversa is null then
    insert into public.conversations default values returning id into conversa;
    insert into public.conversation_members (conversation_id, user_id)
    values (conversa, eu), (conversa, outro);
  end if;
  return conversa;
end;
$$;
revoke all on function public.abrir_conversa(uuid) from public, anon;
grant execute on function public.abrir_conversa(uuid) to authenticated;

-- Grants do chat (o RLS acima continua sendo a trava de verdade).
grant select, insert on public.conversations to authenticated;
grant select on public.conversation_members to authenticated;
grant select, insert, delete on public.messages to authenticated;

-- ---------- Arquivos dos jogos (links próprios, assinados) ----------
-- Fluxo: o dono importa em massa no painel (CSV/lista) pra game_files,
-- vinculando console + game_id do catálogo. O caminho/URL de origem só
-- o admin lê. Quem baixa pede pra Edge Function game-download
-- (docs/supabase-edge-game-download.ts), que confere o plano e devolve
-- URL assinada curta do bucket privado (ou do CDN próprio com HMAC).
-- Usuário comum lê só metadados, pela função metadados_do_jogo.
-- Planos: 'free' qualquer logado; 'legacy' entitlement vyron/infinity;
-- 'infinity' só entitlement infinity. Admin sempre pode.

-- Entitlements passam a aceitar os planos do Vyron.
do $$
begin
  alter table public.entitlements drop constraint if exists entitlements_product_id_check;
  alter table public.entitlements add constraint entitlements_product_id_check
    check (product_id in ('vyron', 'infinity', 'comfort', 'mobile', 'vyron-steam', 'expansoes', 'licenca'));
exception when duplicate_object then null;
end $$;

create table if not exists public.game_files (
  id uuid primary key default gen_random_uuid(),
  console text not null,
  game_id text not null,
  title text not null default '',
  storage_bucket text not null default 'vyron-games',
  storage_path text,
  external_url text,
  sha256 text check (sha256 is null or sha256 ~ '^[a-f0-9]{64}$'),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  format text not null default 'zip',
  plan text not null default 'legacy' check (plan in ('free', 'legacy', 'infinity')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (console, game_id),
  check (storage_path is not null or external_url is not null),
  check (external_url is null or external_url like 'https://%'),
  check (storage_path is null or storage_path not like '%..%')
);
create index if not exists game_files_console_idx on public.game_files (console, active);

alter table public.game_files enable row level security;
drop policy if exists "admin gerencia arquivos" on public.game_files;
create policy "admin gerencia arquivos"
  on public.game_files for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
-- Sem policy de leitura pra usuário: caminho/link nunca sai pela API.
revoke all on public.game_files from anon, authenticated;
grant select, insert, update, delete on public.game_files to authenticated;

-- Bucket privado dos arquivos (criar também pelo painel Storage se
-- preferir). Sem policy pública: só a Edge Function, com service_role
-- no servidor, assina a URL. NUNCA ponha service_role no app.
insert into storage.buckets (id, name, public)
values ('vyron-games', 'vyron-games', false)
on conflict (id) do update set public = false;

create or replace function public.tem_plano(plano text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or plano = 'free'
    or exists (
      select 1 from public.entitlements e
      where e.user_id = auth.uid()
        and e.active
        and (e.expires_at is null or e.expires_at > now())
        and (
          (plano = 'legacy' and e.product_id in ('vyron', 'infinity'))
          or (plano = 'infinity' and e.product_id = 'infinity')
        )
    );
$$;
revoke all on function public.tem_plano(text) from public, anon;
grant execute on function public.tem_plano(text) to authenticated;

-- Metadados (sem caminho/link) pra quem tem o plano do jogo.
create or replace function public.metadados_do_jogo(p_console text, p_game_id text, p_title text default '')
returns table (
  console text, game_id text, title text, sha256 text,
  size_bytes bigint, format text, plan text
)
language sql
stable
security definer
set search_path = public
as $$
  select g.console, g.game_id, g.title, g.sha256, g.size_bytes, g.format, g.plan
  from public.game_files g
  where g.active
    and g.console = p_console
    and (g.game_id = p_game_id or (p_title <> '' and lower(g.title) = lower(p_title)))
    and public.tem_plano(g.plan)
  limit 1;
$$;
revoke all on function public.metadados_do_jogo(text, text, text) from public, anon;
grant execute on function public.metadados_do_jogo(text, text, text) to authenticated;
