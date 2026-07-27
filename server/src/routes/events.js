import { Router } from 'express';
import { query } from '../db.js';
import { getWorkspaceAccess, requireAuth, requireWorkspaceAccess } from '../middleware/auth.js';
import { hasOwn, optionalValue } from '../utils/patch.js';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/workspace/:workspaceId', requireWorkspaceAccess, async (request, response) => {
  const result = await query(
    `select id, workspace_id, title, category, event_date, start_time, duration_minutes,
            recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
            notes, created_by_user_id, created_at, updated_at
       from calendar_event
      where workspace_id = $1
      order by event_date asc, start_time asc nulls last, created_at desc`,
    [request.workspace.id]
  );

  response.json(result.rows);
});

eventsRouter.post('/', async (request, response) => {
  const {
    workspaceId,
    title,
    category = 'other',
    eventDate,
    startTime = null,
    durationMinutes = 0,
    recurrenceType = 'none',
    recurrenceInterval = 1,
    recurrenceUntil = null,
    reminderMinutesBefore = 0,
    notes = ''
  } = request.body ?? {};

  if (!workspaceId || !title || !eventDate) {
    response.status(400).json({ error: 'workspaceId, title and eventDate are required.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(workspaceId));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  const result = await query(
    `insert into calendar_event (
       workspace_id, title, category, event_date, start_time, duration_minutes,
       recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
       notes, created_by_user_id
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     returning id, workspace_id, title, category, event_date, start_time, duration_minutes,
               recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
               notes, created_by_user_id, created_at, updated_at`,
    [
      workspace.id,
      title,
      category,
      eventDate,
      startTime,
      durationMinutes,
      recurrenceType,
      recurrenceInterval,
      recurrenceUntil,
      reminderMinutesBefore,
      notes,
      request.user.id
    ]
  );

  response.status(201).json(result.rows[0]);
});

eventsRouter.patch('/:eventId', async (request, response) => {
  const eventResult = await query('select workspace_id from calendar_event where id = $1', [request.params.eventId]);

  if (!eventResult.rowCount) {
    response.status(404).json({ error: 'Event not found.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(eventResult.rows[0].workspace_id));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  const body = request.body ?? {};
  const title = optionalValue(body, 'title', null);
  const category = optionalValue(body, 'category', null);
  const eventDate = optionalValue(body, 'eventDate', null);
  const startTime = optionalValue(body, 'startTime', null);
  const durationMinutes = optionalValue(body, 'durationMinutes', null);
  const recurrenceType = optionalValue(body, 'recurrenceType', null);
  const recurrenceInterval = optionalValue(body, 'recurrenceInterval', null);
  const recurrenceUntil = optionalValue(body, 'recurrenceUntil', null);
  const reminderMinutesBefore = optionalValue(body, 'reminderMinutesBefore', null);
  const notes = optionalValue(body, 'notes', null);

  const result = await query(
    `update calendar_event
        set title = case when $2 then $3 else title end,
            category = case when $4 then $5 else category end,
            event_date = case when $6 then $7 else event_date end,
            start_time = case when $8 then $9 else start_time end,
            duration_minutes = case when $10 then $11 else duration_minutes end,
            recurrence_type = case when $12 then $13 else recurrence_type end,
            recurrence_interval = case when $14 then $15 else recurrence_interval end,
            recurrence_until = case when $16 then $17 else recurrence_until end,
            reminder_minutes_before = case when $18 then $19 else reminder_minutes_before end,
            notes = case when $20 then $21 else notes end,
            updated_at = now()
      where id = $1
      returning id, workspace_id, title, category, event_date, start_time, duration_minutes,
                recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
                notes, created_by_user_id, created_at, updated_at`,
    [
      request.params.eventId,
      hasOwn(body, 'title'), title,
      hasOwn(body, 'category'), category,
      hasOwn(body, 'eventDate'), eventDate,
      hasOwn(body, 'startTime'), startTime,
      hasOwn(body, 'durationMinutes'), durationMinutes,
      hasOwn(body, 'recurrenceType'), recurrenceType,
      hasOwn(body, 'recurrenceInterval'), recurrenceInterval,
      hasOwn(body, 'recurrenceUntil'), recurrenceUntil,
      hasOwn(body, 'reminderMinutesBefore'), reminderMinutesBefore,
      hasOwn(body, 'notes'), notes
    ]
  );

  response.json(result.rows[0]);
});

eventsRouter.delete('/:eventId', async (request, response) => {
  const eventResult = await query('select workspace_id from calendar_event where id = $1', [request.params.eventId]);

  if (!eventResult.rowCount) {
    response.status(404).json({ error: 'Event not found.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(eventResult.rows[0].workspace_id));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  await query('delete from calendar_event where id = $1', [request.params.eventId]);
  response.status(204).send();
});
