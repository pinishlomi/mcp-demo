import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Task, TaskPayload, TaskPriority, TaskStatus } from "../types/task";

interface TaskModalProps {
    isOpen: boolean;
    editingTask: Task | null;
    onClose: () => void;
    onSave: (payload: TaskPayload, id?: number) => Promise<void>;
}

const EMPTY_FORM: TaskPayload = {
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    assignee: "",
    due_date: "",
};

export function TaskModal({ isOpen, editingTask, onClose, onSave }: TaskModalProps) {
    const [form, setForm] = useState<TaskPayload>(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (editingTask) {
            setForm({
                title: editingTask.title,
                description: editingTask.description,
                status: editingTask.status,
                priority: editingTask.priority,
                assignee: editingTask.assignee,
                due_date: editingTask.due_date ?? "",
            });
        } else {
            setForm(EMPTY_FORM);
        }
    }, [editingTask, isOpen]);

    if (!isOpen) return null;

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        try {
            await onSave(
                {
                    ...form,
                    due_date: form.due_date ? form.due_date : null,
                },
                editingTask?.id
            );
            onClose();
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{editingTask ? `Edit Task #${editingTask.id}` : "Create New Task"}</h2>
                    <button className="btn-close" onClick={onClose} aria-label="Close modal">
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="modal-form">
                    <label>
                        Title *
                        <input
                            type="text"
                            required
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            placeholder="e.g., Add OAuth authentication"
                        />
                    </label>

                    <label>
                        Description
                        <textarea
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Task details..."
                        />
                    </label>

                    <div className="form-row">
                        <label>
                            Assignee *
                            <input
                                type="text"
                                required
                                value={form.assignee}
                                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                                placeholder="e.g., Alice"
                            />
                        </label>

                        <label>
                            Due Date
                            <input
                                type="date"
                                value={form.due_date ?? ""}
                                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                            />
                        </label>
                    </div>

                    <div className="form-row">
                        <label>
                            Status
                            <select
                                value={form.status}
                                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                            >
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Progress</option>
                                <option value="done">Done</option>
                            </select>
                        </label>

                        <label>
                            Priority
                            <select
                                value={form.priority}
                                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </label>
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? "Saving..." : editingTask ? "Save Changes" : "Create Task"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}