import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:4000/api";

// Helper function to call the existing TaskFlow REST API
async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.error || `API request failed with status ${response.status}`);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}

const server = new McpServer({
    name: "taskflow-mcp-server",
    version: "1.0.0",
});

// Tool 1: List and filter tasks
server.tool(
    "get_tasks",
    "Retrieve tasks from TaskFlow with optional filtering by status, priority, assignee, or search text.",
    {
        status: z.enum(["todo", "in_progress", "done"]).optional().describe("Filter by task status"),
        priority: z.enum(["low", "medium", "high"]).optional().describe("Filter by task priority"),
        assignee: z.string().optional().describe("Filter by assignee name"),
        search: z.string().optional().describe("Search text in title or description"),
    },
    async ({ status, priority, assignee, search }) => {
        const params = new URLSearchParams();
        if (status) params.append("status", status);
        if (priority) params.append("priority", priority);
        if (assignee) params.append("assignee", assignee);
        if (search) params.append("search", search);

        const query = params.toString();
        const result = await apiRequest<{ data: unknown[]; count: number }>(
            `/tasks${query ? `?${query}` : ""}`
        );

        return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
    }
);

// Tool 2: Get dashboard KPI stats
server.tool(
    "get_task_stats",
    "Get summary statistics for all tasks (total, todo, in_progress, done, and high_priority_open).",
    {},
    async () => {
        const result = await apiRequest<{ data: Record<string, number> }>("/tasks/stats");
        return {
            content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
        };
    }
);

// Tool 3: Create a new task
server.tool(
    "create_task",
    "Create a new task in TaskFlow.",
    {
        title: z.string().min(1).describe("Short title of the task"),
        assignee: z.string().min(1).describe("Name of the person assigned to the task"),
        description: z.string().optional().describe("Detailed task description"),
        status: z.enum(["todo", "in_progress", "done"]).optional().describe("Initial status (default: todo)"),
        priority: z.enum(["low", "medium", "high"]).optional().describe("Priority level (default: medium)"),
        due_date: z.string().optional().describe("Due date in YYYY-MM-DD format"),
    },
    async (input) => {
        const result = await apiRequest<{ data: unknown }>("/tasks", {
            method: "POST",
            body: JSON.stringify(input),
        });

        return {
            content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
        };
    }
);

// Tool 4: Update task status
server.tool(
    "update_task_status",
    "Update the status of an existing task by its ID.",
    {
        id: z.number().int().positive().describe("The numeric ID of the task"),
        status: z.enum(["todo", "in_progress", "done"]).describe("The new status for the task"),
    },
    async ({ id, status }) => {
        const result = await apiRequest<{ data: unknown }>(`/tasks/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        });

        return {
            content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
        };
    }
);

// Tool 5: Delete a task
server.tool(
    "delete_task",
    "Delete a task permanently by its ID.",
    {
        id: z.number().int().positive().describe("The numeric ID of the task to delete"),
    },
    async ({ id }) => {
        await apiRequest<void>(`/tasks/${id}`, { method: "DELETE" });
        return {
            content: [{ type: "text", text: `Task #${id} deleted successfully.` }],
        };
    }
);

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    // IMPORTANT: Always log to stderr in STDIO MCP servers, never stdout
    console.error("TaskFlow MCP Server is running on stdio");
}

main().catch((error) => {
    console.error("Fatal error starting MCP server:", error);
    process.exit(1);
});