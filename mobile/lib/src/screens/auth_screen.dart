import 'package:flutter/material.dart';

import '../models.dart';
import '../services/api_client.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({
    super.key,
    required this.apiClient,
    required this.onAuthenticated,
  });

  final AgendaApiClient apiClient;
  final ValueChanged<Session> onAuthenticated;

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _workspaceController = TextEditingController(text: 'Agenda');
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _registerMode = false;
  bool _busy = false;
  String? _error;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Card(
            margin: const EdgeInsets.all(24),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Form(
                key: _formKey,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(_registerMode ? 'Criar conta' : 'Entrar', style: Theme.of(context).textTheme.headlineMedium),
                    const SizedBox(height: 16),
                    SegmentedButton<bool>(
                      segments: const [
                        ButtonSegment(value: false, label: Text('Login')),
                        ButtonSegment(value: true, label: Text('Cadastro')),
                      ],
                      selected: {_registerMode},
                      onSelectionChanged: (values) => setState(() => _registerMode = values.first),
                    ),
                    const SizedBox(height: 16),
                    if (_registerMode) ...[
                      TextFormField(
                        controller: _nameController,
                        decoration: const InputDecoration(labelText: 'Nome completo'),
                        validator: (value) => (value == null || value.trim().isEmpty) ? 'Informe seu nome' : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _workspaceController,
                        decoration: const InputDecoration(labelText: 'Workspace inicial'),
                        validator: (value) => (value == null || value.trim().isEmpty) ? 'Informe o workspace' : null,
                      ),
                      const SizedBox(height: 12),
                    ],
                    TextFormField(
                      controller: _emailController,
                      decoration: const InputDecoration(labelText: 'Email'),
                      validator: (value) => (value == null || value.trim().isEmpty) ? 'Informe seu email' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _passwordController,
                      decoration: const InputDecoration(labelText: 'Senha'),
                      obscureText: true,
                      validator: (value) => (value == null || value.length < 6) ? 'Use ao menos 6 caracteres' : null,
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(_error!, style: const TextStyle(color: Colors.red)),
                    ],
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: _busy ? null : _submit,
                      child: Text(_busy ? 'Processando...' : _registerMode ? 'Criar conta' : 'Entrar'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      final session = _registerMode
          ? await widget.apiClient.register(
              fullName: _nameController.text.trim(),
              workspaceName: _workspaceController.text.trim(),
              email: _emailController.text.trim(),
              password: _passwordController.text,
            )
          : await widget.apiClient.login(
              email: _emailController.text.trim(),
              password: _passwordController.text,
            );

      widget.onAuthenticated(session);
    } catch (error) {
      setState(() => _error = error.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) {
        setState(() => _busy = false);
      }
    }
  }
}
