import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { Environment } from '@Bootstrap/Environment';
import { registerRoutes } from '@Route/Routes';
import { RequestStatsService } from '@Service/RequestStatsService';
import { LogWriter } from '@Core/Logging/LogWriter';
import { EventSocket } from '@Core/Http/EventSocket';

// would be annoying
const UNLOGGED_PATHS = new Set([
    '/api/stats',
    '/api/download-stats',
    '/api/api-request-stats',
    '/api/api-requests-per-second',
    '/api/data-served',
    '/api/api-call-stats',
]);

function responseSize(res: Response): number {
    const size = Number(res.getHeader('content-length'));
    if (isNaN(size)) {
        return 0;
    }
    return size;
}

// downloads are already counted in download_stats
function countApiRequest(req: Request, res: Response, next: NextFunction): void {
    const isApi = req.path.startsWith('/api/');
    const isDownload = req.path.startsWith('/api/download/') || req.path.endsWith('/download');
    const isArchiveDownload = req.path.startsWith('/api/archive/');
    if (isApi && !isDownload && !isArchiveDownload) {
        res.on('close', () => RequestStatsService.count(responseSize(res)));
    }
    next();
}

// last one is from apache
function clientIp(req: Request): string {
    const forwarded = req.header('x-forwarded-for');
    if (!forwarded) {
        return req.socket.remoteAddress ?? '-';
    }
    const ips = forwarded.split(',');
    return ips[ips.length - 1].trim();
}

function logRequest(req: Request, res: Response, next: NextFunction): void {
    const isApi = req.path.startsWith('/api/');
    if (!isApi || UNLOGGED_PATHS.has(req.path)) {
        next();
        return;
    }

    const start = Date.now();
    let latencyMs = 0;

    // node has no headers sent event
    const writeHead = res.writeHead;
    res.writeHead = function (this: Response, ...args: any[]) {
        latencyMs = Date.now() - start;
        return writeHead.apply(this, args as any);
    } as typeof res.writeHead;

    res.on('close', () => {
        LogWriter.write({
            ip: clientIp(req),
            method: req.method,
            url: req.originalUrl,
            status: res.statusCode,
            latencyMs: latencyMs,
            durationMs: Date.now() - start,
            userAgent: req.header('user-agent') ?? '-',
        });
    });
    next();
}

export class HttpServer {
    static start(): void {
        const app = express();

        app.use(cors());
        app.use(express.json());
        app.use(countApiRequest);
        app.use(logRequest);

        registerRoutes(app);
        RequestStatsService.start();

        const server = app.listen(Environment.env.PORT, () => {
            console.log(`Mirror API server listening on port ${Environment.env.PORT} with PID=${process.pid}`);
        });

        EventSocket.start(server);
    }
}