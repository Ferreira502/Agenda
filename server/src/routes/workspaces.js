import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { requireAuth, requireWorkspaceAccess } from '../middleware/auth.js';

export const workspacesRouter = Router();

workspacesRouter.use(requireAuth);

workspacesRouter.get('/', async (request, response) => {
  const result = await query(
    `select w.id, w.name, wm.role, w.created_at
       from workspace_member wm
       join workspace w on w.id = wm.workspace_id
      where wm.user_id = $1
      order by w.created_at asc`,
    [request.user.id]
  );

  response.json(result.rows);
});

workspacesRouter.post('/', async (request, response) => {
  const { name } = request.body ?? {};

  if (!name) {
    response.status(400).json({ error: 'name is required.' });
    return;
  }

  const result = await withTransaction(async (client) => {
    const workspaceResult = await client.query(
      `insert into workspace (name, owner_user_id)
       values ($1, $2)
       returning id, name, owner_user_id, created_at`,
      [name.trim(), request.user.id]
    );

    await client.query(
      `insert into workspace_member (workspace_id, user_id, role)
       values ($1, $2, 'owner')`,
      [workspaceResult.rows[0].id, request.user.id]
    );

    return workspaceResult.rows[0];
  });

  response.status(201).json(result);
});

workspacesRouter.get('/:workspaceId/members', requireWorkspaceAccess, async (request, response) => {
  const result = await query(
    `select wm.user_id, u.full_name, u.email, wm.role, wm.created_at
       from workspace_member wm
       join app_user u on u.id = wm.user_id
      where wm.workspace_id = $1
      order by wm.created_at asc`,
    [request.workspace.id]
  );

  response.json(result.rows);
});

workspacesRouter.post('/:workspaceId/members', requireWorkspaceAccess, async (request, response) => {
  if (!['owner', 'admin'].includes(request.workspace.role)) {
    response.status(403).json({ error: 'Only owners or admins can add members.' });
    return;
  }

  const { email, role = 'member' } = request.body ?? {};

  if (!email) {
    response.status(400).json({ error: 'email is required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const userResult = await query(
    `select id, full_name, email
       from app_user
      where email = $1`,
    [normalizedEmail]
  );

  if (!userResult.rowCount) {
    response.status(404).json({ error: 'User not found.' });
    return;
  }

  try {
    const membershipResult = await query(
      `insert into workspace_member (workspace_id, user_id, role)
       values ($1, $2, $3)
       on conflict (workspace_id, user_id)
       do update set role = excluded.role
       returning workspace_id, user_id, role, created_at`,
      [request.workspace.id, userResult.rows[0].id, role]
    );

    response.status(201).json({
      ...membershipResult.rows[0],
      full_name: userResult.rows[0].full_name,
      email: userResult.rows[0].email
    });
  } catch (error) {
    response.status(400).json({ error: 'Failed to add member.' });
  }
});
