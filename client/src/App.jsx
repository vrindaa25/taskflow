import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ListTodo,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  checkHealth,
  createTask,
  deleteTask,
  fetchStats,
  fetchTasks,
  updateTask,
} from './api/tasks';
import BentoStats from './components/BentoStats';
import DeleteModal from './components/DeleteModal';
import TaskCard from './components/TaskCard';
import TaskModal from './components/TaskModal';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from './utils/taskHelpers';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  priority: '',
  overdue: '',
  assignee: '',
  sort: 'dueDate',
  order: 'asc',
  page: 1,
  limit: 8,
};

export default function App() {
  const [view, setView] = useState('dashboard');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  const [health, setHealth] = useState('checking');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 8, totalPages: 1 });
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState('');
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadHealth = useCallback(async () => {
    try {
      const res = await checkHealth();
      setHealth(res.status === 'ok' ? 'online' : 'degraded');
    } catch {
      setHealth('offline');
    }
  }, []);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetchStats();
      setStats(res.data);
    } catch {
      // Main API error is surfaced in the tasks list panel
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadTasks = useCallback(async (signal) => {
    setTasksLoading(true);
    setTasksError('');
    try {
      const res = await fetchTasks(filters, signal);
      setTasks(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: filters.limit, totalPages: 1 });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setTasksError(err.message || 'Failed to load tasks.');
    } finally {
      setTasksLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadHealth();
    loadStats();
  }, [loadHealth, loadStats]);

  useEffect(() => {
    const controller = new AbortController();
    loadTasks(controller.signal);
    return () => controller.abort();
  }, [loadTasks]);

  const refreshAll = async () => {
    await Promise.all([loadHealth(), loadStats(), loadTasks()]);
    showToast('Synced with MongoDB');
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.priority || filters.overdue || filters.assignee
  );

  const clearFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
  };

  const handleQuickFilter = (patch) => {
    setSearchInput('');
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      sort: prev.sort,
      order: prev.order,
      ...patch,
      page: 1,
    }));
    setView('tasks');
  };

  const handleFilterAssignee = (email) => {
    setFilters((prev) => ({ ...prev, assignee: email, page: 1 }));
    if (email) setView('tasks');
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
      showToast('Task updated');
    } else {
      await createTask(payload);
      showToast('Task created');
    }
    await Promise.all([loadTasks(), loadStats()]);
  };

  const handleStatusChange = async (task, nextStatus) => {
    if (task.status === nextStatus) return;
    setBusyTaskId(task._id);
    try {
      await updateTask(task._id, { status: nextStatus });
      showToast(`Moved to ${nextStatus}`);
      await Promise.all([loadTasks(), loadStats()]);
    } catch (err) {
      showToast(err.message || 'Could not update status', 'error');
    } finally {
      setBusyTaskId('');
    }
  };

  const handleToggleComplete = (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    handleStatusChange(task, nextStatus);
  };

  const handleConfirmDelete = async (task) => {
    setDeleteBusy(true);
    try {
      await deleteTask(task._id);
      setDeletingTask(null);
      showToast('Task deleted');
      if (tasks.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }));
        await loadStats();
      } else {
        await Promise.all([loadTasks(), loadStats()]);
      }
    } catch (err) {
      showToast(err.message || 'Could not delete task', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-neutral-950">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-orange-500">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-none tracking-tight text-neutral-950">
                TaskFlow
              </h1>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health === 'online'
                      ? 'bg-orange-500'
                      : health === 'checking'
                      ? 'bg-neutral-400'
                      : 'bg-neutral-950'
                  }`}
                />
                {health === 'online'
                  ? 'API Connected'
                  : health === 'checking'
                  ? 'Checking API…'
                  : 'API Offline'}
              </div>
            </div>
          </div>

          <nav className="flex items-center rounded-xl border border-neutral-200 bg-neutral-50 p-1">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === 'dashboard'
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setView('tasks')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === 'tasks'
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" />
              Tasks
              {stats && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    view === 'tasks'
                      ? 'bg-orange-500 text-white'
                      : 'bg-neutral-200 text-neutral-700'
                  }`}
                >
                  {stats.total}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshAll}
              title="Refresh data"
              className="rounded-xl border border-neutral-200 bg-white p-2 text-neutral-600 transition hover:border-neutral-950 hover:text-neutral-950"
            >
              <RefreshCw
                className={`h-4 w-4 ${tasksLoading || statsLoading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600 sm:text-sm"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              New Task
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {view === 'dashboard' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-950">
                  Workspace Overview
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Real-time execution metrics across status, priority, and assignee workload.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('tasks')}
                className="text-xs font-semibold text-orange-600 hover:underline sm:text-sm"
              >
                Open full task manager →
              </button>
            </div>

            <BentoStats
              stats={stats}
              loading={statsLoading}
              activeAssignee={filters.assignee}
              onFilterAssignee={handleFilterAssignee}
              onQuickFilter={handleQuickFilter}
            />
          </>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-neutral-950">
                {view === 'dashboard' ? 'Priority Queue' : 'All Tasks'}
              </h2>
              <p className="text-xs text-neutral-500">
                {tasksLoading
                  ? 'Fetching tasks…'
                  : `Showing ${tasks.length} of ${pagination.total} task${pagination.total === 1 ? '' : 's'}`}
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-neutral-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, notes, or #tag..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-neutral-950 focus:bg-white"
              />
            </div>

            <select
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
              className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-neutral-950 lg:col-span-2"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={filters.priority}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, priority: e.target.value, page: 1 }))
              }
              className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-neutral-950 lg:col-span-2"
            >
              <option value="">All priorities</option>
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  overdue: prev.overdue === 'true' ? '' : 'true',
                  page: 1,
                }))
              }
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition lg:col-span-1 ${
                filters.overdue === 'true'
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
              }`}
            >
              Overdue
            </button>

            <div className="flex items-center gap-1.5 lg:col-span-3">
              <select
                value={filters.sort}
                onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
                className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-neutral-950"
              >
                <option value="dueDate">Sort: Due date</option>
                <option value="createdAt">Sort: Created</option>
                <option value="updatedAt">Sort: Updated</option>
                <option value="title">Sort: Title</option>
              </select>
              <button
                type="button"
                title={`Order: ${filters.order}`}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    order: prev.order === 'asc' ? 'desc' : 'asc',
                    page: 1,
                  }))
                }
                className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-950"
              >
                <ArrowDownUp className="h-3.5 w-3.5" />
                {filters.order.toUpperCase()}
              </button>
            </div>
          </div>

          {filters.assignee && (
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-2.5 py-1 font-medium text-white">
                Assignee: {filters.assignee}
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, assignee: '', page: 1 }))}
                  className="text-neutral-400 hover:text-orange-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          )}

          {tasksError ? (
            <div className="rounded-2xl border border-orange-300 bg-orange-50 p-6 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-orange-600" />
              <h3 className="mt-2 text-sm font-bold text-neutral-950">Unable to load tasks</h3>
              <p className="mt-1 text-xs text-neutral-600">{tasksError}</p>
              <button
                type="button"
                onClick={refreshAll}
                className="mt-4 rounded-xl bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
              >
                Retry Connection
              </button>
            </div>
          ) : tasksLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-2xl border border-neutral-200 bg-white p-5"
                >
                  <div className="h-4 w-56 rounded bg-neutral-200" />
                  <div className="mt-3 h-3 w-80 max-w-full rounded bg-neutral-100" />
                </div>
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center">
              <ListTodo className="mx-auto h-8 w-8 text-neutral-300" />
              <h3 className="mt-3 text-sm font-bold text-neutral-950">
                {hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet'}
              </h3>
              <p className="mt-1 text-xs text-neutral-500">
                {hasActiveFilters
                  ? 'Try adjusting search keywords or clearing active filters.'
                  : 'Create your first task to start tracking execution.'}
              </p>
              <button
                type="button"
                onClick={hasActiveFilters ? clearFilters : openCreateModal}
                className="mt-4 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
              >
                {hasActiveFilters ? 'Clear Filters' : 'Create First Task'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  busy={busyTaskId === task._id}
                  onToggleComplete={handleToggleComplete}
                  onStatusChange={handleStatusChange}
                  onEdit={openEditModal}
                  onDelete={setDeletingTask}
                />
              ))}
            </div>
          )}

          {!tasksLoading && !tasksError && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-xs">
              <span className="text-neutral-500">
                Page <span className="font-semibold text-neutral-950">{pagination.page}</span> of{' '}
                <span className="font-semibold text-neutral-950">{pagination.totalPages}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 font-medium text-neutral-700 transition hover:border-neutral-950 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 font-medium text-neutral-700 transition hover:border-neutral-950 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <TaskModal
        open={modalOpen}
        task={editingTask}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
      />

      <DeleteModal
        task={deletingTask}
        busy={deleteBusy}
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.type === 'error'
              ? 'bg-orange-600 text-white'
              : 'bg-neutral-950 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-orange-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
