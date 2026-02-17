import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

async function main() {
  const server = new Server(
    {
      name: "schemacore",
      version: "0.1.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // single shared service

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error("SchemaCore MCP server started");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
