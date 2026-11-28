import { Router } from "express";
import {
    createTask,
    deleteTask,
    getAllTasks,
    getTaskById,
    updateTask,
    type TaskPriority,
    type TaskStatus,
} from "../db/database";

const router = Router();

router.get("/stats", async (_req, res) => {
    try {
        const tasks = await getAllTasks();
        const stats = {
            total: tasks.length,
            todo: tasks.filter((t) => t.status === "todo").length,
            in_progress: tasks.filter((t) => t.status === "in_progress").length,
            done: tasks.filter((t) => t.status === "done").length,
            high_priority_open: tasks.filter((t) => t.priority === "high" && t.status !== "done").length,
        };
        res.json({ data: stats });
    } catch (error) {
        console.error("Failed to fetch stats:", error);
        res.status(500).json({ error: "Failed to fetch task statistics" });
    }
});

router.get("/", async (req, res) => {
    try {
        const { status, priority, assignee, search } = req.query;
        let tasks = await getAllTasks();

        if (status && typeof status === "string") {
            tasks = tasks.filter((t) => t.status === status);
        }
        if (priority && typeof priority === "string") {
            tasks = tasks.filter((t) => t.priority === priority);
        }
        if (assignee && typeof assignee === "string") {
            tasks = tasks.filter((t) => t.assignee.toLowerCase() === assignee.toLowerCase());
        }
        if (search && typeof search === "string") {
            const q = search.toLowerCase();
            tasks = tasks.filter(
                (t) =>
                    t.title.toLowerCase().includes(q) ||
                    t.description.toLowerCase().includes(q) ||
                    t.assignee.toLowerCase().includes(q)
            );
        }

        res.json({ data: tasks });
    } catch (error) {
        console.error("Failed to fetch tasks:", error);
        res.status(500).json({ error: "Failed to fetch tasks" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const task = await getTaskById(id);
        if (!task) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({ data: task });
    } catch (error) {
        console.error("Failed to fetch task:", error);
        res.status(500).json({ error: "Failed to fetch task" });
    }
});

router.post("/", async (req, res) => {
    try {
        const { title, description, status, priority, assignee } = req.body;
        if (!title || typeof title !== "string" || !title.trim()) {
            res.status(400).json({ error: "Field 'title' is required" });
            return;
        }

        const task = await createTask({
            title: title.trim(),
            description: typeof description === "string" ? description.trim() : "",
            status: status as TaskStatus | undefined,
            priority: priority as TaskPriority | undefined,
            assignee: typeof assignee === "string" && assignee.trim() ? assignee.trim() : "Unassigned",
        });

        res.status(201).json({ data: task });
    } catch (error) {
        console.error("Failed to create task:", error);
        res.status(500).json({ error: "Failed to create task" });
    }
});

router.patch("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { title, description, status, priority, assignee } = req.body;
        const updates: Record<string, string> = {};
        if (title !== undefined) updates.title = String(title).trim();
        if (description !== undefined) updates.description = String(description).trim();
        if (status !== undefined) updates.status = String(status);
        if (priority !== undefined) updates.priority = String(priority);
        if (assignee !== undefined) updates.assignee = String(assignee).trim();

        const updated = await updateTask(id, updates);
        if (!updated) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({ data: updated });
    } catch (error) {
        console.error("Failed to update task:", error);
        res.status(500).json({ error: "Failed to update task" });
    }
});

router.patch("/:id/status", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { status } = req.body;
        const validStatuses: TaskStatus[] = ["todo", "in_progress", "done"];
        if (!status || !validStatuses.includes(status)) {
            res.status(400).json({ error: `Invalid status. Allowed: ${validStatuses.join(", ")}` });
            return;
        }

        const updated = await updateTask(id, { status });
        if (!updated) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({ data: updated });
    } catch (error) {
        console.error("Failed to update task status:", error);
        res.status(500).json({ error: "Failed to update task status" });
    }
});

router.put("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { title, description, status, priority, assignee } = req.body;
        const updated = await updateTask(id, {
            ...(title !== undefined && { title: String(title).trim() }),
            ...(description !== undefined && { description: String(description).trim() }),
            ...(status !== undefined && { status: status as TaskStatus }),
            ...(priority !== undefined && { priority: priority as TaskPriority }),
            ...(assignee !== undefined && { assignee: String(assignee).trim() }),
        });

        if (!updated) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({ data: updated });
    } catch (error) {
        console.error("Failed to update task:", error);
        res.status(500).json({ error: "Failed to update task" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const deleted = await deleteTask(id);
        if (!deleted) {
            res.status(404).json({ error: "Task not found" });
            return;
        }

        res.json({ message: "Task deleted successfully" });
    } catch (error) {
        console.error("Failed to delete task:", error);
        res.status(500).json({ error: "Failed to delete task" });
    }
});

export default router;