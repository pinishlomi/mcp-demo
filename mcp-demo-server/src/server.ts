import "dotenv/config";
import express from "express";
import cors from "cors";
import { initializeDatabase } from "./db/database";
import taskRoutes from "./routes/task.routes";
import chatRoutes from "./routes/chat.routes";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

// Initialize SQLite schema and seed demo data if empty
initializeDatabase();

// Health check endpoint
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Task API routes
app.use("/api/tasks", taskRoutes);

// AI Chat route (MCP Host)
app.use("/api/chat", chatRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});