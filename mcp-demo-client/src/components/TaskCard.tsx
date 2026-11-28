import type { Task, TaskStatus } from "../types/task";

interface TaskCardProps {
    task: Task;
    onEdit: (task: Task) => void;
    onDelete: (id: number) => void;
    onStatusChange: (id: number, status: TaskStatus) => void;
}

export function TaskCard({ task, onEdit, onDelete, onStatusChange }: TaskCardProps) {
    return (
        <article className="task-card">
            <div className="task-card-header">
                <span className="task-id">#{task.id}</span>
                <span className={`badge priority-${task.priority}`}>{task.priority}</span>
            </div>

            <h3 className="task-title">{task.title}</h3>
            <p className="task-description">{task.description || "No description provided."}</p>

            <div className="task-meta">
                <span>Assignee: <strong>{task.assignee}</strong></span>
                {task.due_date && <span>Due: <strong>{task.due_date}</strong></span>}
            </div>

            <div className="task-card-footer">
                <select
                    className={`status-select status-${task.status}`}
                    value={task.status}
                    onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                    aria-label="Change task status"
                >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                </select>

                <div className="task-actions">
                    <button className="btn btn-ghost" onClick={() => onEdit(task)}>
                        Edit
                    </button>
                    <button className="btn btn-danger-ghost" onClick={() => onDelete(task.id)}>
                        Delete
                    </button>
                </div>
            </div>
        </article>
    );
}