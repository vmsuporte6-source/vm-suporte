-- VM Suporte: estrutura do banco. Cole tudo no SQL Editor do Supabase e clique em Run.
create extension if not exists pgcrypto;

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,           -- só dígitos, com DDI (ex.: 5511999999999)
  company text not null,
  equipment text not null default '',
  status text not null default 'pendente' check (status in ('pendente','ativo','bloqueado')),
  access_code text unique,              -- gerado quando você clica em Liberar
  proof_path text,                      -- comprovante anexado (bucket "comprovantes")
  consent_at timestamptz not null default now(),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id text primary key,                  -- ex.: VM-A1B2C
  client_id uuid not null references clients(id) on delete cascade,
  title text not null,
  details text not null default '',
  urgency smallint not null default 1 check (urgency between 0 and 2),
  status smallint not null default 0 check (status between 0 and 3),
  quote numeric(10,2) not null default 0,
  quote_note text not null default '',
  quote_approved boolean not null default false,
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  ticket_id text not null references tickets(id) on delete cascade,
  author text not null check (author in ('cliente','tecnico')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  role text not null check (role in ('cliente','admin')),
  client_id uuid references clients(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists ia_usage (
  client_id uuid not null references clients(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (client_id, day)
);

create index if not exists tickets_client_idx on tickets(client_id);
create index if not exists messages_ticket_idx on messages(ticket_id);
create index if not exists clients_status_idx on clients(status);

-- Segurança: tabelas fechadas para o público. Só as funções do Netlify (chave secreta) acessam.
alter table clients  enable row level security;
alter table tickets  enable row level security;
alter table messages enable row level security;
alter table sessions enable row level security;
alter table ia_usage enable row level security;

-- Pasta privada para comprovantes
insert into storage.buckets (id, name, public) values ('comprovantes','comprovantes',false)
on conflict (id) do nothing;
