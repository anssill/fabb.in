-- Optional person-wise size sheet. Additive: bookings without rows behave exactly as before.
alter table public.branches add constraint branches_id_business_id_key unique (id,business_id);

create table public.booking_persons (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  branch_id uuid not null references public.branches(id),
  sort_order integer not null check (sort_order>=0),
  name text not null check (length(trim(name)) between 1 and 120),
  is_groom boolean not null default false,
  suit_size text check (length(suit_size) between 1 and 20),
  waistcoat_size text check (length(waistcoat_size) between 1 and 20),
  pant_size text check (length(pant_size) between 1 and 20),
  shirt_size text check (length(shirt_size) between 1 and 20),
  kurtha_size text check (length(kurtha_size) between 1 and 20),
  loafer_size text check (length(loafer_size) between 1 and 20),
  suit_rate numeric(10,2) not null default 0 check (suit_rate between 0 and 9999999),
  waistcoat_rate numeric(10,2) not null default 0 check (waistcoat_rate between 0 and 9999999),
  pant_rate numeric(10,2) not null default 0 check (pant_rate between 0 and 9999999),
  shirt_rate numeric(10,2) not null default 0 check (shirt_rate between 0 and 9999999),
  kurtha_rate numeric(10,2) not null default 0 check (kurtha_rate between 0 and 9999999),
  loafer_rate numeric(10,2) not null default 0 check (loafer_rate between 0 and 9999999),
  suit_included boolean not null default false,
  waistcoat_included boolean not null default false,
  pant_included boolean not null default false,
  shirt_included boolean not null default false,
  kurtha_included boolean not null default false,
  loafer_included boolean not null default false,
  note text check (length(note)<=500),
  personal_note text check (length(personal_note)<=1000),
  source_branch_id uuid,
  created_at timestamptz not null default now(),
  -- The composite key keeps a cross-booking source inside the same business.
  foreign key (source_branch_id,business_id) references public.branches(id,business_id) on delete set null (source_branch_id)
);
create index booking_persons_booking_idx on public.booking_persons(booking_id,sort_order);
create index booking_persons_business_idx on public.booking_persons(business_id);
create index booking_persons_branch_idx on public.booking_persons(branch_id);
create index booking_persons_source_branch_idx on public.booking_persons(source_branch_id) where source_branch_id is not null;

alter table public.booking_persons enable row level security;
revoke all on public.booking_persons from anon;
grant select,insert,update,delete on public.booking_persons to authenticated,service_role;
create policy booking_persons_select on public.booking_persons for select to authenticated
  using (private.can_access_branch(business_id,branch_id));
create policy booking_persons_insert on public.booking_persons for insert to authenticated
  with check (private.can_access_branch(business_id,branch_id) and private.has_business_permission(business_id,'manage_bookings')
    and exists(select 1 from public.bookings b where b.id=booking_id and b.business_id=booking_persons.business_id and b.branch_id=booking_persons.branch_id));
create policy booking_persons_update on public.booking_persons for update to authenticated
  using (private.can_access_branch(business_id,branch_id) and private.has_business_permission(business_id,'manage_bookings'))
  with check (private.can_access_branch(business_id,branch_id) and private.has_business_permission(business_id,'manage_bookings')
    and exists(select 1 from public.bookings b where b.id=booking_id and b.business_id=booking_persons.business_id and b.branch_id=booking_persons.branch_id));
create policy booking_persons_delete on public.booking_persons for delete to authenticated
  using (private.can_access_branch(business_id,branch_id) and private.has_business_permission(business_id,'manage_bookings'));

