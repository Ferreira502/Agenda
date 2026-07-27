import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart' as fln;
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

import '../models.dart';

class LocalNotificationService {
  static const _eventChannel = fln.AndroidNotificationChannel(
    'agenda_events',
    'Eventos da agenda',
    description: 'Lembretes de eventos agendados.',
    importance: fln.Importance.max,
    playSound: true,
    enableVibration: true,
  );

  final fln.FlutterLocalNotificationsPlugin _plugin = fln.FlutterLocalNotificationsPlugin();

  Future<void> initialize() async {
    const settings = fln.InitializationSettings(
      android: fln.AndroidInitializationSettings('@mipmap/ic_launcher'),
      iOS: fln.DarwinInitializationSettings(),
      macOS: fln.DarwinInitializationSettings(),
    );

    await _configureLocalTimeZone();
    await _plugin.initialize(settings);
    await _configurePermissions();
    await _configureChannels();
  }

  Future<void> syncTaskReminder(TaskItem task) async {
    if (task.reminderMinutesBefore < 0) return;
  }

  Future<void> syncAllEventReminders(Iterable<CalendarEvent> events) async {
    if (!_supportsScheduledNotifications) {
      return;
    }

    for (final event in events) {
      await syncEventReminder(event);
    }
  }

  Future<void> syncEventReminder(CalendarEvent event) async {
    if (!_supportsScheduledNotifications) {
      return;
    }

    final notificationId = _eventNotificationId(event.id);
    await _plugin.cancel(notificationId);

    final scheduledAt = _eventReminderDate(event);
    if (scheduledAt == null || !scheduledAt.isAfter(DateTime.now())) {
      return;
    }

    await _plugin.zonedSchedule(
      notificationId,
      'Evento: ${event.title}',
      _eventBody(event),
      tz.TZDateTime.from(scheduledAt, tz.local),
      const fln.NotificationDetails(
        android: fln.AndroidNotificationDetails(
          'agenda_events',
          'Eventos da agenda',
          channelDescription: 'Lembretes de eventos agendados.',
          importance: fln.Importance.max,
          priority: fln.Priority.high,
          playSound: true,
          enableVibration: true,
          category: fln.AndroidNotificationCategory.reminder,
        ),
        iOS: fln.DarwinNotificationDetails(
          presentAlert: true,
          presentBadge: true,
          presentSound: true,
        ),
        macOS: fln.DarwinNotificationDetails(
          presentAlert: true,
          presentBadge: true,
          presentSound: true,
        ),
      ),
      uiLocalNotificationDateInterpretation: fln.UILocalNotificationDateInterpretation.absoluteTime,
      androidScheduleMode: fln.AndroidScheduleMode.exactAllowWhileIdle,
      payload: 'event:${event.id}',
    );
  }

  Future<void> cancelEventReminder(int eventId) async {
    if (!_supportsScheduledNotifications) {
      return;
    }

    await _plugin.cancel(_eventNotificationId(eventId));
  }

  Future<void> _configureChannels() async {
    final androidImplementation = _plugin.resolvePlatformSpecificImplementation<fln.AndroidFlutterLocalNotificationsPlugin>();
    await androidImplementation?.createNotificationChannel(_eventChannel);
  }

  Future<void> _configurePermissions() async {
    if (!kIsWeb && Platform.isAndroid) {
      final androidImplementation = _plugin.resolvePlatformSpecificImplementation<fln.AndroidFlutterLocalNotificationsPlugin>();
      await androidImplementation?.requestNotificationsPermission();
      await androidImplementation?.requestExactAlarmsPermission();
      return;
    }

    if (!kIsWeb && (Platform.isIOS || Platform.isMacOS)) {
      final darwinImplementation = _plugin.resolvePlatformSpecificImplementation<fln.IOSFlutterLocalNotificationsPlugin>();
      await darwinImplementation?.requestPermissions(
        alert: true,
        badge: true,
        sound: true,
      );
    }
  }

  Future<void> _configureLocalTimeZone() async {
    tz.initializeTimeZones();

    if (!_supportsScheduledNotifications) {
      return;
    }

    try {
      final timeZoneName = await FlutterTimezone.getLocalTimezone();
      tz.setLocalLocation(tz.getLocation(timeZoneName));
    } catch (_) {
      tz.setLocalLocation(tz.getLocation('UTC'));
    }
  }

  DateTime? _eventReminderDate(CalendarEvent event) {
    if (event.startTime == null) {
      return null;
    }

    final eventDateTime = DateTime(
      event.eventDate.year,
      event.eventDate.month,
      event.eventDate.day,
      event.startTime!.hour,
      event.startTime!.minute,
    );

    return eventDateTime.subtract(Duration(minutes: event.reminderMinutesBefore));
  }

  String _eventBody(CalendarEvent event) {
    final timeLabel = event.startTime == null
        ? 'sem horario definido'
        : '${event.startTime!.hour.toString().padLeft(2, '0')}:${event.startTime!.minute.toString().padLeft(2, '0')}';

    return 'Comeca $timeLabel. ${event.notes.isEmpty ? 'Abra a agenda para ver os detalhes.' : event.notes}';
  }

  int _eventNotificationId(int eventId) => 100000 + eventId;

  bool get _supportsScheduledNotifications {
    if (kIsWeb) {
      return false;
    }

    return Platform.isAndroid || Platform.isIOS || Platform.isMacOS;
  }
}
