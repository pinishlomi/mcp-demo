import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const dataDir = path.resolve(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "tasks.db");
const db = new Database(dbPath);

// Enable WAL mode for better performance and reliability
db.pragma("journal_mode = WAL");

export function initializeDatabase(): void {
    db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('todo', 'in_progress', 'done')) DEFAULT 'todo',
      priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
      assignee TEXT NOT NULL,
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

    const countRow = db.prepare("SELECT COUNT(*) AS count FROM tasks").get() as {
        count: number;
    };

    if (countRow.count === 0) {
        seedInitialData();
    }
}

function seedInitialData(): void {
    const insert = db.prepare(`
    INSERT INTO tasks (title, description, status, priority, assignee, due_date)
    VALUES (@title, @description, @status, @priority, @assignee, @due_date)
  `);

    const seedTasks = [
        {
            title: "Design REST API specification",
            description: "Define all endpoints, request schemas, and error responses for v1.",
            status: "done",
            priority: "high",
            assignee: "Alice",
            due_date: "2026-12-01",
        },
        {
            title: "Implement SQLite repository layer",
            description: "Create parameterized SQL queries for full CRUD operations and stats.",
            status: "in_progress",
            priority: "high",
            assignee: "Bob",
            due_date: "2026-12-04",
        },
        {
            title: "Build React analytics dashboard",
            description: "Display real-time KPI cards, filtering, and task management modal.",
            status: "in_progress",
            priority: "medium",
            assignee: "Charlie",
            due_date: "2026-12-06",
        },
        {
            title: "Prepare MCP server integration",
            description: "Wrap existing REST endpoints as MCP tools for AI agent consumption.",
            status: "todo",
            priority: "high",
            assignee: "Alice",
            due_date: "2026-12-10",
        },
        {
            title: "Write end-to-end API tests",
            description: "Verify status codes, input validation, and database persistence.",
            status: "todo",
            priority: "low",
            assignee: "Dana",
            due_date: "2026-12-15",
        },
    ];

    const insertMany = db.transaction((items: typeof seedTasks) => {
        for (const item of items) {
            insert.run(item);
        }
    });

    insertMany(seedTasks);
    console.log(`Seeded ${seedTasks.length} demo tasks into ${dbPath}`);
}

export default db;