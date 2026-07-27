import { Router } from 'express';
import { query } from '../db.js';
import { getWorkspaceAccess, requireAuth, requireWorkspaceAccess } from '../middleware/auth.js';
import { hasOwn, optionalValue } from '../utils/patch.js';

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

tasksRouter.get('/workspace/:workspaceId', requireWorkspaceAccess, async (request, response) => {
  const result = await query(
    `select id, workspace_id, title, category, priority, due_date, due_time, estimate_label,
            recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
            notes, is_done, created_by_user_id, created_at, updated_at
       from task_item
      where workspace_id = $1
      order by is_done asc, due_date asc nulls last, created_at desc`,
    [request.workspace.id]
  );

  response.json(result.rows);
});

tasksRouter.post('/', async (request, response) => {
  const {
    workspaceId,
    title,
    category = 'other',
    priority = 'medium',
    dueDate = null,
    dueTime = null,
    estimateLabel = null,
    recurrenceType = 'none',
    recurrenceInterval = 1,
    recurrenceUntil = null,
    reminderMinutesBefore = 0,
    notes = ''
  } = request.body ?? {};

  if (!workspaceId || !title) {
    response.status(400).json({ error: 'workspaceId and title are required.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(workspaceId));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  const result = await query(
    `insert into task_item (
       workspace_id, title, category, priority, due_date, due_time, estimate_label,
       recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
       notes, created_by_user_id
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     returning id, workspace_id, title, category, priority, due_date, due_time, estimate_label,
               recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
               notes, is_done, created_by_user_id, created_at, updated_at`,
    [
      workspace.id,
      title,
      category,
      priority,
      dueDate,
      dueTime,
      estimateLabel,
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

tasksRouter.patch('/:taskId', async (request, response) => {
  const taskResult = await query('select workspace_id from task_item where id = $1', [request.params.taskId]);

  if (!taskResult.rowCount) {
    response.status(404).json({ error: 'Task not found.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(taskResult.rows[0].workspace_id));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  const body = request.body ?? {};
  const title = optionalValue(body, 'title', null);
  const category = optionalValue(body, 'category', null);
  const priority = optionalValue(body, 'priority', null);
  const dueDate = optionalValue(body, 'dueDate', null);
  const dueTime = optionalValue(body, 'dueTime', null);
  const estimateLabel = optionalValue(body, 'estimateLabel', null);
  const recurrenceType = optionalValue(body, 'recurrenceType', null);
  const recurrenceInterval = optionalValue(body, 'recurrenceInterval', null);
  const recurrenceUntil = optionalValue(body, 'recurrenceUntil', null);
  const reminderMinutesBefore = optionalValue(body, 'reminderMinutesBefore', null);
  const notes = optionalValue(body, 'notes', null);
  const isDone = optionalValue(body, 'isDone', null);

  const result = await query(
    `update task_item
        set title = case when $2 then $3 else title end,
            category = case when $4 then $5 else category end,
            priority = case when $6 then $7 else priority end,
            due_date = case when $8 then $9 else due_date end,
            due_time = case when $10 then $11 else due_time end,
            estimate_label = case when $12 then $13 else estimate_label end,
            recurrence_type = case when $14 then $15 else recurrence_type end,
            recurrence_interval = case when $16 then $17 else recurrence_interval end,
            recurrence_until = case when $18 then $19 else recurrence_until end,
            reminder_minutes_before = case when $20 then $21 else reminder_minutes_before end,
            notes = case when $22 then $23 else notes end,
            is_done = case when $24 then $25 else is_done end,
            updated_at = now()
      where id = $1
      returning id, workspace_id, title, category, priority, due_date, due_time, estimate_label,
                recurrence_type, recurrence_interval, recurrence_until, reminder_minutes_before,
                notes, is_done, created_by_user_id, created_at, updated_at`,
    [
      request.params.taskId,
      hasOwn(body, 'title'), title,
      hasOwn(body, 'category'), category,
      hasOwn(body, 'priority'), priority,
      hasOwn(body, 'dueDate'), dueDate,
      hasOwn(body, 'dueTime'), dueTime,
      hasOwn(body, 'estimateLabel'), estimateLabel,
      hasOwn(body, 'recurrenceType'), recurrenceType,
      hasOwn(body, 'recurrenceInterval'), recurrenceInterval,
      hasOwn(body, 'recurrenceUntil'), recurrenceUntil,
      hasOwn(body, 'reminderMinutesBefore'), reminderMinutesBefore,
      hasOwn(body, 'notes'), notes,
      hasOwn(body, 'isDone'), isDone
    ]
  );

  response.json(result.rows[0]);
});

tasksRouter.delete('/:taskId', async (request, response) => {
  const taskResult = await query('select workspace_id from task_item where id = $1', [request.params.taskId]);

  if (!taskResult.rowCount) {
    response.status(404).json({ error: 'Task not found.' });
    return;
  }

  const workspace = await getWorkspaceAccess(request.user.id, Number(taskResult.rows[0].workspace_id));

  if (!workspace) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  await query('delete from task_item where id = $1', [request.params.taskId]);
  response.status(204).send();
});
