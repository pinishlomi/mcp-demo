import { Router } from "express";
import { processChatMessage } from "../services/mcp-chat.service";

const router = Router();

const DEMO_LIMIT = Number(process.env.DEMO_CHAT_LIMIT) || 5;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

interface RateRecord {
    count: number;
    resetAt: number;
}

const ipUsage = new Map<string, RateRecord>();

function checkDemoRateLimit(ip: string): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const record = ipUsage.get(ip);

    if (!record || now > record.resetAt) {
        ipUsage.set(ip, { count: 1, resetAt: now + WINDOW_MS });
        return { allowed: true, remaining: DEMO_LIMIT - 1 };
    }

    if (record.count >= DEMO_LIMIT) {
        return { allowed: false, remaining: 0 };
    }

    record.count += 1;
    return { allowed: true, remaining: DEMO_LIMIT - record.count };
}

router.post("/", async (req, res) => {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Field 'message' is required" });
        return;
    }

    const customApiKey = req.header("x-gemini-api-key")?.trim() || undefined;
    let remaining: number | null = null;

    if (!customApiKey) {
        const forwarded = req.headers["x-forwarded-for"];
        const clientIp =
            (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : undefined) ||
            req.ip ||
            "unknown";

        const limitCheck = checkDemoRateLimit(clientIp);
        if (!limitCheck.allowed) {
            res.status(429).json({
                error: `Demo limit reached (${DEMO_LIMIT} messages/hour). Add your own free Gemini API key in the chat header for unlimited access.`,
            });
            return;
        }
        remaining = limitCheck.remaining;
    }

    try {
        const result = await processChatMessage(message.trim(), customApiKey);
        res.json({
            data: {
                ...result,
                remaining,
            },
        });
    } catch (error) {
        console.error("Chat error:", error);
        res.status(500).json({
            error: error instanceof Error ? error.message : "Failed to process chat message",
        });
    }
});

export default router;