import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { pool } from './db.js';
import { authRouter } from './routes/auth.js';
import { eventsRouter } from './routes/events.js';
import { tasksRouter } from './routes/tasks.js';
import { workspacesRouter } from './routes/workspaces.js';

const app = express();

app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
app.use(express.json());

app.get('/health', async (_request, response) => {
  await pool.query('select 1');
  response.json({ ok: true });
});

app.use('/auth', authRouter);
app.use('/workspaces', workspacesRouter);
app.use('/tasks', tasksRouter);
app.use('/events', eventsRouter);

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: 'Internal server error.' });
});

app.listen(config.port, () => {
  console.log(`Agenda API running on port ${config.port}`);
});
