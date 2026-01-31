#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerPrompts } from "./prompts.js";
import { registerTools } from "./tools.js";

async function main() {
  try {
    // Initialize server with all capabilities
    const server = new McpServer(
      {
        name: "logs-mcp-server",
        version: "1.0.0",
      },
      {
        capabilities: {
          prompts: {},
          tools: {},
        },
      }
    );

    // Register handlers
    registerPrompts(server);
    registerTools(server);

    // Start server using stdio transport
    const transport = new StdioServerTransport();
    await server.connect(transport);
    
    // Log to stderr so it doesn't interfere with JSON-RPC on stdout
    console.error('Logs MCP Server running on stdio');
  } catch (error) {
    console.error('Failed to start Logs MCP Server:', error);
    process.exit(1);
  }
}

main();