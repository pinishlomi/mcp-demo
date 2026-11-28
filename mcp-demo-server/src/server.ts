import "dotenv/config";
import express from "express";
import cors from "cors";
import { initializeDatabase } from "./db/database";
import taskRoutes from "./routes/task.routes";
import chatRoutes from "./routes/chat.routes";
import fs from "fs";
import path from "path";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

// Initialize SQLite schema and seed demo data if empty
initializeDatabase().catch((err) => {
    console.error("Failed to initialize Firestore:", err);
});

// Health check endpoint
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Task API routes
app.use("/api/tasks", taskRoutes);

// AI Chat route (MCP Host)
app.use("/api/chat", chatRoutes);

// Serve built React frontend in production
const clientDistPath = path.resolve(process.cwd(), "../mcp-demo-client/dist");
if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.use((_req, res) => {
        res.sendFile(path.join(clientDistPath, "index.html"));
    });
}

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});