# Agenda Mobile

Cliente Flutter da Agenda para Android, web e desktop.

## Executar

Com a API já iniciada na porta `3333`:

```bash
flutter pub get
flutter run
```

O emulador Android usa `http://10.0.2.2:3333` para acessar a API executada no computador. Em um aparelho físico, altere a `baseUrl` em `lib/src/services/api_client.dart` para o IP local da máquina.

## Recursos preparados

- Login, cadastro e persistência de sessão
- Listagem de tarefas e eventos por workspace
- Criação, edição e exclusão de tarefas
- Criação, edição e exclusão de eventos
- Campos de recorrência e lembrete
- Integração inicial com notificações locais
