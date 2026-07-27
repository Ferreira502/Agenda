import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models.dart';

class AgendaApiClient {
  AgendaApiClient({
    this.baseUrl = 'http://10.0.2.2:3333',
    http.Client? httpClient,
  }) : _httpClient = httpClient ?? http.Client();

  final String baseUrl;
  final http.Client _httpClient;

  Future<Session> login({
    required String email,
    required String password,
  }) async {
    final response = await _post(
      '/auth/login',
      body: {'email': email, 'password': password},
    );

    return Session(
      token: response['token'] as String,
      userId: response['user']['id'] as int,
      fullName: response['user']['full_name'] as String,
      email: response['user']['email'] as String,
      workspaces: (response['workspaces'] as List<dynamic>)
          .map((item) => Workspace.fromJson(item as Map<String, dynamic>))
          .toList(),
      activeWorkspaceId: (response['workspaces'] as List<dynamic>).isEmpty
          ? null
          : (response['workspaces'] as List<dynamic>).first['id'] as int,
    );
  }

  Future<Session> register({
    required String fullName,
    required String workspaceName,
    required String email,
    required String password,
  }) async {
    final response = await _post(
      '/auth/register',
      body: {
        'fullName': fullName,
        'workspaceName': workspaceName,
        'email': email,
        'password': password,
      },
    );

    final workspace = Workspace.fromJson(response['workspace'] as Map<String, dynamic>);

    return Session(
      token: response['token'] as String,
      userId: response['user']['id'] as int,
      fullName: response['user']['full_name'] as String,
      email: response['user']['email'] as String,
      workspaces: [workspace],
      activeWorkspaceId: workspace.id,
    );
  }

  Future<List<TaskItem>> loadTasks(Session session) async {
    final response = await _get('/tasks/workspace/${session.activeWorkspaceId}', token: session.token);
    return (response as List<dynamic>)
        .map((item) => TaskItem.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<List<CalendarEvent>> loadEvents(Session session) async {
    final response = await _get('/events/workspace/${session.activeWorkspaceId}', token: session.token);
    return (response as List<dynamic>)
        .map((item) => CalendarEvent.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<TaskItem> createTask(Session session, TaskItem task) async {
    final response = await _post('/tasks', token: session.token, body: task.toCreateJson(session.activeWorkspaceId!));
    return TaskItem.fromJson(response);
  }

  Future<TaskItem> updateTask(Session session, TaskItem task) async {
    final response = await _patch('/tasks/${task.id}', token: session.token, body: task.toUpdateJson());
    return TaskItem.fromJson(response);
  }

  Future<void> deleteTask(Session session, int taskId) async {
    await _delete('/tasks/$taskId', token: session.token);
  }

  Future<CalendarEvent> createEvent(Session session, CalendarEvent event) async {
    final response = await _post('/events', token: session.token, body: event.toCreateJson(session.activeWorkspaceId!));
    return CalendarEvent.fromJson(response);
  }

  Future<CalendarEvent> updateEvent(Session session, CalendarEvent event) async {
    final response = await _patch('/events/${event.id}', token: session.token, body: event.toUpdateJson());
    return CalendarEvent.fromJson(response);
  }

  Future<void> deleteEvent(Session session, int eventId) async {
    await _delete('/events/$eventId', token: session.token);
  }

  Future<dynamic> _get(String path, {String? token}) async {
    final response = await _httpClient.get(Uri.parse('$baseUrl$path'), headers: _headers(token));
    return _decodeResponse(response);
  }

  Future<Map<String, dynamic>> _post(String path, {String? token, required Map<String, dynamic> body}) async {
    final response = await _httpClient.post(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    return _decodeResponse(response) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> _patch(String path, {String? token, required Map<String, dynamic> body}) async {
    final response = await _httpClient.patch(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    return _decodeResponse(response) as Map<String, dynamic>;
  }

  Future<void> _delete(String path, {String? token}) async {
    final response = await _httpClient.delete(Uri.parse('$baseUrl$path'), headers: _headers(token));
    _decodeResponse(response);
  }

  Map<String, String> _headers(String? token) => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  dynamic _decodeResponse(http.Response response) {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (response.body.isEmpty) return null;
      return jsonDecode(response.body);
    }

    final body = response.body.isEmpty ? {} : jsonDecode(response.body) as Map<String, dynamic>;
    throw Exception(body['error'] ?? 'Erro ao comunicar com a API.');
  }
}
