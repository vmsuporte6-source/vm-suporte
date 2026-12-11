-- Passo 2: códigos de acesso. Cole no SQL Editor e clique em Run (pode rodar mesmo se já rodou o schema.sql).
create table if not exists codes (
  code text primary key,
  client_id uuid references clients(id) on delete set null,  -- vazio = código avulso
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table codes enable row level security;
