-- <What this migration does, in one sentence.>
-- Copy this into the file `npx supabase migration new <name>` creates, and rename `example_items`.
-- Nothing is reachable by default (20261217120000_secure_defaults.sql): grant exactly what each role
-- needs, here, next to the row level security that protects it.

create table public.example_items (
  id uuid primary key default gen_random_uuid(),
  -- Who owns the row. Set by the database, never by the client.
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  -- A column the client must not fake: only the function below changes it.
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create index example_items_owner_id_idx on public.example_items (owner_id);

alter table public.example_items enable row level security;

-- One policy per role and operation. `(select auth.uid())` is evaluated once per query, not per row.
create policy "owners read their items" on public.example_items
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "owners add their items" on public.example_items
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "owners edit their items" on public.example_items
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "owners delete their items" on public.example_items
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Column grants: the client may write the title only. owner_id, status and created_at are the
-- database's. anon gets nothing.
grant select, delete on public.example_items to authenticated;
grant insert (title), update (title) on public.example_items to authenticated;

-- Anything that must not be faked changes only through a function like this one.
create function public.close_example_item(item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.example_items
     set status = 'closed'
   where id = item_id and owner_id = (select auth.uid());
  if not found then
    raise exception 'item not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.close_example_item(uuid) from public, anon;
grant execute on function public.close_example_item(uuid) to authenticated;
