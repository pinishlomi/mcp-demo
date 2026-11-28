import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { taskApi } from "../services/api";

interface ChatMessage {
    role: "user" | "assistant";
    text: string;
    toolsUsed?: string[];
}

interface ChatPanelProps {
    onTasksChanged: () => void;
}

export function ChatPanel({ onTasksChanged }: ChatPanelProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            role: "assistant",
            text: "Hi! Ask me to list tasks, check stats, create a task, or update a status.",
        },
    ]);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, sending, isOpen]);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || sending) return;

        setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
        setInput("");
        setSending(true);

        try {
            const result = await taskApi.sendChatMessage(trimmed);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: result.reply,
                    toolsUsed: result.toolsUsed,
                },
            ]);

            if (result.toolsUsed.length > 0) {
                onTasksChanged();
            }
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: err instanceof Error ? `Error: ${err.message}` : "Failed to reach AI assistant.",
                },
            ]);
        } finally {
            setSending(false);
        }
    }

    if (!isOpen) {
        return (
            <button className="chat-fab" onClick={() => setIsOpen(true)}>
                AI Assistant
            </button>
        );
    }

    return (
        <aside className="chat-panel">
            <div className="chat-header">
                <div>
                    <strong>TaskFlow AI</strong>
                    <span className="chat-subtitle">Powered by Gemini + MCP</span>
                </div>
                <button className="btn-close" onClick={() => setIsOpen(false)} aria-label="Close chat">
                    &times;
                </button>
            </div>

            <div className="chat-messages">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`chat-bubble chat-${msg.role}`} dir="auto">
                        <p>{msg.text}</p>
                        {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                            <div className="chat-tools">
                                {msg.toolsUsed.map((tool, i) => (
                                    <span key={i} className="chat-tool-badge">
                    MCP: {tool}
                  </span>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
                {sending && <div className="chat-bubble chat-assistant">Thinking...</div>}
                <div ref={messagesEndRef} />
            </div>

            <form className="chat-form" onSubmit={handleSubmit}>
                <input
                    type="text"
                    dir="auto"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask anything about your tasks..."
                    disabled={sending}
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
                    Send
                </button>
            </form>
        </aside>
    );
}