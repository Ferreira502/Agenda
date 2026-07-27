import 'package:agenda_sync/src/screens/auth_screen.dart';
import 'package:agenda_sync/src/services/api_client.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('exibe o formulário de autenticação', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: AuthScreen(
          apiClient: AgendaApiClient(),
          onAuthenticated: (_) {},
        ),
      ),
    );

    expect(find.text('Entrar'), findsWidgets);
    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Senha'), findsOneWidget);
    expect(find.text('Cadastro'), findsOneWidget);
  });
}