-- Replaces the whole list. Runs as the caller, so the policies above still apply.
create function private.replace_booking_persons(p_booking_id uuid,p_persons jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare b public.bookings%rowtype;
begin
  if jsonb_typeof(p_persons) is distinct from 'array' then raise exception 'Size details must be a list'; end if;
  if jsonb_array_length(p_persons)>200 then raise exception 'Maximum 200 people per booking'; end if;
  if exists(select 1 from jsonb_array_elements(p_persons) p where nullif(trim(p->>'name'),'') is null) then
    raise exception 'Every person in the size details needs a name'; end if;
  select * into b from public.bookings where id=p_booking_id;
  if b.id is null then raise exception 'Booking not found'; end if;
  delete from public.booking_persons where booking_id=b.id;
  insert into public.booking_persons(booking_id,business_id,branch_id,sort_order,name,is_groom,
    suit_size,waistcoat_size,pant_size,shirt_size,kurtha_size,loafer_size,
    suit_rate,waistcoat_rate,pant_rate,shirt_rate,kurtha_rate,loafer_rate,
    suit_included,waistcoat_included,pant_included,shirt_included,kurtha_included,loafer_included,
    note,personal_note,source_branch_id)
  select b.id,b.business_id,b.branch_id,(position-1)::integer,trim(p->>'name'),coalesce((p->>'is_groom')::boolean,false),
    nullif(trim(p->>'suit_size'),''),nullif(trim(p->>'waistcoat_size'),''),nullif(trim(p->>'pant_size'),''),
    nullif(trim(p->>'shirt_size'),''),nullif(trim(p->>'kurtha_size'),''),nullif(trim(p->>'loafer_size'),''),
    coalesce((p->>'suit_rate')::numeric,0),coalesce((p->>'waistcoat_rate')::numeric,0),coalesce((p->>'pant_rate')::numeric,0),
    coalesce((p->>'shirt_rate')::numeric,0),coalesce((p->>'kurtha_rate')::numeric,0),coalesce((p->>'loafer_rate')::numeric,0),
    coalesce((p->>'suit_included')::boolean,false),coalesce((p->>'waistcoat_included')::boolean,false),coalesce((p->>'pant_included')::boolean,false),
    coalesce((p->>'shirt_included')::boolean,false),coalesce((p->>'kurtha_included')::boolean,false),coalesce((p->>'loafer_included')::boolean,false),
    nullif(trim(p->>'note'),''),case when coalesce((p->>'is_groom')::boolean,false) then nullif(trim(p->>'personal_note'),'') end,
    nullif(p->>'source_branch_id','')::uuid
  from jsonb_array_elements(p_persons) with ordinality list(p,position);
end;
$$;
revoke all on function private.replace_booking_persons(uuid,jsonb) from public,anon;
grant execute on function private.replace_booking_persons(uuid,jsonb) to authenticated;

-- Editing never touches products, prices or totals.
create function public.save_booking_persons(p_booking_id uuid,p_persons jsonb,p_expected_updated_at timestamptz)
returns void language plpgsql security invoker set search_path='' as $$
declare b public.bookings%rowtype; previous integer;
begin
  select * into b from public.bookings where id=p_booking_id for update;
  if b.id is null or auth.uid() is null or not private.has_business_permission(b.business_id,'manage_bookings')
    or not private.can_access_branch(b.business_id,b.branch_id) then raise exception 'Booking permission required'; end if;
  if b.status in ('closed','cancelled') then raise exception 'Size details cannot be changed on a closed or cancelled booking'; end if;
  if p_expected_updated_at is distinct from b.updated_at then raise exception 'This booking changed. Refresh before editing size details.'; end if;
  select count(*) into previous from public.booking_persons where booking_id=b.id;
  perform private.replace_booking_persons(b.id,p_persons);
  update public.bookings set updated_at=clock_timestamp(),last_updated_by=auth.uid() where id=b.id;
  insert into public.audit_log(business_id,branch_id,staff_id,action,table_name,record_id,old_value,new_value)
    values(b.business_id,b.branch_id,auth.uid(),'booking.size_details_updated','booking_persons',b.id,
      jsonb_build_object('people',previous),jsonb_build_object('people',jsonb_array_length(p_persons)));
end;
$$;
revoke all on function public.save_booking_persons(uuid,jsonb,timestamptz) from public,anon;
grant execute on function public.save_booking_persons(uuid,jsonb,timestamptz) to authenticated;

-- Save the sheet in the same transaction as a new booking, only when it was sent.
do $migration$
declare definition text; anchor text := $anchor$  return jsonb_build_object('booking_id',b.id,'booking_number',b.booking_number);$anchor$;
begin
  definition := pg_get_functiondef('public.create_priced_booking(jsonb)'::regprocedure);
  if position(anchor in definition)=0 then raise exception 'Booking function has changed; review size details migration before applying'; end if;
  execute replace(definition,anchor,$replacement$  if jsonb_typeof(p_input->'persons')='array' then perform private.replace_booking_persons(b.id,p_input->'persons'); end if;
$replacement$||anchor);
end;
$migration$;
