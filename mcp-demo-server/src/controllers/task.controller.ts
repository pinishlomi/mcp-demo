import { Request, Response } from "express";
import { TaskRepository } from "../repositories/task.repository";
import { TaskPriority, TaskStatus } from "../types/task.types";

const repository = new TaskRepository();

const VALID_STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const VALID_PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

function parseId(rawId: unknown): number | null {
    const id = Number(Array.isArray(rawId) ? rawId[0] : rawId);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export class TaskController {
    getAll(req: Request, res: Response): void {
        const status =
            typeof req.query.status === "string" &&
            VALID_STATUSES.includes(req.query.status as TaskStatus)
                ? (req.query.status as TaskStatus)
                : undefined;

        const priority =
            typeof req.query.priority === "string" &&
            VALID_PRIORITIES.includes(req.query.priority as TaskPriority)
                ? (req.query.priority as TaskPriority)
                : undefined;

        const assignee =
            typeof req.query.assignee === "string" && req.query.assignee.trim()
                ? req.query.assignee.trim()
                : undefined;

        const search =
            typeof req.query.search === "string" && req.query.search.trim()
                ? req.query.search.trim()
                : undefined;

        const tasks = repository.findAll({ status, priority, assignee, search });
        res.json({ data: tasks, count: tasks.length });
    }

    getStats(_req: Request, res: Response): void {
        const stats = repository.getStats();
        res.json({ data: stats });
    }

    getById(req: Request, res: Response): void {
        const id = parseId(req.params.id);
        if (!id) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const task = repository.findById(id);
        if (!task) {
            res.status(404).json({ error: `Task with ID ${id} not found` });
            return;
        }

        res.json({ data: task });
    }

    create(req: Request, res: Response): void {
        const { title, description, status, priority, assignee, due_date } = req.body;

        if (!title || typeof title !== "string" || !title.trim()) {
            res.status(400).json({ error: "Field 'title' is required" });
            return;
        }
        if (!assignee || typeof assignee !== "string" || !assignee.trim()) {
            res.status(400).json({ error: "Field 'assignee' is required" });
            return;
        }
        if (status && !VALID_STATUSES.includes(status)) {
            res.status(400).json({ error: `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}` });
            return;
        }
        if (priority && !VALID_PRIORITIES.includes(priority)) {
            res.status(400).json({ error: `Invalid priority. Allowed: ${VALID_PRIORITIES.join(", ")}` });
            return;
        }

        const created = repository.create({
            title: title.trim(),
            description: typeof description === "string" ? description.trim() : "",
            status,
            priority,
            assignee: assignee.trim(),
            due_date: due_date || null,
        });

        res.status(201).json({ data: created });
    }

    update(req: Request, res: Response): void {
        const id = parseId(req.params.id);
        if (!id) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { title, description, status, priority, assignee, due_date } = req.body;

        if (status && !VALID_STATUSES.includes(status)) {
            res.status(400).json({ error: `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}` });
            return;
        }
        if (priority && !VALID_PRIORITIES.includes(priority)) {
            res.status(400).json({ error: `Invalid priority. Allowed: ${VALID_PRIORITIES.join(", ")}` });
            return;
        }

        const updated = repository.update(id, {
            title: typeof title === "string" ? title.trim() : undefined,
            description: typeof description === "string" ? description.trim() : undefined,
            status,
            priority,
            assignee: typeof assignee === "string" ? assignee.trim() : undefined,
            due_date,
        });

        if (!updated) {
            res.status(404).json({ error: `Task with ID ${id} not found` });
            return;
        }

        res.json({ data: updated });
    }

    updateStatus(req: Request, res: Response): void {
        const id = parseId(req.params.id);
        if (!id) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const { status } = req.body;
        if (!status || !VALID_STATUSES.includes(status)) {
            res.status(400).json({ error: `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}` });
            return;
        }

        const updated = repository.updateStatus(id, status);
        if (!updated) {
            res.status(404).json({ error: `Task with ID ${id} not found` });
            return;
        }

        res.json({ data: updated });
    }

    delete(req: Request, res: Response): void {
        const id = parseId(req.params.id);
        if (!id) {
            res.status(400).json({ error: "Invalid task ID" });
            return;
        }

        const deleted = repository.delete(id);
        if (!deleted) {
            res.status(404).json({ error: `Task with ID ${id} not found` });
            return;
        }

        res.status(204).send();
    }
}