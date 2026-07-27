# Agenda Flutter

Cliente Flutter para usar a mesma API em desktop e mobile.

## Como iniciar

1. Entre na pasta `flutter_app`
2. Rode `flutter create .`
3. Rode `flutter pub get`
4. Ajuste a `baseUrl` em `lib/src/services/api_client.dart`
5. Inicie com `flutter run -d windows`, `flutter run -d chrome`, `flutter run -d android` ou outro alvo disponivel

## O que ja esta preparado

- login e persistencia de sessao
- listagem de tarefas e eventos por workspace
- criar e editar tarefas
- criar e editar eventos
- campos de recorrencia e minutos antes do lembrete
- gancho para notificacoes locais

## Proximo passo importante

Para um app realmente pronto para producao, vale adicionar:

- sincronizacao em background
- notificacoes push
- tratamento completo de permissoes
- geracao automatica das proximas ocorrencias recorrentes
