import 'package:flutter/material.dart';

enum Category { work, personal, health, finance, social, other }

enum Priority { high, medium, low }

enum RecurrenceType { none, daily, weekly, biweekly, monthly }

class Session {
  const Session({
    required this.token,
    required this.userId,
    required this.fullName,
    required this.email,
    required this.workspaces,
    required this.activeWorkspaceId,
  });

  final String token;
  final int userId;
  final String fullName;
  final String email;
  final List<Workspace> workspaces;
  final int? activeWorkspaceId;

  Session copyWith({
    String? token,
    int? userId,
    String? fullName,
    String? email,
    List<Workspace>? workspaces,
    int? activeWorkspaceId,
  }) {
    return Session(
      token: token ?? this.token,
      userId: userId ?? this.userId,
      fullName: fullName ?? this.fullName,
      email: email ?? this.email,
      workspaces: workspaces ?? this.workspaces,
      activeWorkspaceId: activeWorkspaceId ?? this.activeWorkspaceId,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'token': token,
      'userId': userId,
      'fullName': fullName,
      'email': email,
      'workspaces': workspaces.map((item) => item.toJson()).toList(),
      'activeWorkspaceId': activeWorkspaceId,
    };
  }

  factory Session.fromJson(Map<String, dynamic> json) {
    return Session(
      token: json['token'] as String,
      userId: json['userId'] as int,
      fullName: json['fullName'] as String,
      email: json['email'] as String,
      workspaces: (json['workspaces'] as List<dynamic>? ?? const [])
          .map((item) => Workspace.fromJson(item as Map<String, dynamic>))
          .toList(),
      activeWorkspaceId: json['activeWorkspaceId'] as int?,
    );
  }
}

class Workspace {
  const Workspace({
    required this.id,
    required this.name,
    required this.role,
  });

  final int id;
  final String name;
  final String role;

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'role': role};

  factory Workspace.fromJson(Map<String, dynamic> json) {
    return Workspace(
      id: json['id'] as int,
      name: json['name'] as String,
      role: json['role'] as String,
    );
  }
}

class TaskItem {
  const TaskItem({
    required this.id,
    required this.title,
    required this.category,
    required this.priority,
    required this.isDone,
    this.dueDate,
    this.dueTime,
    this.estimateLabel,
    this.recurrenceType = RecurrenceType.none,
    this.recurrenceInterval = 1,
    this.recurrenceUntil,
    this.reminderMinutesBefore = 0,
    this.notes = '',
  });

  final int id;
  final String title;
  final Category category;
  final Priority priority;
  final bool isDone;
  final DateTime? dueDate;
  final TimeOfDay? dueTime;
  final String? estimateLabel;
  final RecurrenceType recurrenceType;
  final int recurrenceInterval;
  final DateTime? recurrenceUntil;
  final int reminderMinutesBefore;
  final String notes;

  factory TaskItem.fromJson(Map<String, dynamic> json) {
    return TaskItem(
      id: json['id'] as int,
      title: json['title'] as String,
      category: _categoryFromValue(json['category'] as String?),
      priority: _priorityFromValue(json['priority'] as String?),
      isDone: json['is_done'] as bool? ?? false,
      dueDate: _dateFromValue(json['due_date'] as String?),
      dueTime: _timeFromValue(json['due_time'] as String?),
      estimateLabel: json['estimate_label'] as String?,
      recurrenceType: _recurrenceFromValue(json['recurrence_type'] as String?),
      recurrenceInterval: json['recurrence_interval'] as int? ?? 1,
      recurrenceUntil: _dateFromValue(json['recurrence_until'] as String?),
      reminderMinutesBefore: json['reminder_minutes_before'] as int? ?? 0,
      notes: json['notes'] as String? ?? '',
    );
  }

