import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../models.dart';
import '../services/api_client.dart';
import '../services/local_notification_service.dart';
import 'event_editor_screen.dart';
import 'task_editor_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.session,
    required this.apiClient,
    required this.notificationService,
    required this.onSessionChanged,
    required this.onLogout,
  });

  final Session session;
  final AgendaApiClient apiClient;
  final LocalNotificationService notificationService;
  final ValueChanged<Session> onSessionChanged;
  final VoidCallback onLogout;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabIndex = 0;
  bool _loading = true;
  String? _error;
  List<TaskItem> _tasks = const [];
  List<CalendarEvent> _events = const [];
  DateTime _selectedDay = DateUtils.dateOnly(DateTime.now());
  late DateTime _visibleMonth;

  @override
  void initState() {
    super.initState();
    _visibleMonth = DateTime(_selectedDay.year, _selectedDay.month);
    _reload();
  }

  @override
  void didUpdateWidget(covariant HomeScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.session.activeWorkspaceId != widget.session.activeWorkspaceId) {
      _reload();
    }
  }

  @override
  Widget build(BuildContext context) {
    final workspace = widget.session.workspaces.firstWhere(
      (item) => item.id == widget.session.activeWorkspaceId,
      orElse: () => widget.session.workspaces.first,
    );

    return Scaffold(
      appBar: AppBar(
        title: Text('Agenda de ${widget.session.fullName}'),
        actions: [
          DropdownButton<int>(
            value: widget.session.activeWorkspaceId,
            items: widget.session.workspaces
                .map((workspace) => DropdownMenuItem<int>(
                      value: workspace.id,
                      child: Text('${workspace.name} (${workspace.role})'),
                    ))
                .toList(),
            onChanged: (value) {
              if (value == null) return;
              widget.onSessionChanged(widget.session.copyWith(activeWorkspaceId: value));
            },
          ),
          const SizedBox(width: 12),
          Text(workspace.name),
          const SizedBox(width: 16),
          IconButton(onPressed: widget.onLogout, icon: const Icon(Icons.logout)),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _tabIndex == 1 ? _openTaskEditor : _openEventEditor,
        icon: const Icon(Icons.add),
        label: Text(_tabIndex == 1 ? 'Nova tarefa' : 'Novo evento'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(_error!, textAlign: TextAlign.center),
                ))
              : switch (_tabIndex) {
                  0 => _buildAgendaView(),
                  1 => _buildTaskList(),
                  _ => _buildEventList(),
                },
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (value) => setState(() => _tabIndex = value),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.calendar_month), label: 'Agenda'),
          NavigationDestination(icon: Icon(Icons.checklist), label: 'Tarefas'),
          NavigationDestination(icon: Icon(Icons.event), label: 'Eventos'),
        ],
      ),
    );
  }

  Widget _buildAgendaView() {
    final selectedEvents = _eventsForDate(_selectedDay);
    final selectedTasks = _tasksForDate(_selectedDay);
    final monthCells = _buildMonthCells();
    final today = DateUtils.dateOnly(DateTime.now());

    return RefreshIndicator(
      onRefresh: _reload,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              IconButton(
                onPressed: () => setState(() => _visibleMonth = DateTime(_visibleMonth.year, _visibleMonth.month - 1)),
                icon: const Icon(Icons.chevron_left),
              ),
              Expanded(
                child: Text(
                  DateFormat('MMMM yyyy').format(_visibleMonth),
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
              IconButton(
                onPressed: () => setState(() => _visibleMonth = DateTime(_visibleMonth.year, _visibleMonth.month + 1)),
                icon: const Icon(Icons.chevron_right),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const Row(
            children: [
              _WeekdayLabel('D'),
              _WeekdayLabel('S'),
              _WeekdayLabel('T'),
              _WeekdayLabel('Q'),
              _WeekdayLabel('Q'),
              _WeekdayLabel('S'),
              _WeekdayLabel('S'),
            ],
          ),
          const SizedBox(height: 8),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: monthCells.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
            ),
            itemBuilder: (context, index) {
              final cellDate = monthCells[index];
              final sameMonth = cellDate.month == _visibleMonth.month;
              final isSelected = DateUtils.isSameDay(cellDate, _selectedDay);
              final isToday = DateUtils.isSameDay(cellDate, today);
              final eventCount = _eventsForDate(cellDate).length;
              final taskCount = _tasksForDate(cellDate).where((task) => !task.isDone).length;

              return InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => setState(() {
                  _selectedDay = cellDate;
                  _visibleMonth = DateTime(cellDate.year, cellDate.month);
                }),
                child: Container(
                  decoration: BoxDecoration(
                    color: isSelected ? Theme.of(context).colorScheme.primaryContainer : Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: isToday ? Theme.of(context).colorScheme.primary : Colors.black12,
                    ),
                  ),
                  padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        '${cellDate.day}',
                        style: TextStyle(
                          color: sameMonth ? null : Colors.black38,
                          fontWeight: isSelected || isToday ? FontWeight.w700 : FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 6),
                      if (eventCount > 0 || taskCount > 0)
                        Wrap(
                          spacing: 4,
                          children: [
                            if (eventCount > 0) _MarkerChip(label: '$eventCount e', color: Colors.indigo),
                            if (taskCount > 0) _MarkerChip(label: '$taskCount t', color: Colors.teal),
                          ],
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 20),
          Text(
            DateFormat("dd 'de' MMMM").format(_selectedDay),
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 12),
          if (selectedEvents.isEmpty && selectedTasks.isEmpty)
            _buildEmptyCard('Nenhum evento ou tarefa para este dia.')
          else ...[
            if (selectedEvents.isNotEmpty) ...[
              const _SectionTitle('Eventos'),
              ...selectedEvents.map(_buildAgendaEventCard),
            ],
            if (selectedTasks.isNotEmpty) ...[
              const SizedBox(height: 12),
              const _SectionTitle('Tarefas'),
              ...selectedTasks.map(_buildAgendaTaskCard),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildTaskList() {
    final dateFormat = DateFormat('dd/MM/yyyy');

    return RefreshIndicator(
      onRefresh: _reload,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemBuilder: (context, index) {
          final task = _tasks[index];
          final dueText = task.dueDate == null ? 'Sem data' : dateFormat.format(task.dueDate!);
          final recurrenceText = _recurrenceLabel(task.recurrenceType, task.recurrenceInterval);

          return ListTile(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            tileColor: Colors.white,
            title: Text(task.title),
            subtitle: Text('$dueText - $recurrenceText - lembrete ${task.reminderMinutesBefore} min antes'),
            leading: Checkbox(
              value: task.isDone,
              onChanged: (value) async {
                final updated = await widget.apiClient.updateTask(
                  widget.session,
                  TaskItem(
                    id: task.id,
                    title: task.title,
                    category: task.category,
                    priority: task.priority,
                    isDone: value ?? false,
                    dueDate: task.dueDate,
                    dueTime: task.dueTime,
                    estimateLabel: task.estimateLabel,
                    recurrenceType: task.recurrenceType,
                    recurrenceInterval: task.recurrenceInterval,
                    recurrenceUntil: task.recurrenceUntil,
                    reminderMinutesBefore: task.reminderMinutesBefore,
                    notes: task.notes,
                  ),
                );

                setState(() {
                  _tasks = _tasks.map((item) => item.id == updated.id ? updated : item).toList();
                });
              },
            ),
            trailing: PopupMenuButton<String>(
              onSelected: (value) {
                if (value == 'edit') {
                  _openTaskEditor(task: task);
                } else {
                  _deleteTask(task.id);
                }
              },
              itemBuilder: (context) => const [
                PopupMenuItem(value: 'edit', child: Text('Editar')),
                PopupMenuItem(value: 'delete', child: Text('Excluir')),
              ],
            ),
          );
        },
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemCount: _tasks.length,
      ),
    );
  }

  Widget _buildEventList() {
    final dateFormat = DateFormat('dd/MM/yyyy');

    return RefreshIndicator(
      onRefresh: _reload,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemBuilder: (context, index) {
          final event = _events[index];
          final dateText = dateFormat.format(event.eventDate);
          final recurrenceText = _recurrenceLabel(event.recurrenceType, event.recurrenceInterval);
          final timeText = event.startTime == null ? 'Sem horario' : event.startTime!.format(context);

          return ListTile(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
            tileColor: Colors.white,
            title: Text(event.title),
            subtitle: Text('$dateText - $timeText - $recurrenceText - lembrete ${event.reminderMinutesBefore} min antes'),
            trailing: PopupMenuButton<String>(
              onSelected: (value) {
                if (value == 'edit') {
                  _openEventEditor(event: event);
                } else {
                  _deleteEvent(event.id);
                }
              },
              itemBuilder: (context) => const [
                PopupMenuItem(value: 'edit', child: Text('Editar')),
                PopupMenuItem(value: 'delete', child: Text('Excluir')),
              ],
            ),
          );
        },
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemCount: _events.length,
      ),
    );
  }

  Future<void> _reload() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final tasks = await widget.apiClient.loadTasks(widget.session);
      final events = await widget.apiClient.loadEvents(widget.session);
      await widget.notificationService.syncAllEventReminders(events);
      setState(() {
        _tasks = tasks;
        _events = events;
      });
    } catch (error) {
      setState(() => _error = error.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _openTaskEditor({TaskItem? task}) async {
    final result = await Navigator.of(context).push<TaskItem>(
      MaterialPageRoute(
        builder: (_) => TaskEditorScreen(initialTask: task),
      ),
    );

    if (result == null) return;

    final saved = task == null
        ? await widget.apiClient.createTask(widget.session, result)
        : await widget.apiClient.updateTask(widget.session, result);

    await widget.notificationService.syncTaskReminder(saved);
    await _reload();
  }

  Future<void> _openEventEditor({CalendarEvent? event}) async {
    final result = await Navigator.of(context).push<CalendarEvent>(
      MaterialPageRoute(
        builder: (_) => EventEditorScreen(initialEvent: event),
      ),
    );

    if (result == null) return;

    final saved = event == null
        ? await widget.apiClient.createEvent(widget.session, result)
        : await widget.apiClient.updateEvent(widget.session, result);

    await widget.notificationService.syncEventReminder(saved);
    await _reload();
  }

  Future<void> _deleteTask(int id) async {
    await widget.apiClient.deleteTask(widget.session, id);
    await _reload();
  }

  Future<void> _deleteEvent(int id) async {
    await widget.apiClient.deleteEvent(widget.session, id);
    await widget.notificationService.cancelEventReminder(id);
    await _reload();
  }

  List<DateTime> _buildMonthCells() {
    final firstDayOfMonth = DateTime(_visibleMonth.year, _visibleMonth.month, 1);
    final firstWeekdayOffset = firstDayOfMonth.weekday % 7;
    final start = firstDayOfMonth.subtract(Duration(days: firstWeekdayOffset));

    return List<DateTime>.generate(42, (index) => DateUtils.dateOnly(start.add(Duration(days: index))));
  }

  List<CalendarEvent> _eventsForDate(DateTime date) {
    final dateOnly = DateUtils.dateOnly(date);
    final items = _events.where((event) => DateUtils.isSameDay(event.eventDate, dateOnly)).toList();
    items.sort((a, b) {
      final aMinutes = (a.startTime?.hour ?? 99) * 60 + (a.startTime?.minute ?? 99);
      final bMinutes = (b.startTime?.hour ?? 99) * 60 + (b.startTime?.minute ?? 99);
      return aMinutes.compareTo(bMinutes);
    });
    return items;
  }

  List<TaskItem> _tasksForDate(DateTime date) {
    final dateOnly = DateUtils.dateOnly(date);
    final items = _tasks.where((task) => task.dueDate != null && DateUtils.isSameDay(task.dueDate, dateOnly)).toList();
    items.sort((a, b) => a.title.compareTo(b.title));
    return items;
  }

  Widget _buildAgendaEventCard(CalendarEvent event) {
    final timeText = event.startTime == null ? 'Sem horario' : event.startTime!.format(context);

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
        leading: const CircleAvatar(child: Icon(Icons.event, size: 18)),
        title: Text(event.title),
        subtitle: Text('$timeText - lembrete ${event.reminderMinutesBefore} min antes${event.notes.isEmpty ? '' : '\n${event.notes}'}'),
        isThreeLine: event.notes.isNotEmpty,
        trailing: PopupMenuButton<String>(
          onSelected: (value) {
            if (value == 'edit') {
              _openEventEditor(event: event);
            } else {
              _deleteEvent(event.id);
            }
          },
          itemBuilder: (context) => const [
            PopupMenuItem(value: 'edit', child: Text('Editar')),
            PopupMenuItem(value: 'delete', child: Text('Excluir')),
          ],
        ),
      ),
    );
  }

  Widget _buildAgendaTaskCard(TaskItem task) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: CheckboxListTile(
        value: task.isDone,
        onChanged: (value) async {
          final updated = await widget.apiClient.updateTask(
            widget.session,
            TaskItem(
              id: task.id,
              title: task.title,
              category: task.category,
              priority: task.priority,
              isDone: value ?? false,
              dueDate: task.dueDate,
              dueTime: task.dueTime,
              estimateLabel: task.estimateLabel,
              recurrenceType: task.recurrenceType,
              recurrenceInterval: task.recurrenceInterval,
              recurrenceUntil: task.recurrenceUntil,
              reminderMinutesBefore: task.reminderMinutesBefore,
              notes: task.notes,
            ),
          );

          setState(() {
            _tasks = _tasks.map((item) => item.id == updated.id ? updated : item).toList();
          });
        },
        title: Text(task.title),
        subtitle: Text(task.notes.isEmpty ? 'Prioridade ${task.priority.name}' : '${task.notes}\nPrioridade ${task.priority.name}'),
        controlAffinity: ListTileControlAffinity.leading,
        secondary: IconButton(
          onPressed: () => _openTaskEditor(task: task),
          icon: const Icon(Icons.edit_outlined),
        ),
      ),
    );
  }

  Widget _buildEmptyCard(String text) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(child: Text(text, textAlign: TextAlign.center)),
      ),
    );
  }

  String _recurrenceLabel(RecurrenceType type, int interval) {
    switch (type) {
      case RecurrenceType.none:
        return 'sem repeticao';
      case RecurrenceType.daily:
        return interval == 1 ? 'todo dia' : 'a cada $interval dias';
      case RecurrenceType.weekly:
        return interval == 1 ? 'toda semana' : 'a cada $interval semanas';
      case RecurrenceType.biweekly:
        return 'a cada 15 dias';
      case RecurrenceType.monthly:
        return interval == 1 ? 'todo mes' : 'a cada $interval meses';
    }
  }
}

class _WeekdayLabel extends StatelessWidget {
  const _WeekdayLabel(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Center(
        child: Text(
          label,
          style: Theme.of(context).textTheme.labelMedium?.copyWith(color: Colors.black54),
        ),
      ),
    );
  }
}

class _MarkerChip extends StatelessWidget {
  const _MarkerChip({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Text(
        label,
        style: TextStyle(fontSize: 10, color: color, fontWeight: FontWeight.w600),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(label, style: Theme.of(context).textTheme.titleSmall),
    );
  }
}
