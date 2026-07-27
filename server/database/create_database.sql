\set agenda_db_name 'agenda_app'
\set agenda_db_user 'postgres'

select format('create database %I owner %I', :'agenda_db_name', :'agenda_db_user')
where not exists (
  select 1
    from pg_database
   where datname = :'agenda_db_name'
)\gexec

\connect :agenda_db_name

create extension if not exists citext;

create table if not exists app_user (
  id bigserial primary key,
  full_name text not null,
  email citext not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists workspace (
  id bigserial primary key,
  name text not null,
  owner_user_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists workspace_member (
  workspace_id bigint not null references workspace(id) on delete cascade,
  user_id bigint not null references app_user(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists calendar_event (
  id bigserial primary key,
  workspace_id bigint not null references workspace(id) on delete cascade,
  title text not null,
  category text not null check (category in ('work', 'personal', 'health', 'finance', 'social', 'other')),
  event_date date not null,
  start_time time,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  recurrence_type text not null default 'none' check (recurrence_type in ('none', 'daily', 'weekly', 'biweekly', 'monthly')),
  recurrence_interval integer not null default 1 check (recurrence_interval >= 1),
  recurrence_until date,
  reminder_minutes_before integer not null default 0 check (reminder_minutes_before >= 0),
  notes text not null default '',
  created_by_user_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists task_item (
  id bigserial primary key,
  workspace_id bigint not null references workspace(id) on delete cascade,
  title text not null,
  category text not null check (category in ('work', 'personal', 'health', 'finance', 'social', 'other')),
  priority text not null check (priority in ('high', 'medium', 'low')),
  due_date date,
  due_time time,
  estimate_label text,
  recurrence_type text not null default 'none' check (recurrence_type in ('none', 'daily', 'weekly', 'biweekly', 'monthly')),
  recurrence_interval integer not null default 1 check (recurrence_interval >= 1),
  recurrence_until date,
  reminder_minutes_before integer not null default 0 check (reminder_minutes_before >= 0),
  notes text not null default '',
  is_done boolean not null default false,
  created_by_user_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists refresh_session (
  id bigserial primary key,
  user_id bigint not null references app_user(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_workspace_member_user on workspace_member (user_id);
create index if not exists idx_calendar_event_workspace_date on calendar_event (workspace_id, event_date);
create index if not exists idx_task_item_workspace_due_date on task_item (workspace_id, due_date);
