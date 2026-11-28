import { useCallback, useEffect, useState } from "react";
import { taskApi } from "./services/api";
import type { Task, TaskPayload, TaskPriority, TaskStats, TaskStatus } from "./types/task";
import { StatsCards } from "./components/StatsCards";
import { TaskCard } from "./components/TaskCard";
import { TaskModal } from "./components/TaskModal";
import { ChatPanel } from "./components/ChatPanel";

const INITIAL_STATS: TaskStats = {
  total: 0,
  todo: 0,
  in_progress: 0,
  done: 0,
  high_priority_open: 0,
};

export function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats>(INITIAL_STATS);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fetchedTasks, fetchedStats] = await Promise.all([
        taskApi.getTasks({
          status: statusFilter,
          priority: priorityFilter,
          search: searchQuery,
        }),
        taskApi.getStats(),
      ]);
      setTasks(fetchedTasks);
      setStats(fetchedStats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to the server");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveTask(payload: TaskPayload, id?: number) {
    if (id) {
      await taskApi.updateTask(id, payload);
    } else {
      await taskApi.createTask(payload);
    }
    await loadData();
  }

  async function handleStatusChange(id: number, newStatus: TaskStatus) {
    // 1. Update UI immediately in state (only the changed task updates)
    const previousTasks = tasks;
    setTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, status: newStatus } : task))
    );

    try {
      const updatedTask = await taskApi.updateStatus(id, newStatus);
      // Sync with server response
      setTasks((prev) =>
          prev.map((task) => (task.id === id ? updatedTask : task))
      );
      // Refresh stats silently in the background (no loading spinner)
      const freshStats = await taskApi.getStats();
      setStats(freshStats);
    } catch (err) {
      // Rollback if the server request failed
      setTasks(previousTasks);
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  }

  async function handleDeleteTask(id: number) {
    try {
      await taskApi.deleteTask(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task");
    }
  }

  function openCreateModal() {
    setEditingTask(null);
    setIsModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setIsModalOpen(true);
  }

  return (
      <div className="app-container">
        <header className="top-bar">
          <div>
            <h1 className="brand-title">TaskFlow</h1>
            <p className="brand-subtitle">REST API + SQLite Dashboard (MCP Ready)</p>
          </div>
          <div className="top-bar-actions">
            <button className="btn btn-secondary" onClick={loadData}>
              Refresh
            </button>
            <button className="btn btn-primary" onClick={openCreateModal}>
              + New Task
            </button>
          </div>
        </header>

        {error && (
            <div className="error-banner">
              <span>{error}</span>
              <button className="btn btn-ghost" onClick={loadData}>
                Retry
              </button>
            </div>
        )}

        <StatsCards stats={stats} />

        <section className="toolbar">
          <input
              type="search"
              className="search-input"
              placeholder="Search tasks by title or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />

          <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "")}
          >
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <select
              className="filter-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "")}
          >
            <option value="">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </section>

        {loading ? (
            <div className="empty-state">Loading tasks...</div>
        ) : tasks.length === 0 ? (
            <div className="empty-state">No tasks match your current filters.</div>
        ) : (
            <main className="task-grid">
              {tasks.map((task) => (
                  <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={openEditModal}
                      onDelete={handleDeleteTask}
                      onStatusChange={handleStatusChange}
                  />
              ))}
            </main>
        )}

        <TaskModal
            isOpen={isModalOpen}
            editingTask={editingTask}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveTask}
        />
        <ChatPanel onTasksChanged={loadData} />
      </div>
  );
}

export default App;