import type { Task, TaskPayload, TaskPriority, TaskStats, TaskStatus } from "../types/task";

const API_BASE_URL = "/api";

async function handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.error || `Request failed with status ${response.status}`);
    }
    if (response.status === 204) {
        return undefined as T;
    }
    return response.json() as Promise<T>;
}

export const taskApi = {
    async getTasks(filters?: {
        status?: TaskStatus | "";
        priority?: TaskPriority | "";
        search?: string;
    }): Promise<Task[]> {
        const params = new URLSearchParams();
        if (filters?.status) params.append("status", filters.status);
        if (filters?.priority) params.append("priority", filters.priority);
        if (filters?.search) params.append("search", filters.search);

        const queryString = params.toString();
        const url = `${API_BASE_URL}/tasks${queryString ? `?${queryString}` : ""}`;
        const result = await handleResponse<{ data: Task[] }>(await fetch(url));
        return result.data;
    },

    async getStats(): Promise<TaskStats> {
        const result = await handleResponse<{ data: TaskStats }>(
            await fetch(`${API_BASE_URL}/tasks/stats`)
        );
        return result.data;
    },

    async createTask(payload: TaskPayload): Promise<Task> {
        const result = await handleResponse<{ data: Task }>(
            await fetch(`${API_BASE_URL}/tasks`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })
        );
        return result.data;
    },

    async updateTask(id: number, payload: TaskPayload): Promise<Task> {
        const result = await handleResponse<{ data: Task }>(
            await fetch(`${API_BASE_URL}/tasks/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })
        );
        return result.data;
    },

    async updateStatus(id: number, status: TaskStatus): Promise<Task> {
        const result = await handleResponse<{ data: Task }>(
            await fetch(`${API_BASE_URL}/tasks/${id}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }),
            })
        );
        return result.data;
    },

    async deleteTask(id: number): Promise<void> {
        await handleResponse<void>(
            await fetch(`${API_BASE_URL}/tasks/${id}`, {
                method: "DELETE",
            })
        );
    },
    async sendChatMessage(
        message: string,
        customApiKey?: string
    ): Promise<{ reply: string; toolsUsed: string[]; remaining: number | null }> {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (customApiKey?.trim()) {
            headers["X-Gemini-Api-Key"] = customApiKey.trim();
        }

        const result = await handleResponse<{
            data: { reply: string; toolsUsed: string[]; remaining: number | null };
        }>(
            await fetch(`${API_BASE_URL}/chat`, {
                method: "POST",
                headers,
                body: JSON.stringify({ message }),
            })
        );
        return result.data;
    },

};

