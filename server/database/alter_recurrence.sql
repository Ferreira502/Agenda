alter table calendar_event
  add column if not exists recurrence_type text not null default 'none',
  add column if not exists recurrence_interval integer not null default 1,
  add column if not exists recurrence_until date,
  add column if not exists reminder_minutes_before integer not null default 0;

alter table calendar_event
  drop constraint if exists calendar_event_recurrence_type_check;

alter table calendar_event
  add constraint calendar_event_recurrence_type_check
  check (recurrence_type in ('none', 'daily', 'weekly', 'biweekly', 'monthly'));

alter table calendar_event
  drop constraint if exists calendar_event_recurrence_interval_check;

alter table calendar_event
  add constraint calendar_event_recurrence_interval_check
  check (recurrence_interval >= 1);

alter table calendar_event
  drop constraint if exists calendar_event_reminder_minutes_before_check;

alter table calendar_event
  add constraint calendar_event_reminder_minutes_before_check
  check (reminder_minutes_before >= 0);

alter table task_item
  add column if not exists due_time time,
  add column if not exists recurrence_type text not null default 'none',
  add column if not exists recurrence_interval integer not null default 1,
  add column if not exists recurrence_until date,
  add column if not exists reminder_minutes_before integer not null default 0;

alter table task_item
  drop constraint if exists task_item_recurrence_type_check;

alter table task_item
  add constraint task_item_recurrence_type_check
  check (recurrence_type in ('none', 'daily', 'weekly', 'biweekly', 'monthly'));

alter table task_item
  drop constraint if exists task_item_recurrence_interval_check;

alter table task_item
  add constraint task_item_recurrence_interval_check
  check (recurrence_interval >= 1);

alter table task_item
  drop constraint if exists task_item_reminder_minutes_before_check;

alter table task_item
  add constraint task_item_reminder_minutes_before_check
  check (reminder_minutes_before >= 0);
