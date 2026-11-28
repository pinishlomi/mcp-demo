export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
    id: number;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignee: string;
    due_date: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateTaskInput {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee: string;
    due_date?: string | null;
}

export interface UpdateTaskInput {
    title?: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee?: string;
    due_date?: string | null;
}

export interface TaskFilters {
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee?: string;
    search?: string;
}

export interface TaskStats {
    total: number;
    todo: number;
    in_progress: number;
    done: number;
    high_priority_open: number;
}