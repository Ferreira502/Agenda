import { query } from '../db.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function requireAuth(request, response, next) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    response.status(401).json({ error: 'Authorization token missing.' });
    return;
  }

  try {
    const token = authorization.slice(7);
    const payload = verifyAccessToken(token);
    const result = await query(
      `select id, email, full_name
         from app_user
        where id = $1`,
      [payload.sub]
    );

    if (!result.rowCount) {
      response.status(401).json({ error: 'User not found.' });
      return;
    }

    request.user = result.rows[0];
    next();
  } catch (error) {
    response.status(401).json({ error: 'Invalid or expired token.' });
  }
}

export async function requireWorkspaceAccess(request, response, next) {
  const workspaceId = Number(request.params.workspaceId ?? request.body.workspaceId ?? request.query.workspaceId);

  if (!workspaceId) {
    response.status(400).json({ error: 'workspaceId is required.' });
    return;
  }

  const result = await query(
    `select wm.workspace_id, wm.role
       from workspace_member wm
      where wm.workspace_id = $1
        and wm.user_id = $2`,
    [workspaceId, request.user.id]
  );

  if (!result.rowCount) {
    response.status(403).json({ error: 'You do not have access to this workspace.' });
    return;
  }

  request.workspace = {
    id: workspaceId,
    role: result.rows[0].role
  };

  next();
}

export async function getWorkspaceAccess(userId, workspaceId) {
  const result = await query(
    `select wm.workspace_id, wm.role
       from workspace_member wm
      where wm.workspace_id = $1
        and wm.user_id = $2`,
    [workspaceId, userId]
  );

  if (!result.rowCount) {
    return null;
  }

  return {
    id: Number(result.rows[0].workspace_id),
    role: result.rows[0].role
  };
}
