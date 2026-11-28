import fs from "fs";
import path from "path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
    id: number;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignee: string;
    created_at: string;
    updated_at: string;
}

function initFirebase(): Firestore {
    if (getApps().length === 0) {
        const envJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

        if (envJson) {
            const serviceAccount = JSON.parse(envJson);
            initializeApp({
                credential: cert(serviceAccount),
            });
        } else {
            const keyPath = path.resolve(process.cwd(), "firebase-service-account.json");
            if (!fs.existsSync(keyPath)) {
                throw new Error(
                    "Missing firebase-service-account.json and FIREBASE_SERVICE_ACCOUNT_JSON env var"
                );
            }
            const serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf-8"));
            initializeApp({
                credential: cert(serviceAccount),
            });
        }
    }

    return getFirestore();
}

export const db = initFirebase();
const tasksCollection = db.collection("tasks");
const counterDoc = db.collection("meta").doc("counters");

async function getNextTaskId(): Promise<number> {
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(counterDoc);
        const current = snap.exists ? (snap.data()?.lastTaskId as number) ?? 0 : 0;
        const next = current + 1;
        tx.set(counterDoc, { lastTaskId: next }, { merge: true });
        return next;
    });
}

export async function initializeDatabase(): Promise<void> {
    const existing = await tasksCollection.limit(1).get();
    if (!existing.empty) {
        console.log("[Firestore] Connected to existing tasks collection");
        return;
    }

    console.log("[Firestore] Seeding initial demo tasks...");
    const now = new Date().toISOString();
    const seedTasks: Omit<Task, "id" | "created_at" | "updated_at">[] = [
        {
            title: "Design database schema",
            description: "Define collections and fields for TaskFlow",
            status: "done",
            priority: "high",
            assignee: "Alice",
        },
        {
            title: "Build MCP Server tools",
            description: "Expose task CRUD operations over STDIO",
            status: "in_progress",
            priority: "high",
            assignee: "Bob",
        },
        {
            title: "Deploy app to the cloud",
            description: "Containerize with Docker and deploy to Render",
            status: "todo",
            priority: "medium",
            assignee: "Alice",
        },
    ];

    for (const item of seedTasks) {
        const id = await getNextTaskId();
        const task: Task = {
            id,
            ...item,
            created_at: now,
            updated_at: now,
        };
        await tasksCollection.doc(String(id)).set(task);
    }
    console.log("[Firestore] Seeded demo tasks successfully");
}

export async function getAllTasks(): Promise<Task[]> {
    const snapshot = await tasksCollection.orderBy("id", "desc").get();
    return snapshot.docs.map((doc) => doc.data() as Task);
}

export async function getTaskById(id: number): Promise<Task | null> {
    const doc = await tasksCollection.doc(String(id)).get();
    return doc.exists ? (doc.data() as Task) : null;
}

export async function createTask(input: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignee?: string;
}): Promise<Task> {
    const id = await getNextTaskId();
    const now = new Date().toISOString();
    const task: Task = {
        id,
        title: input.title,
        description: input.description ?? "",
        status: input.status ?? "todo",
        priority: input.priority ?? "medium",
        assignee: input.assignee ?? "Unassigned",
        created_at: now,
        updated_at: now,
    };
    await tasksCollection.doc(String(id)).set(task);
    return task;
}

export async function updateTask(
    id: number,
    updates: Partial<Pick<Task, "title" | "description" | "status" | "priority" | "assignee">>
): Promise<Task | null> {
    const ref = tasksCollection.doc(String(id));
    const doc = await ref.get();
    if (!doc.exists) return null;

    const existing = doc.data() as Task;
    const updated: Task = {
        ...existing,
        ...updates,
        updated_at: new Date().toISOString(),
    };
    await ref.set(updated);
    return updated;
}

export async function deleteTask(id: number): Promise<boolean> {
    const ref = tasksCollection.doc(String(id));
    const doc = await ref.get();
    if (!doc.exists) return false;

    await ref.delete();
    return true;
}