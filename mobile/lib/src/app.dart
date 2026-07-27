import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models.dart';
import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';
import 'services/api_client.dart';
import 'services/local_notification_service.dart';

class AgendaApp extends StatefulWidget {
  const AgendaApp({super.key});

  @override
  State<AgendaApp> createState() => _AgendaAppState();
}

class _AgendaAppState extends State<AgendaApp> {
  final _apiClient = AgendaApiClient();
  final _notificationService = LocalNotificationService();
  Session? _session;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    await _notificationService.initialize();
    final preferences = await SharedPreferences.getInstance();
    final raw = preferences.getString('session');
    if (raw != null) {
      setState(() => _session = Session.fromJson(jsonDecode(raw) as Map<String, dynamic>));
    }
    setState(() => _loading = false);
  }

  Future<void> _saveSession(Session session) async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.setString('session', jsonEncode(session.toJson()));
    setState(() => _session = session);
  }

  Future<void> _clearSession() async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.remove('session');
    setState(() => _session = null);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Agenda Sync',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1F4E8C)),
        useMaterial3: true,
      ),
      home: _loading
          ? const Scaffold(body: Center(child: CircularProgressIndicator()))
          : _session == null
              ? AuthScreen(
                  apiClient: _apiClient,
                  onAuthenticated: _saveSession,
                )
              : HomeScreen(
                  session: _session!,
                  apiClient: _apiClient,
                  notificationService: _notificationService,
                  onSessionChanged: _saveSession,
                  onLogout: _clearSession,
                ),
    );
  }
}
