# Agenda API

API REST responsável pela autenticação e sincronização de eventos, tarefas e workspaces da Agenda.

## Executar

```bash
npm install
cp .env.example .env
npm run dev
```

No Windows PowerShell, copie as variáveis com `Copy-Item .env.example .env`.

Antes de iniciar, crie o banco a partir da raiz do repositório:

```bash
psql -U postgres -f server/database/create_database.sql
```

O servidor utiliza por padrão a porta `3333`. Use `GET /health` para verificar a conexão com o PostgreSQL.

Consulte o README principal do repositório para a configuração completa e a lista de endpoints.
