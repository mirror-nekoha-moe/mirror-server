import { Request, Response } from 'express';
import { StatsService } from '@Service/StatsService';
import { RequestStatsService } from '@Service/RequestStatsService';

const DEFAULT_DAYS = 30;
const MAX_DAYS = 365;

function parseDays(value: unknown): number {
    let days = parseInt(String(value), 10);
    if (!days) {
        days = DEFAULT_DAYS;
    }
    if (days > MAX_DAYS) {
        days = MAX_DAYS;
    }
    return days;
}

export class StatsController {
    /**
     * @openapi
     * /api/stats:
     *     get:
     *         tags: [Stats]
     *         summary: Get beatmap mirror statistics
     *         description: |
     *             Returns stats table row.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/stats
     *             ```
     *         responses:
     *             200:
     *                 description: Mirror statistics
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 beatmapset_count:
     *                                     type: integer
     *                                     description: Total number of beatmapsets stored
     *                                 beatmap_count:
     *                                     type: integer
     *                                     description: Total number of individual beatmaps
     *                                 total_size:
     *                                     type: integer
     *                                     description: Total storage size in bytes
     *             404:
     *                 description: No stats found
     *             500:
     *                 description: Internal server error
     */
    static async getStats(req: Request, res: Response): Promise<void> {
        const stats = await StatsService.getStats();
        res.json(stats);
    }

    /**
     * @openapi
     * /api/download-stats:
     *     get:
     *         tags: [Stats]
     *         summary: Get daily download statistics
     *         parameters:
     *             -   name: days
     *                 in: query
     *                 required: false
     *                 description: Number of past days to return
     *                 schema:
     *                     type: integer
     *                     default: 30
     *         responses:
     *             200:
     *                 description: Downloads per day
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: array
     *                             items:
     *                                 type: object
     *                                 properties:
     *                                     day:
     *                                         type: string
     *                                         description: ISO date of the day
     *                                     downloads:
     *                                         type: string
     *                                         description: Downloads on that day
     *                                     bytes_sent:
     *                                         type: string
     *                                         description: Bytes sent on that day
     */
    static async getDownloadStats(req: Request, res: Response): Promise<void> {
        const days = parseDays(req.query.days);
        const rows = await StatsService.getDownloadStats(days);
        res.json(rows);
    }

    /**
     * @openapi
     * /api/api-request-stats:
     *     get:
     *         tags: [Stats]
     *         summary: Get daily API request statistics
     *         description: |
     *             Requests served by this API per day, downloads not included (see /api/download-stats).
     *         parameters:
     *             -   name: days
     *                 in: query
     *                 required: false
     *                 description: Number of past days to return
     *                 schema:
     *                     type: integer
     *                     default: 30
     *         responses:
     *             200:
     *                 description: API requests per day
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: array
     *                             items:
     *                                 type: object
     *                                 properties:
     *                                     day:
     *                                         type: string
     *                                         description: Date of the day (YYYY-MM-DD)
     *                                     requests:
     *                                         type: string
     *                                         description: API requests on that day
     */
    static async getApiRequestStats(req: Request, res: Response): Promise<void> {
        const days = parseDays(req.query.days);
        const rows = await StatsService.getApiRequestStats(days);
        res.json(rows);
    }

    /**
     * @openapi
     * /api/api-requests-per-second:
     *     get:
     *         tags: [Stats]
     *         summary: Get live API requests per second
     *         description: |
     *             Average API requests per second over the last 10 minutes, downloads not included.
     *         responses:
     *             200:
     *                 description: API requests per second
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 requests_per_second:
     *                                     type: number
     *                                     description: Average requests per second
     */
    static async getRequestsPerSecond(req: Request, res: Response): Promise<void> {
        const requestsPerSecond = await RequestStatsService.getRequestsPerSecond();
        res.json({ requests_per_second: requestsPerSecond });
    }

    /**
     * @openapi
     * /api/data-served:
     *     get:
     *         tags: [Stats]
     *         summary: Get all time data served
     *         description: |
     *             Total bytes sent to clients since tracking started, downloads and API responses.
     *         responses:
     *             200:
     *                 description: Data served
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 download_bytes:
     *                                     type: integer
     *                                     description: Bytes sent by beatmapset downloads
     *                                 api_bytes:
     *                                     type: integer
     *                                     description: Bytes sent by all other API responses
     *                                 total_bytes:
     *                                     type: integer
     *                                     description: download_bytes + api_bytes
     */
    static async getDataServed(req: Request, res: Response): Promise<void> {
        const payload = await StatsService.getDataServed();
        res.json(payload);
    }

    /**
     * @openapi
     * /api/api-call-stats:
     *     get:
     *         tags: [Stats]
     *         summary: Get osu! API call statistics (last 6 hours, per minute)
     *         responses:
     *             200:
     *                 description: osu! API calls per minute
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 v2:
     *                                     type: array
     *                                     description: Calls per minute for API v2
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             minute:
     *                                                 type: string
     *                                                 description: ISO date of the minute
     *                                             calls:
     *                                                 type: integer
     *                                                 description: osu! API calls in that minute
     */
    static async getApiCallStats(req: Request, res: Response): Promise<void> {
        const payload = await StatsService.getApiCallStats();
        res.json(payload);
    }
}