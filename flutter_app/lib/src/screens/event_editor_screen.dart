import 'package:flutter/material.dart';

import '../models.dart';

class EventEditorScreen extends StatefulWidget {
  const EventEditorScreen({super.key, this.initialEvent});

  final CalendarEvent? initialEvent;

  @override
  State<EventEditorScreen> createState() => _EventEditorScreenState();
}

class _EventEditorScreenState extends State<EventEditorScreen> {
  late final TextEditingController _titleController;
  late final TextEditingController _durationController;
  late final TextEditingController _notesController;
  late final TextEditingController _intervalController;
  late final TextEditingController _reminderController;
  Category _category = Category.work;
  DateTime _eventDate = DateTime.now();
  TimeOfDay? _startTime;
  DateTime? _recurrenceUntil;
  RecurrenceType _recurrenceType = RecurrenceType.none;

  @override
  void initState() {
    super.initState();
    final event = widget.initialEvent;
    _titleController = TextEditingController(text: event?.title ?? '');
    _durationController = TextEditingController(text: '${event?.durationMinutes ?? 60}');
    _notesController = TextEditingController(text: event?.notes ?? '');
    _intervalController = TextEditingController(text: '${event?.recurrenceInterval ?? 1}');
    _reminderController = TextEditingController(text: '${event?.reminderMinutesBefore ?? 0}');
    _category = event?.category ?? Category.work;
    _eventDate = event?.eventDate ?? DateTime.now();
    _startTime = event?.startTime;
    _recurrenceUntil = event?.recurrenceUntil;
    _recurrenceType = event?.recurrenceType ?? RecurrenceType.none;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.initialEvent == null ? 'Novo evento' : 'Editar evento')),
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
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(_eventDate.toIso8601String().substring(0, 10)),
            trailing: const Icon(Icons.calendar_today),
            onTap: _pickDate,
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(_startTime == null ? 'Selecionar horario' : _startTime!.format(context)),
            trailing: const Icon(Icons.access_time),
            onTap: _pickTime,
          ),
          TextField(
            controller: _durationController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Duracao em minutos'),
          ),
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
            child: Text(widget.initialEvent == null ? 'Criar evento' : 'Salvar alteracoes'),
          ),
        ],
      ),
    );
  }

  Future<void> _pickDate() async {
    final value = await showDatePicker(
      context: context,
      initialDate: _eventDate,
      firstDate: DateTime(2024),
      lastDate: DateTime(2035),
    );
    if (value != null) setState(() => _eventDate = value);
  }

  Future<void> _pickTime() async {
    final value = await showTimePicker(
      context: context,
      initialTime: _startTime ?? TimeOfDay.now(),
    );
    if (value != null) setState(() => _startTime = value);
  }

  Future<void> _pickRecurrenceUntil() async {
    final value = await showDatePicker(
      context: context,
      initialDate: _recurrenceUntil ?? _eventDate,
      firstDate: DateTime(2024),
      lastDate: DateTime(2035),
    );
    if (value != null) setState(() => _recurrenceUntil = value);
  }

  void _submit() {
    final event = CalendarEvent(
      id: widget.initialEvent?.id ?? 0,
      title: _titleController.text.trim(),
      category: _category,
      eventDate: _eventDate,
      startTime: _startTime,
      durationMinutes: int.tryParse(_durationController.text) ?? 60,
      recurrenceType: _recurrenceType,
      recurrenceInterval: int.tryParse(_intervalController.text) ?? 1,
      recurrenceUntil: _recurrenceUntil,
      reminderMinutesBefore: int.tryParse(_reminderController.text) ?? 0,
      notes: _notesController.text.trim(),
    );

    Navigator.of(context).pop(event);
  }
}
