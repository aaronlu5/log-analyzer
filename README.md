# Logs MCP Server

A Model Context Protocol (MCP) server for analyzing and filtering log files. This server provides tools and prompts to help AI assistants interact with local log files, making it easy to search, filter, and analyze application logs.

The log data comes from a dummy online teaching setting, so there are terms like teacher, student, lead, etc.

## Overview

The Logs MCP Server enables AI assistants to:
- List log files in a directory
- Filter log entries by date/time range, log level, and keywords
- Analyze logs for specific entities (leads, teachers, students, etc.)
- Parse structured log entries with timestamps and log levels

## Features

### Tools

#### 1. `list-log-files`
Lists all log files in a specified directory.

**Parameters:**
- `directory` (string, required): The local directory path to search for log files
- `fileExtensions` (string[], optional): File extensions to consider as log files (default: `[".log", ".txt"]`)

**Returns:**
- A list of log files with their size and last modified date
- Files are sorted by modification date (newest first)

#### 2. `filter-log-entries`
Filters and returns log entries from a log file based on various criteria.

**Parameters:**
- `logFilePath` (string, required): The path to the log file to analyze
- `startDate` (string, optional): Start date/time in ISO format (e.g., "2026-01-26T00:00:00")
- `endDate` (string, optional): End date/time in ISO format (e.g., "2026-01-26T23:59:59")
- `logLevels` (string[], optional): Log levels to filter by (e.g., `["ERR", "WRN"]`)
- `keywords` (string[], optional): Keywords to search in log details (case-insensitive)
- `maxResults` (number, optional): Maximum number of log entries to return (default: 100)

**Returns:**
- Filtered log entries matching the specified criteria
- Summary of total matches and applied filters

### Prompts

#### `analyze-logs`
A comprehensive prompt for analyzing log files for specific entities within an optional time range.

**Parameters:**
- `logDirectory` (string, required): The directory path containing log files
- `leadId` (string, optional): Lead ID to search for in the logs
- `teacherId` (string, optional): Teacher ID to search for in the logs
- `studentId` (string, optional): Student ID to search for in the logs
- `startDate` (string, optional): Start date/time in ISO format
- `endDate` (string, optional): End date/time in ISO format
- `logLevels` (string[], optional): Specific log levels to focus on

**Usage:**
This prompt guides the AI assistant through a structured log analysis workflow:
1. List all log files in the directory
2. Filter log entries based on specified criteria
3. Provide a concise analysis with summary, critical findings, timeline, patterns, and recommendations

## Log Format

The server expects log files to follow this format:

```
YYYY-MM-DD HH:MM:SS.mmm +00:00 [LEVEL] Log message details...
```

**Example:**
```
2026-01-26 14:30:15.123 +00:00 [ERR] Failed to process lead 705ee05d-2093-4024-8d71-ecdad0cea155
2026-01-26 14:30:16.456 +00:00 [WRN] Connection timeout for teacher d52c2c15-26d3-4a15-86fb-3b4c683ef45d
2026-01-26 14:30:17.789 +00:00 [INF] Successfully processed student request
```

Multi-line log entries are supported - continuation lines without timestamps are appended to the previous entry.

## Installation

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Setup

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Build the TypeScript code:
```bash
npm run build
```

## Running Locally

### Development Mode

For development and testing:

```bash
node build/index.js
```

The server runs using stdio transport, which means it communicates through standard input/output. It's designed to be used with MCP-compatible clients like Claude Desktop.

### Configuration for Claude Desktop

Add the server to your Claude Desktop configuration file:

**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`  
**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "logs-analyzer": {
      "command": "node",
      "args": [
        "<Your full local path>/LogsMcpServer/build/index.js"
      ]
    }
  }
}
```

**Note:** Adjust the path to match your installation directory. Use forward slashes (/) or escaped backslashes (\\\\) in the path.

### Restart Claude Desktop

After updating the configuration, restart Claude Desktop for the changes to take effect.

## Usage Examples

### Example 1: List Log Files

Ask Claude:
```
List all log files in <Your full local path>/logs
```

### Example 2: Filter by Log Level

Ask Claude:
```
Show me all ERROR and WARNING entries from the log file 
<Your full local path>/logs/applog-20251020.txt
```

### Example 3: Search for Specific Entity

Ask Claude:
```
Find all log entries containing lead ID 705ee05d-2093-4024-8d71-ecdad0cea155 
from January 26, 2026
```

### Example 4: Comprehensive Analysis

Use the analyze-logs prompt:
```
Analyze logs in <Your full local path>/logs for 
teacher ID d52c2c15-26d3-4a15-86fb-3b4c683ef45d between 
2026-01-26T00:00:00 and 2026-01-26T23:59:59, focusing on ERR and WRN levels
```

## Project Structure

```
LogsMcpServer/
├── src/
│   ├── index.ts       # Main server entry point
│   ├── tools.ts       # Tool implementations
│   └── prompts.ts     # Prompt implementations
├── build/             # Compiled JavaScript (generated)
├── package.json       # Node.js dependencies and scripts
├── tsconfig.json      # TypeScript configuration
└── README.md          # This file
```

## Development

### Building

```bash
npm run build
```

This compiles the TypeScript source files in `src/` to JavaScript in `build/`.

### Testing

Currently, no automated tests are configured. To test manually:

1. Build the project
2. Configure Claude Desktop to use the server
3. Interact with Claude using the tools and prompts

## Troubleshooting

### Server Not Appearing in Claude Desktop

1. Check that the path in `claude_desktop_config.json` is correct
2. Ensure the build directory exists and contains compiled JavaScript
3. Check Claude Desktop logs for error messages
4. Restart Claude Desktop after configuration changes

### Log Parsing Issues

- Ensure your log files follow the expected format
- Check that timestamps are in ISO 8601 format
- Verify that log levels are enclosed in square brackets

### No Results Returned

- Check that the directory path is correct
- Verify file extensions match (default: .log, .txt)
- Ensure date filters use ISO 8601 format
- Try broadening your search criteria

## Dependencies

- `@modelcontextprotocol/sdk`: ^1.25.2 - MCP SDK for building MCP servers
- `zod`: ^4.3.5 - Schema validation for input parameters

## License

ISC

## Contributing

This is a personal project. Feel free to fork and modify for your own use.

## Version History

- **1.0.0** - Initial release with core log analysis functionality
  - List log files tool
  - Filter log entries tool
  - Analyze logs prompt