  Map<String, dynamic> toCreateJson(int workspaceId) {
    return {
      'workspaceId': workspaceId,
      'title': title,
      'category': category.name,
      'priority': priority.name,
      'dueDate': _dateToApi(dueDate),
      'dueTime': _timeToApi(dueTime),
      'estimateLabel': estimateLabel,
      'recurrenceType': recurrenceType.name,
      'recurrenceInterval': recurrenceInterval,
      'recurrenceUntil': _dateToApi(recurrenceUntil),
      'reminderMinutesBefore': reminderMinutesBefore,
      'notes': notes,
    };
  }

  Map<String, dynamic> toUpdateJson() => toCreateJson(0)..remove('workspaceId');
}

class CalendarEvent {
  const CalendarEvent({
    required this.id,
    required this.title,
    required this.category,
    required this.eventDate,
    this.startTime,
    this.durationMinutes = 0,
    this.recurrenceType = RecurrenceType.none,
    this.recurrenceInterval = 1,
    this.recurrenceUntil,
    this.reminderMinutesBefore = 0,
    this.notes = '',
  });

  final int id;
  final String title;
  final Category category;
  final DateTime eventDate;
  final TimeOfDay? startTime;
  final int durationMinutes;
  final RecurrenceType recurrenceType;
  final int recurrenceInterval;
  final DateTime? recurrenceUntil;
  final int reminderMinutesBefore;
  final String notes;

  factory CalendarEvent.fromJson(Map<String, dynamic> json) {
    return CalendarEvent(
      id: json['id'] as int,
      title: json['title'] as String,
      category: _categoryFromValue(json['category'] as String?),
      eventDate: _dateFromValue(json['event_date'] as String?) ?? DateTime.now(),
      startTime: _timeFromValue(json['start_time'] as String?),
      durationMinutes: json['duration_minutes'] as int? ?? 0,
      recurrenceType: _recurrenceFromValue(json['recurrence_type'] as String?),
      recurrenceInterval: json['recurrence_interval'] as int? ?? 1,
      recurrenceUntil: _dateFromValue(json['recurrence_until'] as String?),
      reminderMinutesBefore: json['reminder_minutes_before'] as int? ?? 0,
      notes: json['notes'] as String? ?? '',
    );
  }

  Map<String, dynamic> toCreateJson(int workspaceId) {
    return {
      'workspaceId': workspaceId,
      'title': title,
      'category': category.name,
      'eventDate': _dateToApi(eventDate),
      'startTime': _timeToApi(startTime),
      'durationMinutes': durationMinutes,
      'recurrenceType': recurrenceType.name,
      'recurrenceInterval': recurrenceInterval,
      'recurrenceUntil': _dateToApi(recurrenceUntil),
      'reminderMinutesBefore': reminderMinutesBefore,
      'notes': notes,
    };
  }

  Map<String, dynamic> toUpdateJson() => toCreateJson(0)..remove('workspaceId');
}

DateTime? _dateFromValue(String? value) {
  if (value == null || value.isEmpty) return null;
  return DateTime.tryParse(value.substring(0, 10));
}

TimeOfDay? _timeFromValue(String? value) {
  if (value == null || value.isEmpty) return null;
  final parts = value.split(':');
  if (parts.length < 2) return null;
  return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
}

String? _dateToApi(DateTime? value) => value?.toIso8601String().substring(0, 10);

String? _timeToApi(TimeOfDay? value) {
  if (value == null) return null;
  final hour = value.hour.toString().padLeft(2, '0');
  final minute = value.minute.toString().padLeft(2, '0');
  return '$hour:$minute';
}

Category _categoryFromValue(String? value) {
  return Category.values.firstWhere(
    (item) => item.name == value,
    orElse: () => Category.other,
  );
}

Priority _priorityFromValue(String? value) {
  return Priority.values.firstWhere(
    (item) => item.name == value,
    orElse: () => Priority.medium,
  );
}

RecurrenceType _recurrenceFromValue(String? value) {
  return RecurrenceType.values.firstWhere(
    (item) => item.name == value,
    orElse: () => RecurrenceType.none,
  );
}
