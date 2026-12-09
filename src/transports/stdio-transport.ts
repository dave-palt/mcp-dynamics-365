import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

export async function startStdioTransport(server: Server): Promise<void> {
    console.error("Starting stdio transport...");
    const stdioTransport = new StdioServerTransport();
    await server.connect(stdioTransport);
    console.error("Stdio transport connected");

    // Exit when the client goes away so the process is never left behind.
    const shutdown = () => process.exit(0);
    process.stdin.on("end", shutdown);
    process.stdin.on("close", shutdown);
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
    process.on("SIGHUP", shutdown);
}
