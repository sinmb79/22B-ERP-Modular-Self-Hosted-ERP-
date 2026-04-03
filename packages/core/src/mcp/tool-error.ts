export class McpToolError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
    readonly code = "MCP_TOOL_ERROR"
  ) {
    super(message);
    this.name = "McpToolError";
  }
}
