import { Router } from "express";
import { processChatMessage } from "../services/mcp-chat.service";

const router = Router();

router.post("/", async (req, res) => {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Field 'message' is required" });
        return;
    }

    try {
        const result = await processChatMessage(message.trim());
        res.json({ data: result });
    } catch (error) {
        console.error("Chat error:", error);
        res.status(500).json({
            error: error instanceof Error ? error.message : "Failed to process chat message",
        });
    }
});

export default router;