import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type {
    CallToolResult
} from '@modelcontextprotocol/sdk/types.js';

import * as z from 'zod/v4';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * Register tool handlers for the MCP server
 */
export function registerTools(server: McpServer) {
    server.registerTool(
        'list-log-files',
        {
            title: 'List Log Files',
            description: 'Lists all log files at a specified local path',
            inputSchema: {
                directory: z.string().describe('The local directory path to search for log files'),
                fileExtensions: z.array(z.string()).optional().default(['.log', '.txt']).describe('File extensions to consider as log files (e.g., [".log", ".txt"])')
            }
        },
        async ({ directory, fileExtensions = ['.log', '.txt'] }): Promise<CallToolResult> => {
            try {
                // Check if directory exists
                const stats = await fs.stat(directory);
                if (!stats.isDirectory()) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Error: ${directory} is not a directory`
                            }
                        ],
                        isError: true
                    };
                }

                // Read directory contents
                const files = await fs.readdir(directory);
                
                // Filter for log files based on extensions
                const logFiles = files.filter(file => {
                    const ext = path.extname(file).toLowerCase();
                    return fileExtensions.some(allowedExt => ext === allowedExt.toLowerCase());
                });

                if (logFiles.length === 0) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `No log files found in ${directory} with extensions: ${fileExtensions.join(', ')}`
                            }
                        ]
                    };
                }

                // Get file stats for additional information
                const fileDetails = await Promise.all(
                    logFiles.map(async (file) => {
                        const filePath = path.join(directory, file);
                        const stat = await fs.stat(filePath);
                        return {
                            name: file,
                            path: filePath,
                            size: stat.size,
                            modified: stat.mtime.toISOString()
                        };
                    })
                );

                // Sort by modification date (newest first)
                fileDetails.sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime());

                // Format the response
                const fileList = fileDetails.map(file => 
                    `- ${file.name} (${(file.size / 1024).toFixed(2)} KB, modified: ${file.modified})`
                ).join('\n');

                return {
                    content: [
                        {
                            type: 'text',
                            text: `Found ${logFiles.length} log file(s) in ${directory}:\n\n${fileList}`
                        }
                    ]
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error listing log files: ${error instanceof Error ? error.message : String(error)}`
                        }
                    ],
                    isError: true
                };
            }
        }
    );

    server.registerTool(
        'filter-log-entries',
        {
            title: 'Filter Log Entries',
            description: 'Returns log entries from a log file filtered by date/time range, log level, and keywords',
            inputSchema: {
                logFilePath: z.string().describe('The path to the log file to analyze'),
                startDate: z.string().optional().describe('Start date/time in ISO format (e.g., "2026-01-26T00:00:00") - if not specified, includes all entries from the beginning'),
                endDate: z.string().optional().describe('End date/time in ISO format (e.g., "2026-01-26T23:59:59") - if not specified, includes all entries until the end'),
                logLevels: z.array(z.string()).optional().describe('Log levels to filter by (e.g., ["ERR", "WRN"]) - if not specified, includes all levels'),
                keywords: z.array(z.string()).optional().describe('Keywords to search in log details (case-insensitive) - if not specified, includes all entries'),
                maxResults: z.number().optional().default(100).describe('Maximum number of log entries to return (default: 100)')
            }
        },
        async ({ logFilePath, startDate, endDate, logLevels, keywords, maxResults = 100 }): Promise<CallToolResult> => {
            try {
                // Check if file exists
                const stats = await fs.stat(logFilePath);
                if (!stats.isFile()) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `Error: ${logFilePath} is not a file`
                            }
                        ],
                        isError: true
                    };
                }

                // Read the log file
                const fileContent = await fs.readFile(logFilePath, 'utf-8');
                
                // Parse log entries
                // Log entry pattern: YYYY-MM-DD HH:MM:SS.mmm +00:00 [LEVEL] details...
                const logEntryPattern = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3} [+-]\d{2}:\d{2}) \[(\w+)\] (.*)$/gm;
                
                interface LogEntry {
                    datetime: string;
                    timestamp: Date;
                    level: string;
                    details: string;
                    fullText: string;
                }
                
                const entries: LogEntry[] = [];
                const lines = fileContent.split('\n');
                let currentEntry: LogEntry | null = null;
                
                for (const line of lines) {
                    const match = line.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3} [+-]\d{2}:\d{2}) \[(\w+)\] (.*)$/);
                    
                    if (match) {
                        // Save previous entry if exists
                        if (currentEntry) {
                            entries.push(currentEntry);
                        }
                        
                        // Start new entry
                        const [, datetime, level, details] = match;
                        currentEntry = {
                            datetime,
                            timestamp: new Date(datetime),
                            level,
                            details,
                            fullText: line
                        };
                    } else if (currentEntry && line.trim()) {
                        // Continuation of previous entry
                        currentEntry.details += '\n' + line;
                        currentEntry.fullText += '\n' + line;
                    }
                }
                
                // Don't forget the last entry
                if (currentEntry) {
                    entries.push(currentEntry);
                }

                // Apply filters
                let filteredEntries = entries;

                // Filter by date range
                if (startDate) {
                    const startTimestamp = new Date(startDate);
                    filteredEntries = filteredEntries.filter(entry => entry.timestamp >= startTimestamp);
                }
                
                if (endDate) {
                    const endTimestamp = new Date(endDate);
                    filteredEntries = filteredEntries.filter(entry => entry.timestamp <= endTimestamp);
                }

                // Filter by log levels
                if (logLevels && logLevels.length > 0) {
                    const upperLevels = logLevels.map(l => l.toUpperCase());
                    filteredEntries = filteredEntries.filter(entry => upperLevels.includes(entry.level.toUpperCase()));
                }

                // Filter by keywords
                if (keywords && keywords.length > 0) {
                    filteredEntries = filteredEntries.filter(entry => {
                        const detailsLower = entry.details.toLowerCase();
                        return keywords.some(keyword => detailsLower.includes(keyword.toLowerCase()));
                    });
                }

                // Limit results
                const limitedEntries = filteredEntries.slice(0, maxResults);
                
                if (limitedEntries.length === 0) {
                    return {
                        content: [
                            {
                                type: 'text',
                                text: `No log entries found matching the specified criteria in ${logFilePath}`
                            }
                        ]
                    };
                }

                // Format results
                const resultText = limitedEntries.map((entry, index) => 
                    `--- Entry ${index + 1} ---\n${entry.fullText}`
                ).join('\n\n');

                const summary = `Found ${filteredEntries.length} matching log entries in ${logFilePath}${filteredEntries.length > maxResults ? ` (showing first ${maxResults})` : ''}`;
                const filterInfo = [];
                if (startDate) filterInfo.push(`Start: ${startDate}`);
                if (endDate) filterInfo.push(`End: ${endDate}`);
                if (logLevels && logLevels.length > 0) filterInfo.push(`Levels: ${logLevels.join(', ')}`);
                if (keywords && keywords.length > 0) filterInfo.push(`Keywords: ${keywords.join(', ')}`);
                
                const filterSummary = filterInfo.length > 0 ? `\nFilters applied: ${filterInfo.join(' | ')}` : '';

                return {
                    content: [
                        {
                            type: 'text',
                            text: `${summary}${filterSummary}\n\n${resultText}`
                        }
                    ]
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error filtering log entries: ${error instanceof Error ? error.message : String(error)}`
                        }
                    ],
                    isError: true
                };
            }
        }
    );
}
