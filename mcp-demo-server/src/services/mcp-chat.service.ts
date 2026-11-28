import path from "path";
import { GoogleGenAI, type Content, type FunctionDeclaration } from "@google/genai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

let mcpClient: Client | null = null;

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 3, delayMs = 2000): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error: unknown) {
            const status = typeof error === "object" && error !== null && "status" in error
                ? (error as { status?: number }).status
                : undefined;

            if (status === 503 && attempt < maxRetries) {
                console.log(`[Chat] Gemini 503 (attempt ${attempt}/${maxRetries}). Retrying in ${delayMs}ms...`);
                await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
                continue;
            }
            throw error;
        }
    }
    throw new Error("Max retries reached");
}

async function getMcpClient(): Promise<Client> {
    if (mcpClient) {
        console.log("[Chat] Reusing existing MCP client connection");
        return mcpClient;
    }

    const isProd = process.env.NODE_ENV === "production";
    const mcpServerScript = path.resolve(
        process.cwd(),
        isProd ? "../mcp-demo-mcp/dist/index.js" : "../mcp-demo-mcp/src/index.ts"
    );
    const port = process.env.PORT || "4000";

    console.log("[Chat] Connecting to MCP server:", mcpServerScript);

    const transport = new StdioClientTransport({
        command: isProd ? "node" : "npx",
        args: isProd ? [mcpServerScript] : ["tsx", mcpServerScript],
        env: {
            ...process.env,
            API_BASE_URL: `http://127.0.0.1:${port}/api`,
        },
    });

    const client = new Client(
        { name: "taskflow-backend-host", version: "1.0.0" },
        { capabilities: {} }
    );

    await client.connect(transport);
    console.log("[Chat] Connected to MCP server successfully");
    mcpClient = client;
    return client;
}


export interface ChatResult {
    reply: string;
    toolsUsed: string[];
}

export async function processChatMessage(
    userMessage: string,
    customApiKey?: string
): Promise<ChatResult> {
    console.log("[Chat] Received message:", userMessage);

    const apiKey = customApiKey?.trim() || process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing in .env file");
    }
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { timeout: 15000 },
    });
    const client = await getMcpClient();

    console.log("[Chat] Listing MCP tools...");
    const { tools: mcpTools } = await client.listTools();
    console.log(`[Chat] Discovered ${mcpTools.length} MCP tools`);

    const functionDeclarations: FunctionDeclaration[] = mcpTools.map((tool) => ({
        name: tool.name,
        description: tool.description ?? "",
        parametersJsonSchema: tool.inputSchema as Record<string, unknown>,
    }));

    const contents: Content[] = [
        {
            role: "user",
            parts: [{ text: userMessage }],
        },
    ];

    const toolsUsed: string[] = [];

    for (let step = 0; step < 5; step++) {
        console.log(`[Chat] Step ${step + 1}: Calling Gemini API...`);
        const response = await callWithRetry(() =>
            ai.models.generateContent({
                model: modelName,
                contents,
                config: {
                    systemInstruction:
                        "You are a helpful TaskFlow assistant. Use the provided MCP tools to read, create, update, or delete tasks. Reply concisely in the same language the user used.",
                    tools: [{ functionDeclarations }],
                },
            })
        );

        const functionCalls = response.functionCalls;
        console.log(
            `[Chat] Step ${step + 1}: Gemini responded. Tool calls requested:`,
            functionCalls?.map((c) => c.name) ?? "none"
        );

        if (!functionCalls || functionCalls.length === 0) {
            console.log("[Chat] Returning final text reply");
            return {
                reply: response.text ?? "Done.",
                toolsUsed,
            };
        }

        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
            contents.push(modelContent);
        }

        const toolResponseParts = [];
        for (const call of functionCalls) {
            const toolName = call.name ?? "";
            toolsUsed.push(toolName);
            console.log(`[Chat] Executing MCP tool: ${toolName}`, call.args);

            const toolResult = await client.callTool({
                name: toolName,
                arguments: (call.args as Record<string, unknown>) ?? {},
            });

            const textOutput = Array.isArray(toolResult.content)
                ? toolResult.content
                    .map((item) => (typeof item === "object" && item && "text" in item ? String(item.text) : ""))
                    .join("\n")
                : JSON.stringify(toolResult.content);

            console.log(`[Chat] MCP tool ${toolName} finished`);
            toolResponseParts.push({
                functionResponse: {
                    name: toolName,
                    response: { result: textOutput },
                },
            });
        }

        contents.push({
            role: "user",
            parts: toolResponseParts,
        });
    }

    return {
        reply: "Reached maximum tool execution steps.",
        toolsUsed,
    };
}