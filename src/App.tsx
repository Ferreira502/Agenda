import { useEffect, useMemo, useRef, useState } from 'react';

type Category = 'work' | 'personal' | 'health' | 'finance' | 'social' | 'other';
type Priority = 'high' | 'medium' | 'low';
type Tab = 'calendar' | 'tasks';
type ViewMode = 'month' | 'week';
type TaskFilter = 'all' | Category;
type AuthMode = 'login' | 'register';

type EventItem = {
  id: number;
  name: string;
  date: string;
  time: string;
  cat: Category;
  dur: number;
  notes: string;
};

type TaskItem = {
  id: number;
  name: string;
  cat: Category;
  prio: Priority;
  done: boolean;
  date: string;
  est: string;
  notes: string;
};

type User = {
  id: number;
  full_name: string;
  email: string;
};

type Workspace = {
  id: number;
  name: string;
  role: 'owner' | 'admin' | 'member';
};

type SessionState = {
  token: string;
  user: User;
  workspaces: Workspace[];
  activeWorkspaceId: number | null;
};

type AuthFormState = {
  fullName: string;
  workspaceName: string;
  email: string;
  password: string;
};

type EventApi = {
  id: number;
  title: string;
  event_date: string;
  start_time: string | null;
  category: Category;
  duration_minutes: number;
  notes: string;
};

type TaskApi = {
  id: number;
  title: string;
  category: Category;
  priority: Priority;
  is_done: boolean;
  due_date: string | null;
  estimate_label: string | null;
  notes: string;
};

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3333';
const SESSION_KEY = 'agenda-web-session';
const today = new Date();
const MONTHS = ['Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
const WEEKDAYS_FULL = ['Domingo', 'Segunda-feira', 'Terca-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sabado'];
const CAT_COLORS: Record<Category, string> = { work: '#2563b8', personal: '#1a7f5a', health: '#be185d', finance: '#b45309', social: '#0f766e', other: '#7c3aed' };
const CAT_LABELS: Record<Category, string> = { work: 'Trabalho', personal: 'Pessoal', health: 'Saude', finance: 'Financas', social: 'Social', other: 'Outro' };
const PRIO_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const FILTERS: Array<{ value: TaskFilter; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'work', label: 'Trabalho' },
  { value: 'personal', label: 'Pessoal' },
  { value: 'health', label: 'Saude' },
  { value: 'finance', label: 'Financas' },
  { value: 'social', label: 'Social' }
];

function fmt(baseDate: Date, monthOffset = 0, dayOffset = 0) {
  const nextDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + monthOffset, baseDate.getDate() + dayOffset);
  return nextDate.toISOString().slice(0, 10);
}

function fmtDate(dateStr: string) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function normalizeDateValue(value: string | null | undefined) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function formatDur(minutes: number) {
  if (minutes === 0) return 'Dia todo';
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return `${hours}h${remaining ? `${remaining}min` : ''}`;
}

function buildEvMap(events: EventItem[]) {
  return events.reduce<Record<string, EventItem[]>>((acc, event) => {
    acc[event.date] ??= [];
    acc[event.date].push(event);
    return acc;
  }, {});
}

function buildTaskMap(tasks: TaskItem[]) {
  return tasks.reduce<Record<string, TaskItem[]>>((acc, task) => {
    if (!task.date) return acc;
    acc[task.date] ??= [];
    acc[task.date].push(task);
    return acc;
  }, {});
}

function mapEventFromApi(item: EventApi): EventItem {
  return {
    id: item.id,
    name: item.title,
    date: normalizeDateValue(item.event_date),
    time: item.start_time?.slice(0, 5) ?? '',
    cat: item.category,
    dur: item.duration_minutes,
    notes: item.notes ?? ''
  };
}

function mapTaskFromApi(item: TaskApi): TaskItem {
  return {
    id: item.id,
    name: item.title,
    cat: item.category,
    prio: item.priority,
    done: item.is_done,
    date: normalizeDateValue(item.due_date),
    est: item.estimate_label ?? '',
    notes: item.notes ?? ''
  };
}

function readStoredSession(): SessionState | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionState) : null;
  } catch {
    return null;
  }
}

function persistSession(session: SessionState | null) {
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }

  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function apiFetch<T>(path: string, options: RequestInit = {}, token?: string) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    let message = 'Falha ao comunicar com o servidor.';

    try {
      const errorBody = await response.json();
      if (typeof errorBody?.error === 'string') {
        message = errorBody.error;
      }
    } catch {
      // Ignore parse errors and use the default message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null as T;
  }

  return (await response.json()) as T;
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 13, height: 13 }}>
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zm3-9h2v7H9v-7zm4 0h2v7h-2v-7zM15.5 4l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>
  );
}

