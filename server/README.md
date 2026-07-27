# Agenda API

API para sincronizar eventos e tarefas entre desktop e mobile, com login, nuvem e compartilhamento por workspace.

## Passos

1. Instale as dependencias em `server/` com `npm install`
2. Copie `.env.example` para `.env`
3. Rode `server/database/create_database.sql` no `psql`
4. Se o banco ja existir, voce tambem pode rodar apenas `server/database/schema.sql`
5. Inicie a API com `npm run dev`

## Atualizando um banco existente

Se voce ja criou o banco antes desta versao, rode tambem:

- `server/database/alter_recurrence.sql`

Ele adiciona os campos de recorrencia, horario da tarefa e configuracao de lembrete.

## Endpoints principais

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `GET /workspaces`
- `POST /workspaces`
- `GET /workspaces/:workspaceId/members`
- `POST /workspaces/:workspaceId/members`
- `GET /events/workspace/:workspaceId`
- `POST /events`
- `PATCH /events/:eventId`
- `DELETE /events/:eventId`
- `GET /tasks/workspace/:workspaceId`
- `POST /tasks`
- `PATCH /tasks/:taskId`
- `DELETE /tasks/:taskId`

## Observacoes para o Flutter

- Salve o `token` JWT retornado no login.
- Envie `Authorization: Bearer <token>` nas chamadas protegidas.
- Use o `workspaceId` para buscar ou gravar tarefas e eventos compartilhados.
