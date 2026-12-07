import fs from 'fs';
import path from 'path';
import { Environment } from '@Bootstrap/Environment';

export interface RequestLogEntry {
    ip: string;
    method: string;
    url: string;
    status: number;
    latencyMs: number;
    durationMs: number;
    userAgent: string;
}

export class LogWriter {
    private static stream: fs.WriteStream | null = null;

    static write(entry: RequestLogEntry): void {
        const time = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const parts = [
            `${time} ${entry.ip}`,
            `${entry.method} ${entry.url}`,
            String(entry.status),
            `latency ${entry.latencyMs}ms`,
            `duration ${entry.durationMs}ms`,
            entry.userAgent,
        ];

        LogWriter.getStream().write(parts.join(' | ') + '\n');
    }

    // needs append mode for logrotate copytruncate
    private static getStream(): fs.WriteStream {
        if (LogWriter.stream) {
            return LogWriter.stream;
        }

        const filePath = path.join(Environment.env.LOG_DIR, 'requests.log');
        const stream = fs.createWriteStream(filePath, { flags: 'a' });
        stream.on('error', (err) => console.error('Failed to write request log:', err));

        LogWriter.stream = stream;
        return stream;
    }
}