export default function App() {
  const storedSession = readStoredSession();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authForm, setAuthForm] = useState<AuthFormState>({ fullName: '', workspaceName: '', email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [currentTab, setCurrentTab] = useState<Tab>('calendar');
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(new Date(today));
  const [currentFilter, setCurrentFilter] = useState<TaskFilter>('all');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [toast, setToast] = useState('');
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState({ name: '', date: dateKey(today), time: '09:00', cat: 'work' as Category, dur: '60', notes: '' });
  const [taskForm, setTaskForm] = useState({ name: '', cat: 'work' as Category, prio: 'medium' as Priority, date: '', est: '', notes: '' });
  const [quickTask, setQuickTask] = useState({ name: '', cat: 'work' as Category, prio: 'medium' as Priority });
  const [session, setSession] = useState<SessionState | null>(storedSession);
  const [loadingSession, setLoadingSession] = useState(Boolean(storedSession));
  const [loadingData, setLoadingData] = useState(false);
  const [syncError, setSyncError] = useState('');
  const eventNameRef = useRef<HTMLInputElement>(null);
  const taskNameRef = useRef<HTMLInputElement>(null);

  const token = session?.token;
  const activeWorkspaceId = session?.activeWorkspaceId ?? session?.workspaces[0]?.id ?? null;
  const activeWorkspace = session?.workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;
  const todayKey = dateKey(today);
  const selectedKey = dateKey(selectedDate);
  const evMap = useMemo(() => buildEvMap(events), [events]);
  const taskMap = useMemo(() => buildTaskMap(tasks), [tasks]);

  const filteredTasks = useMemo(() => {
    const base = currentFilter === 'all' ? tasks : tasks.filter((task) => task.cat === currentFilter);
    return [...base].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return PRIO_ORDER[a.prio] - PRIO_ORDER[b.prio];
    });
  }, [currentFilter, tasks]);

  const pendingTasks = filteredTasks.filter((task) => !task.done);
  const doneTasks = filteredTasks.filter((task) => task.done);
  const totalTasks = tasks.length;
  const doneCount = tasks.filter((task) => task.done).length;
  const pendingCount = totalTasks - doneCount;
  const completionPct = totalTasks ? Math.round((doneCount / totalTasks) * 100) : 0;
  const badgeCount = pendingCount;
  const highPriorityTasks = tasks.filter((task) => task.prio === 'high' && !task.done).slice(0, 4);
  const monthTitle = `${MONTHS[viewMonth]} `;
  const detailEvents = events.filter((event) => event.date === selectedKey).sort((a, b) => a.time.localeCompare(b.time));
  const detailTasks = tasks.filter((task) => task.date === selectedKey).sort((a, b) => PRIO_ORDER[a.prio] - PRIO_ORDER[b.prio]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<{ date: Date; label: number; monthType: 'prev' | 'curr' | 'next' }> = [];

    for (let index = firstDay - 1; index >= 0; index -= 1) {
      cells.push({ date: new Date(viewYear, viewMonth - 1, daysInPrev - index), label: daysInPrev - index, monthType: 'prev' });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({ date: new Date(viewYear, viewMonth, day), label: day, monthType: 'curr' });
    }

    while (cells.length % 7 !== 0) {
      const nextLabel = cells.length - firstDay - daysInMonth + 1;
      cells.push({ date: new Date(viewYear, viewMonth + 1, nextLabel), label: nextLabel, monthType: 'next' });
    }

    return cells;
  }, [viewMonth, viewYear]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!eventModalOpen && !taskModalOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEventModalOpen(false);
        setTaskModalOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [eventModalOpen, taskModalOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && token) {
        event.preventDefault();
        openEventModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDate, token]);

  useEffect(() => {
    if (eventModalOpen) eventNameRef.current?.focus();
  }, [eventModalOpen]);

  useEffect(() => {
    if (taskModalOpen) taskNameRef.current?.focus();
  }, [taskModalOpen]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      if (!storedSession?.token) {
        setLoadingSession(false);
        return;
      }

      try {
        const payload = await apiFetch<{ user: User; workspaces: Workspace[] }>('/auth/me', {}, storedSession.token);
        if (cancelled) return;

        const nextSession: SessionState = {
          token: storedSession.token,
          user: payload.user,
          workspaces: payload.workspaces,
          activeWorkspaceId: storedSession.activeWorkspaceId ?? payload.workspaces[0]?.id ?? null
        };

        setSession(nextSession);
        persistSession(nextSession);
      } catch {
        if (cancelled) return;
        setSession(null);
        persistSession(null);
      } finally {
        if (!cancelled) {
          setLoadingSession(false);
        }
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!token || !activeWorkspaceId) {
      setEvents([]);
      setTasks([]);
      return;
    }

    let cancelled = false;

    async function loadWorkspaceData() {
      setLoadingData(true);
      setSyncError('');

      try {
        const [eventRows, taskRows] = await Promise.all([
          apiFetch<EventApi[]>(`/events/workspace/${activeWorkspaceId}`, {}, token),
          apiFetch<TaskApi[]>(`/tasks/workspace/${activeWorkspaceId}`, {}, token)
        ]);

        if (cancelled) return;

        setEvents(eventRows.map(mapEventFromApi));
        setTasks(taskRows.map(mapTaskFromApi));
      } catch (error) {
        if (cancelled) return;
        setSyncError(error instanceof Error ? error.message : 'Nao foi possivel sincronizar os dados.');
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    }

    void loadWorkspaceData();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId, token]);

  function showToast(message: string) {
    setToast(message);
  }

  function updateSession(nextSession: SessionState | null) {
    setSession(nextSession);
    persistSession(nextSession);
  }

  function changeMonth(direction: number) {
    let nextMonth = viewMonth + direction;
    let nextYear = viewYear;

    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }

    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    }

    setViewMonth(nextMonth);
    setViewYear(nextYear);
  }

  function goToday() {
    setSelectedDate(new Date(today));
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  }

  function selectDay(date: Date) {
    setSelectedDate(date);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  }

  function switchTab(tab: Tab) {
    setCurrentTab(tab);
  }

  function filterNavCat(category: Category) {
    setCurrentTab('tasks');
    setCurrentFilter(category);
  }

  async function submitAuth() {
    setAuthBusy(true);
    setAuthError('');

    try {
      if (authMode === 'register') {
        const payload = await apiFetch<{ token: string; user: User; workspace: Workspace }>('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: authForm.fullName.trim(),
            workspaceName: authForm.workspaceName.trim(),
            email: authForm.email.trim(),
            password: authForm.password
          })
        });

        const nextSession: SessionState = {
          token: payload.token,
          user: payload.user,
          workspaces: [payload.workspace],
          activeWorkspaceId: payload.workspace.id
        };

        updateSession(nextSession);
        showToast('Conta criada e sincronizacao ativada.');
      } else {
        const payload = await apiFetch<{ token: string; user: User; workspaces: Workspace[] }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: authForm.email.trim(),
            password: authForm.password
          })
        });

        const nextSession: SessionState = {
          token: payload.token,
          user: payload.user,
          workspaces: payload.workspaces,
          activeWorkspaceId: payload.workspaces[0]?.id ?? null
        };

        updateSession(nextSession);
        showToast('Login realizado com sucesso.');
      }

      setAuthForm({ fullName: '', workspaceName: '', email: '', password: '' });
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Falha na autenticacao.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function toggleTask(taskId: number) {
    const target = tasks.find((task) => task.id === taskId);
    if (!target || !token) return;

    const optimistic = !target.done;

    setTasks((current) => current.map((task) => (task.id === taskId ? { ...task, done: optimistic } : task)));

    try {
      const updated = await apiFetch<TaskApi>(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDone: optimistic })
      }, token);

      setTasks((current) => current.map((task) => (task.id === taskId ? mapTaskFromApi(updated) : task)));
      showToast(optimistic ? 'Tarefa concluida.' : 'Tarefa reaberta.');
    } catch (error) {
      setTasks((current) => current.map((task) => (task.id === taskId ? target : task)));
      setSyncError(error instanceof Error ? error.message : 'Falha ao atualizar a tarefa.');
    }
  }

  async function deleteTask(taskId: number) {
    if (!token) return;

    const previous = tasks;
    setTasks((current) => current.filter((task) => task.id !== taskId));

    try {
      await apiFetch<null>(`/tasks/${taskId}`, { method: 'DELETE' }, token);
      showToast('Tarefa removida.');
    } catch (error) {
      setTasks(previous);
      setSyncError(error instanceof Error ? error.message : 'Falha ao remover a tarefa.');
    }
  }

  async function deleteEvent(eventId: number) {
    if (!token) return;

    const previous = events;
    setEvents((current) => current.filter((event) => event.id !== eventId));

    try {
      await apiFetch<null>(`/events/${eventId}`, { method: 'DELETE' }, token);
      showToast('Evento removido.');
    } catch (error) {
      setEvents(previous);
      setSyncError(error instanceof Error ? error.message : 'Falha ao remover o evento.');
    }
  }

  async function quickAddTask() {
    const name = quickTask.name.trim();
    if (!name || !token || !activeWorkspaceId) return;

    try {
      const created = await apiFetch<TaskApi>('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          title: name,
          category: quickTask.cat,
          priority: quickTask.prio
        })
      }, token);

      setTasks((current) => [mapTaskFromApi(created), ...current]);
      setQuickTask((current) => ({ ...current, name: '' }));
      showToast('Tarefa adicionada.');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Falha ao criar a tarefa.');
    }
  }

  function openEventModal() {
    setEventForm({ name: '', date: selectedKey, time: '09:00', cat: 'work', dur: '60', notes: '' });
    setEventModalOpen(true);
  }

  async function saveEvent() {
    const name = eventForm.name.trim();
    if (!name) {
      eventNameRef.current?.focus();
      return;
    }

    if (!token || !activeWorkspaceId) return;

    try {
      const created = await apiFetch<EventApi>('/events', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          title: name,
          category: eventForm.cat,
          eventDate: eventForm.date,
          startTime: eventForm.time,
          durationMinutes: Number(eventForm.dur),
          notes: eventForm.notes.trim()
        })
      }, token);

      setEvents((current) => [...current, mapEventFromApi(created)]);
      setEventModalOpen(false);
      showToast('Evento criado.');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Falha ao criar o evento.');
    }
  }

  function openTaskModal() {
    setTaskForm({ name: '', cat: 'work', prio: 'medium', date: '', est: '', notes: '' });
    setTaskModalOpen(true);
  }

  async function saveTask() {
    const name = taskForm.name.trim();
    if (!name) {
      taskNameRef.current?.focus();
      return;
    }

    if (!token || !activeWorkspaceId) return;

    try {
      const created = await apiFetch<TaskApi>('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          title: name,
          category: taskForm.cat,
          priority: taskForm.prio,
          dueDate: taskForm.date || null,
          estimateLabel: taskForm.est || null,
          notes: taskForm.notes.trim()
        })
      }, token);

      setTasks((current) => [mapTaskFromApi(created), ...current]);
      setTaskModalOpen(false);
      showToast('Tarefa criada.');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Falha ao criar a tarefa.');
    }
  }

  function changeWorkspace(workspaceId: number) {
    if (!session) return;

    const nextSession = { ...session, activeWorkspaceId: workspaceId };
    updateSession(nextSession);
    showToast('Workspace alterado.');
  }

  function logout() {
    updateSession(null);
    setEvents([]);
    setTasks([]);
    setSyncError('');
    showToast('Sessao encerrada.');
  }

  function renderTaskItem(task: TaskItem) {
    const overdue = task.date && !task.done && fmtDate(task.date) < today;

    return (
      <div key={task.id} className={`task-item${task.done ? ' done' : ''}`} style={{ animationDelay: `${(task.id % 10) / 100}s` }}>
        <div className={`task-prio-bar prio-${task.prio}`}></div>
        <button className={`task-check${task.done ? ' checked' : ''}`} onClick={() => void toggleTask(task.id)} aria-label={task.done ? 'Reabrir tarefa' : 'Concluir tarefa'}></button>
        <div className="task-body">
          <div className="task-name">{task.name}</div>
          <div className="task-meta">
            <span className={`task-tag tag-${task.cat}`}>{CAT_LABELS[task.cat]}</span>
            <span className={`prio-badge ${task.prio}`}>{task.prio === 'high' ? 'Alta' : task.prio === 'medium' ? 'Media' : 'Baixa'}</span>
            {task.date && (
              <span className={`task-date${overdue ? ' overdue' : ''}`}>
                {fmtDate(task.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
              </span>
            )}
            {task.est && <span className="task-date">{task.est}</span>}
          </div>
        </div>
        <div className="task-actions">
          <button className="task-action-btn del" onClick={() => void deleteTask(task.id)} title="Excluir" aria-label="Excluir tarefa">
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }

  if (loadingSession) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Reconectando sua agenda</h1>
          <p>Validando sessao e preparando os dados sincronizados.</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-badge">Agenda sincronizada</div>
          <h1>{authMode === 'login' ? 'Entrar na sua agenda' : 'Criar conta e ativar a nuvem'}</h1>
          <p>Use a mesma conta no navegador, desktop e celular para ver as mesmas tarefas e eventos.</p>
          <div className="auth-switch">
            <button className={`view-btn${authMode === 'login' ? ' active' : ''}`} onClick={() => setAuthMode('login')}>Login</button>
            <button className={`view-btn${authMode === 'register' ? ' active' : ''}`} onClick={() => setAuthMode('register')}>Cadastro</button>
          </div>
          {authMode === 'register' && (
            <>
              <label className="form-label">Nome completo</label>
              <input className="form-input" value={authForm.fullName} onChange={(event) => setAuthForm((current) => ({ ...current, fullName: event.target.value }))} />
              <label className="form-label">Nome do workspace</label>
              <input className="form-input" value={authForm.workspaceName} onChange={(event) => setAuthForm((current) => ({ ...current, workspaceName: event.target.value }))} placeholder="Ex: Equipe Agenda" />
            </>
          )}
          <label className="form-label">Email</label>
          <input className="form-input" type="email" value={authForm.email} onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))} />
          <label className="form-label">Senha</label>
          <input className="form-input" type="password" value={authForm.password} onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') void submitAuth(); }} />
          {authError && <div className="auth-error">{authError}</div>}
          <button className="btn btn-primary auth-submit" onClick={() => void submitAuth()} disabled={authBusy}>
            {authBusy ? 'Processando...' : authMode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <svg viewBox="0 0 24 24">
                <path d="M19 4H5C3.89 4 3 4.9 3 6v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 14 12 14s-3.5-1.57-3.5-3.5S10.07 7 12 7zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 17.18 9.64 16 12 16s4.53 1.18 6.24 2.19c.48.38.76.97.76 1.58V20z" />
              </svg>
            </div>
            <span className="brand-name">Agenda</span>
          </div>

          <div className="sidebar-session">
            <div className="session-name">{session.user.full_name}</div>
            <div className="session-email">{session.user.email}</div>
            <select className="workspace-select" value={activeWorkspaceId ?? ''} onChange={(event) => changeWorkspace(Number(event.target.value))}>
              {session.workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name} ({workspace.role})
                </option>
              ))}
            </select>
            <button className="btn btn-ghost session-logout" onClick={logout}>Sair</button>
          </div>

          <nav className="sidebar-nav">
            <div className="nav-label">Visualizacao</div>
            <button className={`nav-btn${currentTab === 'calendar' ? ' active' : ''}`} onClick={() => switchTab('calendar')}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z" />
              </svg>
              Calendario
            </button>
            <button className={`nav-btn${currentTab === 'tasks' ? ' active' : ''}`} onClick={() => switchTab('tasks')}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58A9.956 9.956 0 0112 17c2.36 0 4.53 1.18 6.24 2.19.48.38.76.97.76 1.58V19z" />
              </svg>
              Tarefas
              <span className="nav-badge">{badgeCount}</span>
            </button>

            <div className="nav-label">Categorias</div>
            {(['work', 'personal', 'health', 'finance', 'social'] as Category[]).map((category) => (
              <button key={category} className="nav-btn" onClick={() => filterNavCat(category)}>
                <svg viewBox="0 0 24 24" fill="currentColor" style={{ color: CAT_COLORS[category] }}>
                  <path d="M12 2 2 7l10 5 10-5-10-5Zm0 8.4L4 6.9V17l8 4 8-4V6.9l-8 3.5Z" />
                </svg>
                {CAT_LABELS[category]}
              </button>
            ))}
          </nav>

          <div className="sidebar-mini-cal">
            <div className="mini-cal-header">
              <span className="mini-cal-title">{MONTHS_SHORT[viewMonth]} {viewYear}</span>
              <div className="mini-nav">
                <button className="mini-nav-btn" onClick={() => changeMonth(-1)} title="Mes anterior" aria-label="Mes anterior">
                  <ChevronLeftIcon />
                </button>
                <button className="mini-nav-btn" onClick={() => changeMonth(1)} title="Proximo mes" aria-label="Proximo mes">
                  <ChevronRightIcon />
                </button>
              </div>
            </div>
            <div className="mini-grid">
              {WEEKDAYS.map((day) => (
                <div key={`mini-dow-${day}`} className="mini-dow">{day[0]}</div>
              ))}
              {calendarCells.map(({ date, label, monthType }) => {
                const key = dateKey(date);
                const hasEvent = Boolean(evMap[key]?.length || taskMap[key]?.length);

                return (
                  <button
                    key={`mini-${key}`}
                    className={`mini-day${monthType !== 'curr' ? ' other' : ''}${key === todayKey ? ' today' : ''}${key === selectedKey && key !== todayKey ? ' selected' : ''}${hasEvent ? ' has-event' : ''}`}
                    onClick={() => selectDay(date)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        <header className="topbar">
          <div className="topbar-title">
            {currentTab === 'calendar' ? (
              <>
                {monthTitle}
                <span>{viewYear}</span>
              </>
            ) : (
              <>
                Tarefas <span>pendentes</span>
              </>
            )}
          </div>
          <div className="topbar-actions">
            <div className={`sync-pill${loadingData ? ' syncing' : ''}`}>
              {loadingData ? 'Sincronizando...' : activeWorkspace ? `Workspace: ${activeWorkspace.name}` : 'Sem workspace'}
            </div>
            {currentTab === 'calendar' && (
              <>
                <div className="view-switcher">
                  <button className={`view-btn${viewMode === 'month' ? ' active' : ''}`} onClick={() => setViewMode('month')}>Mes</button>
                  <button className={`view-btn${viewMode === 'week' ? ' active' : ''}`} onClick={() => setViewMode('week')}>Semana</button>
                </div>
                <div className="cal-nav-group">
                  <button className="cal-nav-btn prev" onClick={() => changeMonth(-1)} title="Mes anterior" aria-label="Mes anterior">
                    <ChevronLeftIcon />
                  </button>
                  <button className="today-pill" onClick={goToday}>Hoje</button>
                  <button className="cal-nav-btn next" onClick={() => changeMonth(1)} title="Proximo mes" aria-label="Proximo mes">
                    <ChevronRightIcon />
                  </button>
                </div>
              </>
            )}
            <button className="btn btn-primary" onClick={currentTab === 'calendar' ? openEventModal : openTaskModal}>
              <PlusIcon />
              {currentTab === 'calendar' ? 'Novo evento' : 'Nova tarefa'}
            </button>
          </div>
        </header>

        <main className="main">
          {syncError && <div className="sync-error">{syncError}</div>}

          <div className={`panel${currentTab === 'calendar' ? ' active' : ''}`} id="panel-calendar">
            <div className="cal-wrap">
              <div className="cal-body">
                <div className="dow-row">
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="dow-cell">{day}</div>
                  ))}
                </div>
                <div className="cal-grid-scroll">
                  <div className="cal-grid">
                    {calendarCells.map(({ date, label, monthType }) => {
                      const key = dateKey(date);
                      const dayEvents = evMap[key] ?? [];
                      const dayTasksMap = taskMap[key] ?? [];
                      const totalItems = dayEvents.length + dayTasksMap.length;
                      const shownEvents = dayEvents.slice(0, 3);
                      const shownTasks = dayTasksMap.slice(Math.max(0, 3 - shownEvents.length));
                      const shownCount = shownEvents.length + shownTasks.length;

                      return (
                        <div
                          key={key}
                          className={`cal-cell${monthType !== 'curr' ? ' other-month' : ''}${key === todayKey ? ' today' : ''}${key === selectedKey ? ' selected' : ''}`}
                          onClick={() => selectDay(date)}
                        >
                          <div className="day-num">{label}</div>
                          {shownEvents.map((event) => (
                            <div
                              key={`event-${event.id}`}
                              className={`event-pill ev-${event.cat}`}
                              onClick={(clickEvent) => {
                                clickEvent.stopPropagation();
                                selectDay(date);
                              }}
                            >
                              <span className="ev-dot"></span>
                              <span>{event.time ? `${event.time} ` : ''}{event.name}</span>
                            </div>
                          ))}
                          {shownTasks.map((task) => (
                            <div
                              key={`task-${task.id}`}
                              className={`task-pill ${task.cat}-pill${task.done ? ' done-pill' : ''}`}
                              title={task.done ? 'Concluida' : 'Pendente'}
                              onClick={(clickEvent) => {
                                clickEvent.stopPropagation();
                                void toggleTask(task.id);
                              }}
                            >
                              <span className={`tp-check${task.done ? ' checked' : ''}`}></span>
                              <span>{task.name}</span>
                            </div>
                          ))}
                          {totalItems > shownCount && <div className="more-events">+{totalItems - shownCount} mais</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="day-detail">
                <div className="day-detail-header">
                  <div>
                    <div className="day-detail-date">{selectedDate.getDate()}</div>
                    <div className="day-detail-weekday">
                      {WEEKDAYS_FULL[selectedDate.getDay()]}, {selectedDate.toLocaleDateString('pt-BR', { month: 'long' })}
                    </div>
                  </div>
                </div>
                <div className="day-detail-events">
                  {detailEvents.length === 0 && detailTasks.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">Agenda vazia</div>
                      <div className="empty-text">Nenhum evento ou tarefa neste dia</div>
                    </div>
                  ) : (
                    <>
                      {detailEvents.length > 0 && (
                        <>
                          <div className="detail-section-sep"><span>Eventos</span></div>
                          {detailEvents.map((event) => (
                            <div key={event.id} className={`detail-ev-item ev-${event.cat}`}>
                              <div className="detail-ev-info">
                                <div className="detail-ev-name">{event.name}</div>
                                <div className="detail-ev-time">{event.time}{event.dur ? ` · ${formatDur(event.dur)}` : ''} · {CAT_LABELS[event.cat]}</div>
                                {event.notes && <div style={{ fontSize: 11, color: 'var(--ink3)', marginTop: 3 }}>{event.notes}</div>}
                              </div>
                              <button className="detail-ev-delete" onClick={() => void deleteEvent(event.id)} title="Remover">x</button>
                            </div>
                          ))}
                        </>
                      )}

                      {detailTasks.length > 0 && (
                        <>
                          <div className="detail-section-sep"><span>Tarefas</span></div>
                          {detailTasks.map((task) => {
                            const overdue = task.date && !task.done && fmtDate(task.date) < today;

                            return (
                              <div key={task.id} className={`detail-task-item ${task.cat}${task.done ? ' done-task' : ''}`}>
                                <button
                                  className={`detail-task-check${task.done ? ' checked' : ''}`}
                                  onClick={() => void toggleTask(task.id)}
                                  title={task.done ? 'Reabrir' : 'Concluir'}
                                  aria-label={task.done ? 'Reabrir tarefa' : 'Concluir tarefa'}
                                ></button>
                                <div className="detail-ev-info">
                                  <div className="detail-ev-name" style={task.done ? { textDecoration: 'line-through', color: 'var(--ink3)' } : undefined}>{task.name}</div>
                                  <div className="detail-ev-time" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                                    <span className={`task-tag tag-${task.cat}`} style={{ fontSize: 10, padding: '1px 6px' }}>{CAT_LABELS[task.cat]}</span>
                                    <span className={`prio-badge ${task.prio}`} style={{ fontSize: 10 }}>{task.prio === 'high' ? 'Alta' : task.prio === 'medium' ? 'Media' : 'Baixa'}</span>
                                    {overdue && <span style={{ color: 'var(--rose)', fontSize: 10 }}>Atrasada</span>}
                                  </div>
                                </div>
                                <button className="detail-ev-delete" onClick={() => void deleteTask(task.id)} title="Remover">x</button>
                              </div>
                            );
                          })}
                        </>
                      )}
                    </>
                  )}
                </div>
                <button className="add-ev-quick" onClick={openEventModal}>+ Adicionar evento</button>
              </div>
            </div>
          </div>

          <div className={`panel${currentTab === 'tasks' ? ' active' : ''}`} id="panel-tasks">
            <div className="tasks-panel">
              <div className="tasks-main">
                <div className="tasks-header">
                  <h2>Minhas Tarefas</h2>
                  <button className="btn btn-primary" onClick={openTaskModal}>
                    <PlusIcon />
                    Nova tarefa
                  </button>
                </div>

                <div className="filter-row">
                  {FILTERS.map((filter) => (
                    <button
                      key={filter.value}
                      className={`filter-chip${currentFilter === filter.value ? ' active' : ''}`}
                      onClick={() => setCurrentFilter(filter.value)}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                <div className="add-task-bar">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16, color: 'var(--ink3)', flexShrink: 0 }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <input
                    type="text"
                    value={quickTask.name}
                    placeholder="Adicionar tarefa rapidamente... (Enter para salvar)"
                    onChange={(event) => setQuickTask((current) => ({ ...current, name: event.target.value }))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void quickAddTask();
                    }}
                  />
                  <div className="add-task-selects">
                    <select value={quickTask.cat} onChange={(event) => setQuickTask((current) => ({ ...current, cat: event.target.value as Category }))}>
                      <option value="work">Trabalho</option>
                      <option value="personal">Pessoal</option>
                      <option value="health">Saude</option>
                      <option value="finance">Financas</option>
                      <option value="social">Social</option>
                      <option value="other">Outro</option>
                    </select>
                    <select value={quickTask.prio} onChange={(event) => setQuickTask((current) => ({ ...current, prio: event.target.value as Priority }))}>
                      <option value="medium">Media</option>
                      <option value="high">Alta</option>
                      <option value="low">Baixa</option>
                    </select>
                  </div>
                  <button className="btn-add-task" onClick={() => void quickAddTask()}>Adicionar</button>
                </div>

                <div>
                  {pendingTasks.length === 0 && doneTasks.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 20px' }}>
                      <div className="empty-icon">Tudo pronto</div>
                      <div className="empty-text">Nenhuma tarefa encontrada. Adicione uma nova acima.</div>
                    </div>
                  ) : (
                    <>
                      {pendingTasks.length > 0 && (
                        <div className="task-section">
                          <div className="task-section-title">Pendentes <span className="section-count">{pendingTasks.length}</span></div>
                          {pendingTasks.map(renderTaskItem)}
                        </div>
                      )}
                      {doneTasks.length > 0 && (
                        <div className="task-section">
                          <div className="task-section-title">Concluidas <span className="section-count">{doneTasks.length}</span></div>
                          {doneTasks.map(renderTaskItem)}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="tasks-sidebar-right">
                <div className="stat-card">
                  <div className="stat-card-title">Progresso hoje</div>
                  <div className="stat-num">{doneCount}</div>
                  <div className="stat-sub">tarefas concluidas</div>
                  <div className="progress-wrap">
                    <div className="progress-label">
                      <span>{doneCount} de {totalTasks}</span>
                      <span>{completionPct}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${completionPct}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-title">Por categoria</div>
                  <div>
                    {(['work', 'personal', 'health', 'finance', 'social', 'other'] as Category[])
                      .map((category) => ({ category, count: tasks.filter((task) => task.cat === category).length }))
                      .filter((item) => item.count > 0)
                      .map(({ category, count }) => (
                        <div key={category} className="cat-row">
                          <div className="cat-dot" style={{ background: CAT_COLORS[category] }}></div>
                          <div className="cat-name">{CAT_LABELS[category]}</div>
                          <div className="cat-bar-wrap">
                            <div className="cat-bar" style={{ width: `${Math.round((count / Math.max(totalTasks, 1)) * 100)}%`, background: CAT_COLORS[category] }}></div>
                          </div>
                          <div className="cat-count">{count}</div>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-title">Prioridade Alta</div>
                  <div style={{ fontSize: 12, color: 'var(--ink3)' }}>
                    {highPriorityTasks.length === 0 ? (
                      <span style={{ color: 'var(--green)', fontWeight: 500 }}>Tudo em dia.</span>
                    ) : (
                      highPriorityTasks.map((task) => (
                        <div
                          key={task.id}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, padding: '6px 8px', background: 'var(--rose-l)', borderRadius: 6, cursor: 'pointer' }}
                          onClick={() => void toggleTask(task.id)}
                        >
                          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--rose)', flexShrink: 0 }}></div>
                          <span style={{ fontSize: 12, color: 'var(--ink)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.name}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-card-title">Pendentes</div>
                  <div className="stat-num" style={{ fontSize: 28 }}>{pendingCount}</div>
                  <div className="stat-sub">aguardando conclusao</div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <div className={`modal-overlay${eventModalOpen ? ' open' : ''}`} onClick={(event) => { if (event.target === event.currentTarget) setEventModalOpen(false); }}>
        <div className="modal">
          <div className="modal-header">
            <span className="modal-title">Novo Evento</span>
            <button className="modal-close" onClick={() => setEventModalOpen(false)}>x</button>
          </div>
          <div className="form-group">
            <label className="form-label">Nome do evento</label>
            <input ref={eventNameRef} className="form-input" type="text" placeholder="Ex: Reuniao de equipe, Consulta..." value={eventForm.name} onChange={(event) => setEventForm((current) => ({ ...current, name: event.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Data</label>
              <input className="form-input" type="date" value={eventForm.date} onChange={(event) => setEventForm((current) => ({ ...current, date: event.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Horario</label>
              <input className="form-input" type="time" value={eventForm.time} onChange={(event) => setEventForm((current) => ({ ...current, time: event.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={eventForm.cat} onChange={(event) => setEventForm((current) => ({ ...current, cat: event.target.value as Category }))}>
                <option value="work">Trabalho</option>
                <option value="personal">Pessoal</option>
                <option value="health">Saude</option>
                <option value="finance">Financas</option>
                <option value="social">Social</option>
                <option value="other">Outro</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Duracao</label>
              <select className="form-input" value={eventForm.dur} onChange={(event) => setEventForm((current) => ({ ...current, dur: event.target.value }))}>
                <option value="30">30 min</option>
                <option value="60">1 hora</option>
                <option value="90">1h30</option>
                <option value="120">2 horas</option>
                <option value="0">Dia todo</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notas</label>
            <textarea className="form-input" rows={2} placeholder="Detalhes adicionais..." style={{ resize: 'vertical' }} value={eventForm.notes} onChange={(event) => setEventForm((current) => ({ ...current, notes: event.target.value }))}></textarea>
          </div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setEventModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={() => void saveEvent()}>Salvar evento</button>
          </div>
        </div>
      </div>

      <div className={`modal-overlay${taskModalOpen ? ' open' : ''}`} onClick={(event) => { if (event.target === event.currentTarget) setTaskModalOpen(false); }}>
        <div className="modal">
          <div className="modal-header">
            <span className="modal-title">Nova Tarefa</span>
            <button className="modal-close" onClick={() => setTaskModalOpen(false)}>x</button>
          </div>
          <div className="form-group">
            <label className="form-label">Nome da tarefa</label>
            <input ref={taskNameRef} className="form-input" type="text" placeholder="O que precisa ser feito?" value={taskForm.name} onChange={(event) => setTaskForm((current) => ({ ...current, name: event.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={taskForm.cat} onChange={(event) => setTaskForm((current) => ({ ...current, cat: event.target.value as Category }))}>
                <option value="work">Trabalho</option>
                <option value="personal">Pessoal</option>
                <option value="health">Saude</option>
                <option value="finance">Financas</option>
                <option value="social">Social</option>
                <option value="other">Outro</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Prioridade</label>
              <select className="form-input" value={taskForm.prio} onChange={(event) => setTaskForm((current) => ({ ...current, prio: event.target.value as Priority }))}>
                <option value="high">Alta</option>
                <option value="medium">Media</option>
                <option value="low">Baixa</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Prazo</label>
              <input className="form-input" type="date" value={taskForm.date} onChange={(event) => setTaskForm((current) => ({ ...current, date: event.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Estimativa</label>
              <select className="form-input" value={taskForm.est} onChange={(event) => setTaskForm((current) => ({ ...current, est: event.target.value }))}>
                <option value="">Nenhuma</option>
                <option value="15min">15 min</option>
                <option value="30min">30 min</option>
                <option value="1h">1 hora</option>
                <option value="2h">2 horas</option>
                <option value="1d">1 dia</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notas</label>
            <textarea className="form-input" rows={2} placeholder="Detalhes, links, contexto..." style={{ resize: 'vertical' }} value={taskForm.notes} onChange={(event) => setTaskForm((current) => ({ ...current, notes: event.target.value }))}></textarea>
          </div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setTaskModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={() => void saveTask()}>Criar tarefa</button>
          </div>
        </div>
      </div>

      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </>
  );
}
