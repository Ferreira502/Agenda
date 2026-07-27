<div align="center">

# Agenda

### Organize eventos e tarefas em qualquer lugar

Uma agenda multiplataforma com calendário, gerenciamento de tarefas e sincronização entre web e mobile.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-Dart-02569B?logo=flutter&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white)

</div>

## Sobre o projeto

O **Agenda** é um sistema para organizar compromissos e tarefas pessoais ou compartilhadas. O projeto possui uma interface web em React e um aplicativo Flutter, ambos conectados à mesma API e ao mesmo banco de dados.

Os dados são separados por *workspaces*, permitindo que usuários autorizados consultem e atualizem uma agenda compartilhada em diferentes dispositivos.

## Funcionalidades

- Cadastro, login e sessão persistente
- Autenticação por JSON Web Token (JWT)
- Calendário com visualizações mensal e semanal
- Cadastro, edição e exclusão de eventos
- Criação, conclusão, edição e exclusão de tarefas
- Categorias para trabalho, vida pessoal, saúde, finanças e outros
- Prioridades, prazos, horários, duração, estimativas e notas
- Recorrência de tarefas e eventos
- Configuração de lembretes no aplicativo Flutter
- Filtros e indicadores de progresso
- Sincronização de dados entre web e mobile
- Espaços de trabalho compartilhados

## Tecnologias

| Parte | Tecnologias principais |
| --- | --- |
| Aplicação web | React 18, TypeScript e Vite |
| Aplicação mobile | Flutter e Dart |
| API REST | Node.js e Express |
| Banco de dados | PostgreSQL |
| Autenticação | JWT e hash de senhas |

## Organização do repositório

```text
Agenda/
├── web/                     # Cliente React e TypeScript
│   ├── src/                 # Componentes e estilos da interface
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── mobile/                  # Aplicativo Flutter e Dart
│   ├── android/             # Projeto nativo Android
│   ├── ios/                 # Projeto nativo iOS
│   ├── lib/                 # Código-fonte Dart
│   ├── test/                # Testes Flutter
│   └── pubspec.yaml
├── server/                  # API Node.js
│   ├── database/            # Criação e atualização do banco
│   ├── src/                 # Rotas, serviços e acesso ao PostgreSQL
│   ├── .env.example         # Modelo das variáveis de ambiente
│   └── package.json
├── .gitignore
└── README.md
```

## Pré-requisitos

Para executar o projeto completo, instale:

- [Node.js](https://nodejs.org/) 18 ou superior
- [PostgreSQL](https://www.postgresql.org/)
- [Flutter SDK](https://docs.flutter.dev/get-started/install)
- Android Studio com os plugins Flutter e Dart, para executar no Android

Verifique o ambiente Flutter com:

```bash
flutter doctor
```

## Instalação

Clone o repositório:

```bash
git clone URL_DO_REPOSITORIO
cd Agenda
```

### 1. Banco de dados

Crie o banco e suas tabelas usando o script principal:

```bash
psql -U postgres -f server/database/create_database.sql
```

O script utiliza por padrão o banco `agenda_app` e o usuário `postgres`.

Se o banco já existir, execute apenas o esquema:

```bash
psql -U postgres -d agenda_app -f server/database/schema.sql
```

Para atualizar um banco antigo com os campos de recorrência:

```bash
psql -U postgres -d agenda_app -f server/database/alter_recurrence.sql
```

### 2. API

Entre na pasta do servidor, instale as dependências e copie o arquivo de exemplo:

```bash
cd server
npm install
cp .env.example .env
```

No Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Preencha o arquivo `.env`:

```env
PORT=3333
DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/agenda_app
JWT_SECRET=troque-por-uma-chave-secreta-segura
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
```

Inicie a API:

```bash
npm run dev
```

Acesse `http://localhost:3333/health`. Se a API e o banco estiverem disponíveis, a resposta será:

```json
{"ok": true}
```

### 3. Aplicação web

Em outro terminal, a partir da raiz do repositório:

```bash
cd web
npm install
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente `http://localhost:5173`.

O cliente usa `http://localhost:3333` como API padrão. Para alterar o endereço, crie `web/.env`:

```env
VITE_API_URL=http://localhost:3333
```

### 4. Aplicação Android

Abra somente a pasta `mobile` no Android Studio. Inicie um emulador pelo **Device Manager** e execute:

```bash
cd mobile
flutter pub get
flutter run
```

Também é possível selecionar o emulador na barra superior e executar `lib/main.dart` pelo botão **Run**.

No emulador padrão do Android Studio, o endereço `10.0.2.2` representa o computador hospedeiro. Por isso, o cliente está configurado para acessar a API em:

```text
http://10.0.2.2:3333
```

Se o Android bloquear HTTP durante o desenvolvimento, adicione ao elemento `<application>` de `mobile/android/app/src/main/AndroidManifest.xml`:

```xml
android:usesCleartextTraffic="true"
```

Para usar um celular físico, conecte-o à mesma rede do computador e altere a `baseUrl` em `mobile/lib/src/services/api_client.dart` para o IP local da máquina:

```dart
this.baseUrl = 'http://192.168.1.10:3333',
```

## Comandos úteis

### Web

```bash
cd web
npm run dev       # Ambiente de desenvolvimento
npm run build     # Build de produção
npm run preview   # Pré-visualização do build
```

### API

```bash
cd server
npm run dev       # Desenvolvimento com reinício automático
npm start         # Execução normal
```

### Flutter

```bash
cd mobile
flutter devices
flutter run -d android
flutter run -d chrome
flutter run -d windows
flutter test
```

## API

Os principais recursos da API são:

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `POST` | `/auth/register` | Cadastra usuário e workspace |
| `POST` | `/auth/login` | Autentica um usuário |
| `GET` | `/auth/me` | Retorna usuário e workspaces da sessão |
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

## Segurança e produção

- Nunca envie arquivos `.env` ou credenciais reais ao repositório.
- Troque `JWT_SECRET` por uma chave longa e aleatória.
- Utilize HTTPS para a API publicada.
- Restrinja `CORS_ORIGIN` aos domínios autorizados.
- Use credenciais de banco específicas para a aplicação.
- Configure assinatura própria antes de publicar o aplicativo Android.

## Próximos passos

- Sincronização do aplicativo em segundo plano
- Notificações push
- Tratamento completo das permissões de notificação
- Testes automatizados da API e da aplicação web
- Pipeline de integração e entrega contínuas
