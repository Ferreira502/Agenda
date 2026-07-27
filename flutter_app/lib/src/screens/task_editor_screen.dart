import 'package:flutter/material.dart';

import '../models.dart';

class TaskEditorScreen extends StatefulWidget {
  const TaskEditorScreen({super.key, this.initialTask});

  final TaskItem? initialTask;

  @override
  State<TaskEditorScreen> createState() => _TaskEditorScreenState();
}

class _TaskEditorScreenState extends State<TaskEditorScreen> {
  late final TextEditingController _titleController;
  late final TextEditingController _estimateController;
  late final TextEditingController _notesController;
  late final TextEditingController _intervalController;
  late final TextEditingController _reminderController;
  Category _category = Category.work;
  Priority _priority = Priority.medium;
  DateTime? _dueDate;
  TimeOfDay? _dueTime;
  DateTime? _recurrenceUntil;
  RecurrenceType _recurrenceType = RecurrenceType.none;

  @override
  void initState() {
    super.initState();
    final task = widget.initialTask;
    _titleController = TextEditingController(text: task?.title ?? '');
    _estimateController = TextEditingController(text: task?.estimateLabel ?? '');
    _notesController = TextEditingController(text: task?.notes ?? '');
    _intervalController = TextEditingController(text: '${task?.recurrenceInterval ?? 1}');
    _reminderController = TextEditingController(text: '${task?.reminderMinutesBefore ?? 0}');
    _category = task?.category ?? Category.work;
    _priority = task?.priority ?? Priority.medium;
    _dueDate = task?.dueDate;
    _dueTime = task?.dueTime;
    _recurrenceUntil = task?.recurrenceUntil;
    _recurrenceType = task?.recurrenceType ?? RecurrenceType.none;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.initialTask == null ? 'Nova tarefa' : 'Editar tarefa')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(controller: _titleController, decoration: const InputDecoration(labelText: 'Titulo')),
          const SizedBox(height: 12),
          DropdownButtonFormField<Category>(
            initialValue: _category,
            decoration: const InputDecoration(labelText: 'Categoria'),
            items: Category.values.map((item) => DropdownMenuItem(value: item, child: Text(item.name))).toList(),
            onChanged: (value) => setState(() => _category = value ?? _category),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<Priority>(
            initialValue: _priority,
            decoration: const InputDecoration(labelText: 'Prioridade'),
            items: Priority.values.map((item) => DropdownMenuItem(value: item, child: Text(item.name))).toList(),
            onChanged: (value) => setState(() => _priority = value ?? _priority),
          ),
          const SizedBox(height: 12),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(_dueDate == null ? 'Selecionar data' : _dueDate!.toIso8601String().substring(0, 10)),
            trailing: const Icon(Icons.calendar_today),
            onTap: _pickDueDate,
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(_dueTime == null ? 'Selecionar horario' : _dueTime!.format(context)),
            trailing: const Icon(Icons.access_time),
            onTap: _pickDueTime,
          ),
          TextField(controller: _estimateController, decoration: const InputDecoration(labelText: 'Estimativa')),
          const SizedBox(height: 12),
          DropdownButtonFormField<RecurrenceType>(
            initialValue: _recurrenceType,
            decoration: const InputDecoration(labelText: 'Recorrencia'),
            items: RecurrenceType.values.map((item) => DropdownMenuItem(value: item, child: Text(item.name))).toList(),
            onChanged: (value) => setState(() => _recurrenceType = value ?? _recurrenceType),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _intervalController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Intervalo da recorrencia'),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(_recurrenceUntil == null ? 'Repetir ate' : _recurrenceUntil!.toIso8601String().substring(0, 10)),
            trailing: const Icon(Icons.event_repeat),
            onTap: _pickRecurrenceUntil,
          ),
          TextField(
            controller: _reminderController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Minutos antes do lembrete'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _notesController,
            minLines: 3,
            maxLines: 5,
            decoration: const InputDecoration(labelText: 'Notas'),
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _submit,
            child: Text(widget.initialTask == null ? 'Criar tarefa' : 'Salvar alteracoes'),
          ),
        ],
      ),
    );
  }

  Future<void> _pickDueDate() async {
    final value = await showDatePicker(
      context: context,
      initialDate: _dueDate ?? DateTime.now(),
      firstDate: DateTime(2024),
      lastDate: DateTime(2035),
    );
    if (value != null) setState(() => _dueDate = value);
  }

  Future<void> _pickDueTime() async {
    final value = await showTimePicker(
      context: context,
      initialTime: _dueTime ?? TimeOfDay.now(),
    );
    if (value != null) setState(() => _dueTime = value);
  }

  Future<void> _pickRecurrenceUntil() async {
    final value = await showDatePicker(
      context: context,
      initialDate: _recurrenceUntil ?? (_dueDate ?? DateTime.now()),
      firstDate: DateTime(2024),
      lastDate: DateTime(2035),
    );
    if (value != null) setState(() => _recurrenceUntil = value);
  }

  void _submit() {
    final task = TaskItem(
      id: widget.initialTask?.id ?? 0,
      title: _titleController.text.trim(),
      category: _category,
      priority: _priority,
      isDone: widget.initialTask?.isDone ?? false,
      dueDate: _dueDate,
      dueTime: _dueTime,
      estimateLabel: _estimateController.text.trim().isEmpty ? null : _estimateController.text.trim(),
      recurrenceType: _recurrenceType,
      recurrenceInterval: int.tryParse(_intervalController.text) ?? 1,
      recurrenceUntil: _recurrenceUntil,
      reminderMinutesBefore: int.tryParse(_reminderController.text) ?? 0,
      notes: _notesController.text.trim(),
    );

    Navigator.of(context).pop(task);
  }
}
