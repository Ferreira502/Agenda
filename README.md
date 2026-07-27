# Agenda

Aplicação de agenda para organização de eventos e tarefas, disponível nas versões web e mobile. Os clientes compartilham a mesma API, permitindo sincronizar os dados por meio de uma conta e de espaços de trabalho (*workspaces*).

## Funcionalidades

- Cadastro e autenticação de usuários com JWT
- Sessão persistente
- Calendário mensal e semanal
- Criação, edição e exclusão de eventos
- Criação, edição, conclusão e exclusão de tarefas
- Organização por categorias e prioridades
- Datas, horários, duração, estimativas e notas
- Eventos e tarefas recorrentes
- Configuração de lembretes no aplicativo Flutter
- Compartilhamento de dados por workspace
- Sincronização entre os clientes web e mobile

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Web | React, TypeScript e Vite |
| Mobile | Flutter e Dart |
| API | Node.js e Express |
| Banco de dados | PostgreSQL |
| Autenticação | JSON Web Token (JWT) |

## Estrutura do projeto

```text
Agenda/
|-- src/                  # Aplicação web React
|-- flutter_app/          # Aplicação Flutter para Android, web e desktop
|-- server/               # API Node.js
|   |-- database/         # Scripts SQL do PostgreSQL
|   `-- src/              # Rotas, autenticação e acesso ao banco
|-- dist/                 # Build da aplicação web
`-- package.json          # Dependências e scripts da aplicação web
```

## Pré-requisitos

Antes de começar, instale:

- [Node.js](https://nodejs.org/) 18 ou superior
- [PostgreSQL](https://www.postgresql.org/)
- [Flutter SDK](https://docs.flutter.dev/get-started/install)
- Android Studio com os plugins Flutter e Dart, para executar no Android

Confira a instalação do Flutter com:

```bash
flutter doctor
```

## Configuração do banco de dados

O script de criação usa, por padrão, o banco `agenda_app` e o usuário `postgres`.

No terminal do PostgreSQL, execute a partir da raiz do repositório:

```bash
psql -U postgres -f server/database/create_database.sql
```

Se o banco já existir e você precisar apenas criar as tabelas:

```bash
psql -U postgres -d agenda_app -f server/database/schema.sql
```

Para atualizar um banco criado antes da inclusão dos campos de recorrência:

```bash
psql -U postgres -d agenda_app -f server/database/alter_recurrence.sql
```

## Configuração da API

Crie o arquivo `server/.env` com as seguintes variáveis:

```env
PORT=3333
DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/agenda_app
JWT_SECRET=troque-por-uma-chave-secreta-segura
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
```

Não publique o arquivo `.env` nem credenciais reais no GitHub.

Instale as dependências e inicie a API:

```bash
cd server
npm install
npm run dev
```

A API ficará disponível em `http://localhost:3333`. Para verificar a conexão com o banco, acesse:

```text
http://localhost:3333/health
```

A resposta esperada é:

```json
{"ok": true}
```

## Executando a aplicação web

Com a API em execução, abra outro terminal na raiz do projeto:

```bash
npm install
npm run dev
```

Abra no navegador o endereço informado pelo Vite, normalmente `http://localhost:5173`.

Por padrão, a interface usa a API em `http://localhost:3333`. Para usar outro endereço, crie um arquivo `.env` na raiz:

```env
VITE_API_URL=http://localhost:3333
```

Para gerar o build de produção:

```bash
npm run build
```

## Executando no Android

Abra a pasta `flutter_app` no Android Studio, não a raiz inteira do repositório. Depois, inicie um emulador pelo **Device Manager** e execute no terminal:

```bash
cd flutter_app
flutter pub get
flutter run
```

Também é possível selecionar o emulador na barra superior do Android Studio e executar `lib/main.dart` pelo botão **Run**.

### Endereço da API no emulador

O cliente Flutter está configurado para acessar:

```text
http://10.0.2.2:3333
```

No emulador padrão do Android Studio, `10.0.2.2` aponta para o computador que está executando a API.

Se o Android bloquear a conexão HTTP durante o desenvolvimento, adicione este atributo ao elemento `<application>` de `flutter_app/android/app/src/main/AndroidManifest.xml`:

```xml
android:usesCleartextTraffic="true"
```

### Execução em aparelho físico

O aparelho e o computador devem estar na mesma rede. Troque a `baseUrl` em `flutter_app/lib/src/services/api_client.dart` pelo IP local do computador:

```dart
this.baseUrl = 'http://192.168.1.10:3333',
```

Substitua o IP do exemplo pelo endereço correto da sua máquina e, se necessário, permita a porta `3333` no firewall.

## Outros alvos Flutter

Dentro de `flutter_app`, use um dos comandos:

```bash
flutter run -d chrome
flutter run -d windows
flutter run -d android
```

Liste os dispositivos disponíveis com:

```bash
flutter devices
```

## Principais endpoints

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/auth/register` | Cadastra usuário e workspace |
| `POST` | `/auth/login` | Autentica o usuário |
| `GET` | `/auth/me` | Retorna a sessão atual |
| `GET` | `/workspaces` | Lista os workspaces |
| `POST` | `/workspaces` | Cria um workspace |
| `GET` | `/events/workspace/:workspaceId` | Lista eventos |
| `POST` | `/events` | Cria um evento |
| `PATCH` | `/events/:eventId` | Atualiza um evento |
| `DELETE` | `/events/:eventId` | Exclui um evento |
| `GET` | `/tasks/workspace/:workspaceId` | Lista tarefas |
| `POST` | `/tasks` | Cria uma tarefa |
| `PATCH` | `/tasks/:taskId` | Atualiza uma tarefa |
| `DELETE` | `/tasks/:taskId` | Exclui uma tarefa |

As rotas protegidas esperam o token no cabeçalho:

```http
Authorization: Bearer SEU_TOKEN
```

## Scripts disponíveis

### Aplicação web

```bash
npm run dev       # Inicia o servidor de desenvolvimento
npm run build     # Gera o build de produção
npm run preview   # Visualiza o build localmente
```

### API

```bash
npm run dev       # Inicia a API com reinício automático
npm start         # Inicia a API normalmente
```

## Observações

- A API e o PostgreSQL precisam estar em execução para realizar login e sincronizar dados.
- Dependências do Gradle são baixadas automaticamente na primeira compilação Android.
- Para produção, use HTTPS, restrinja `CORS_ORIGIN`, proteja as credenciais e configure uma chave JWT forte.
