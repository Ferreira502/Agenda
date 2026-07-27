import { Router } from 'express';
import { query, withTransaction } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { signAccessToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export const authRouter = Router();

authRouter.post('/register', async (request, response) => {
  const { fullName, email, password, workspaceName } = request.body ?? {};

  if (!fullName || !email || !password) {
    response.status(400).json({ error: 'fullName, email and password are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const existingUser = await query('select id from app_user where email = $1', [normalizedEmail]);

    if (existingUser.rowCount) {
      response.status(409).json({ error: 'This email is already registered.' });
      return;
    }

    const passwordHash = await hashPassword(password);

    const data = await withTransaction(async (client) => {
      const userResult = await client.query(
        `insert into app_user (full_name, email, password_hash)
         values ($1, $2, $3)
         returning id, full_name, email, created_at`,
        [fullName.trim(), normalizedEmail, passwordHash]
      );

      const user = userResult.rows[0];
      const workspaceResult = await client.query(
        `insert into workspace (name, owner_user_id)
         values ($1, $2)
         returning id, name, owner_user_id, created_at`,
        [workspaceName?.trim() || `${fullName.split(' ')[0]}'s workspace`, user.id]
      );

      const workspace = workspaceResult.rows[0];

      await client.query(
        `insert into workspace_member (workspace_id, user_id, role)
         values ($1, $2, 'owner')`,
        [workspace.id, user.id]
      );

      return { user, workspace };
    });

    const token = signAccessToken({ sub: data.user.id, email: data.user.email });

    response.status(201).json({
      token,
      user: data.user,
      workspace: data.workspace
    });
  } catch (error) {
    response.status(500).json({ error: 'Failed to register user.' });
  }
});

authRouter.post('/login', async (request, response) => {
  const { email, password } = request.body ?? {};

  if (!email || !password) {
    response.status(400).json({ error: 'email and password are required.' });
    return;
  }

  try {
    const result = await query(
      `select id, full_name, email, password_hash, created_at
         from app_user
        where email = $1`,
      [String(email).trim().toLowerCase()]
    );

    if (!result.rowCount) {
      response.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const user = result.rows[0];
    const validPassword = await verifyPassword(password, user.password_hash);

    if (!validPassword) {
      response.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const workspacesResult = await query(
      `select w.id, w.name, wm.role
         from workspace_member wm
         join workspace w on w.id = wm.workspace_id
        where wm.user_id = $1
        order by w.created_at asc`,
      [user.id]
    );

    const token = signAccessToken({ sub: user.id, email: user.email });

    response.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        created_at: user.created_at
      },
      workspaces: workspacesResult.rows
    });
  } catch (error) {
    response.status(500).json({ error: 'Failed to login.' });
  }
});

authRouter.get('/me', requireAuth, async (request, response) => {
  const workspacesResult = await query(
    `select w.id, w.name, wm.role
       from workspace_member wm
       join workspace w on w.id = wm.workspace_id
      where wm.user_id = $1
      order by w.created_at asc`,
    [request.user.id]
  );

  response.json({
    user: request.user,
    workspaces: workspacesResult.rows
  });
});
