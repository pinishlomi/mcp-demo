import db from "../db/database";
import {
    CreateTaskInput,
    Task,
    TaskFilters,
    TaskStats,
    TaskStatus,
    UpdateTaskInput,
} from "../types/task.types";

export class TaskRepository {
    findAll(filters: TaskFilters = {}): Task[] {
        const conditions: string[] = [];
        const params: Record<string, unknown> = {};

        if (filters.status) {
            conditions.push("status = @status");
            params.status = filters.status;
        }
        if (filters.priority) {
            conditions.push("priority = @priority");
            params.priority = filters.priority;
        }
        if (filters.assignee) {
            conditions.push("LOWER(assignee) = LOWER(@assignee)");
            params.assignee = filters.assignee;
        }
        if (filters.search) {
            conditions.push("(LOWER(title) LIKE LOWER(@search) OR LOWER(description) LIKE LOWER(@search))");
            params.search = `%${filters.search}%`;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        const query = `SELECT * FROM tasks ${whereClause} ORDER BY id DESC`;

        return db.prepare(query).all(params) as Task[];
    }

    findById(id: number): Task | undefined {
        return db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Task | undefined;
    }

    create(input: CreateTaskInput): Task {
        const stmt = db.prepare(`
      INSERT INTO tasks (title, description, status, priority, assignee, due_date)
      VALUES (@title, @description, @status, @priority, @assignee, @due_date)
    `);

        const result = stmt.run({
            title: input.title,
            description: input.description ?? "",
            status: input.status ?? "todo",
            priority: input.priority ?? "medium",
            assignee: input.assignee,
            due_date: input.due_date ?? null,
        });

        return this.findById(Number(result.lastInsertRowid))!;
    }

    update(id: number, input: UpdateTaskInput): Task | undefined {
        const existing = this.findById(id);
        if (!existing) {
            return undefined;
        }

        const stmt = db.prepare(`
      UPDATE tasks
      SET
        title = @title,
        description = @description,
        status = @status,
        priority = @priority,
        assignee = @assignee,
        due_date = @due_date,
        updated_at = datetime('now')
      WHERE id = @id
    `);

        stmt.run({
            id,
            title: input.title ?? existing.title,
            description: input.description ?? existing.description,
            status: input.status ?? existing.status,
            priority: input.priority ?? existing.priority,
            assignee: input.assignee ?? existing.assignee,
            due_date: input.due_date !== undefined ? input.due_date : existing.due_date,
        });

        return this.findById(id);
    }

    updateStatus(id: number, status: TaskStatus): Task | undefined {
        const stmt = db.prepare(`
      UPDATE tasks
      SET status = @status, updated_at = datetime('now')
      WHERE id = @id
    `);

        const result = stmt.run({ id, status });
        if (result.changes === 0) {
            return undefined;
        }

        return this.findById(id);
    }

    delete(id: number): boolean {
        const result = db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
        return result.changes > 0;
    }

    getStats(): TaskStats {
        const row = db
            .prepare(
                `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'todo' THEN 1 ELSE 0 END) AS todo,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
        SUM(CASE WHEN priority = 'high' AND status != 'done' THEN 1 ELSE 0 END) AS high_priority_open
      FROM tasks
    `
            )
            .get() as Record<string, number | null>;

        return {
            total: row.total ?? 0,
            todo: row.todo ?? 0,
            in_progress: row.in_progress ?? 0,
            done: row.done ?? 0,
            high_priority_open: row.high_priority_open ?? 0,
        };
    }
}