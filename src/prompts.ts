import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type {
    GetPromptResult
} from '@modelcontextprotocol/sdk/types.js';

import * as z from 'zod/v4';

/**
 * Register prompt handlers for the MCP server
 */
export function registerPrompts(server: McpServer) {
    server.registerPrompt(
        'analyze-logs',
        {
            title: 'Analyze Logs',
            description: 'Analyze log files for specific entities (leads, teachers, students) within an optional time range',
            argsSchema: {
                logDirectory: z.string().describe('The directory path containing log files'),
                leadId: z.string().optional().describe('Lead ID to search for in the logs (e.g., "705ee05d-2093-4024-8d71-ecdad0cea155")'),
                teacherId: z.string().optional().describe('Teacher ID to search for in the logs (e.g., "d52c2c15-26d3-4a15-86fb-3b4c683ef45d")'),
                studentId: z.string().optional().describe('Student ID to search for in the logs'),
                startDate: z.string().optional().describe('Start date/time in ISO format (e.g., "2026-01-26T00:00:00")'),
                endDate: z.string().optional().describe('End date/time in ISO format (e.g., "2026-01-26T23:59:59")'),
                logLevels: z.array(z.string()).optional().describe('Specific log levels to focus on (e.g., ["ERR", "WRN"])')
            }
        },
        async ({ logDirectory, leadId, teacherId, studentId, startDate, endDate, logLevels }): Promise<GetPromptResult> => {
            // Build keywords array from provided IDs
            const keywords: string[] = [];
            if (leadId) keywords.push(leadId);
            if (teacherId) keywords.push(teacherId);
            if (studentId) keywords.push(studentId);
            
            // Build the analysis instructions
            let analysisInstructions = `Please analyze the log files in the directory: ${logDirectory}\n\n`;
            
            analysisInstructions += `IMPORTANT: Use minimal context tokens throughout this analysis. Be efficient and concise.\n\n`;
            
            analysisInstructions += `Follow these steps:\n\n`;
            analysisInstructions += `1. First, use the "list-log-files" tool to discover all log files in the directory:\n`;
            analysisInstructions += `   - directory: "${logDirectory}"\n`;
            analysisInstructions += `   - fileExtensions: [".log", ".txt"]\n\n`;
            
            analysisInstructions += `2. Then, for each log file found, use the "filter-log-entries" tool to retrieve relevant log entries:\n`;
            
            if (startDate || endDate || keywords.length > 0 || logLevels) {
                analysisInstructions += `   Filters to apply:\n`;
                if (startDate) analysisInstructions += `   - startDate: "${startDate}"\n`;
                if (endDate) analysisInstructions += `   - endDate: "${endDate}"\n`;
                if (logLevels && logLevels.length > 0) analysisInstructions += `   - logLevels: ${JSON.stringify(logLevels)}\n`;
                if (keywords.length > 0) {
                    analysisInstructions += `   - keywords: ${JSON.stringify(keywords)}\n`;
                    analysisInstructions += `     (searching for: `;
                    const idTypes = [];
                    if (leadId) idTypes.push(`Lead ID: ${leadId}`);
                    if (teacherId) idTypes.push(`Teacher ID: ${teacherId}`);
                    if (studentId) idTypes.push(`Student ID: ${studentId}`);
                    analysisInstructions += idTypes.join(', ');
                    analysisInstructions += `)\n`;
                }
                analysisInstructions += `   - maxResults: Start with 20-50 entries per file\n`;
            } else {
                analysisInstructions += `   - No specific filters, but prioritize errors and warnings first\n`;
                analysisInstructions += `   - maxResults: Start with 20-30 entries per file\n`;
            }
            
            analysisInstructions += `\n   Token efficiency guidelines:\n`;
            analysisInstructions += `   - Start with a small sample (20-50 entries). Only request more if the sample is insufficient\n`;
            analysisInstructions += `   - If no log levels specified, prioritize ERR and WRN entries first\n`;
            analysisInstructions += `   - For large log files, analyze the most recent entries first\n\n`;
            
            analysisInstructions += `3. Provide a concise analysis with:\n`;
            analysisInstructions += `   - Summary: Total entries found, time range covered, key metrics\n`;
            analysisInstructions += `   - Critical findings: Errors and warnings (with timestamps and brief descriptions)\n`;
            analysisInstructions += `   - Timeline: Only the most significant events\n`;
            analysisInstructions += `   - Patterns: Any recurring issues or notable trends\n`;
            analysisInstructions += `   - Recommendation: Whether more detailed analysis is needed\n\n`;
            analysisInstructions += `Format your response concisely. Do not repeat full log entries unless specifically relevant. Use summaries and bullet points.\n`;

            return {
                messages: [
                    {
                        role: 'user',
                        content: {
                            type: 'text',
                            text: analysisInstructions
                        }
                    }
                ]
            };
        }
    );
}
