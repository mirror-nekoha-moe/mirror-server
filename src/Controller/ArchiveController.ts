import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { Request, Response } from 'express';
import { Environment } from '@Bootstrap/Environment';
import { parseRange, sendError } from '@Core/Http/Http';
import { ArchiveService, ARCHIVE_MODES } from '@Service/ArchiveService';
import { DownloadService } from '@Service/DownloadService';

function isValidYearAndMode(year: string, mode: string): boolean {
    const validYear = /^\d{4}$/.test(year);
    const validMode = ARCHIVE_MODES.includes(mode);
    return validYear && validMode;
}

export class ArchiveController {
    /**
     * @openapi
     * /api/archive:
     *     get:
     *         tags: [Archive]
     *         summary: Get monthly archives
     *         description: |
     *             Returns all monthly archives. One zip per month and mode with every ranked, approved and loved beatmapset ranked in that month (UTC). Cached in Redis.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/archive
     *             ```
     *         responses:
     *             200:
     *                 description: Monthly archives
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 archives:
     *                                     type: array
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             month:
     *                                                 type: string
     *                                                 description: Month (YYYY-MM)
     *                                             mode:
     *                                                 type: string
     *                                                 description: std, taiko, catch or mania
     *                                             file_name:
     *                                                 type: string
     *                                                 description: Zip file name
     *                                             size_gb:
     *                                                 type: number
     *                                                 description: Size in GB
     *                                             beatmapset_count:
     *                                                 type: integer
     *                                                 description: Beatmapsets in the zip
     *                                             created_at:
     *                                                 type: string
     *                                                 description: ISO date when the zip was built
     *                                             url:
     *                                                 type: string
     *                                                 description: Download URL
     *             500:
     *                 description: Internal server error
     */
    static async listArchives(req: Request, res: Response): Promise<void> {
        const archives = await ArchiveService.getArchives();
        res.json(archives);
    }

    /**
     * @openapi
     * /api/archive/{year}/{month}/{mode}:
     *     get:
     *         tags: [Archive]
     *         summary: Download a monthly archive
     *         description: |
     *             Streams the zip. Downloads can be paused and resumed.
     *
     *             ```
     *             curl -OJ https://mirror.nekoha.moe/api/archive/2015/05/std
     *             ```
     *         parameters:
     *             -   name: year
     *                 in: path
     *                 required: true
     *                 description: Year (YYYY)
     *                 schema:
     *                     type: string
     *             -   name: month
     *                 in: path
     *                 required: true
     *                 description: Month (MM)
     *                 schema:
     *                     type: string
     *             -   name: mode
     *                 in: path
     *                 required: true
     *                 description: std, taiko, catch or mania
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: The archive
     *                 content:
     *                     application/zip:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid year, month or mode
     *             404:
     *                 description: Archive not found
     *             500:
     *                 description: Internal server error
     */
    static async downloadArchive(req: Request, res: Response): Promise<void> {
        const year = req.params.year;
        const month = req.params.month;
        const mode = req.params.mode;

        const validMonth = /^(0[1-9]|1[0-2])$/.test(month);
        if (!isValidYearAndMode(year, mode) || !validMonth) {
            sendError(res, 400, 'Invalid archive');
            return;
        }

        const archive = await ArchiveService.getArchive(`${year}-${month}`, mode);
        if (!archive) {
            sendError(res, 404, 'Archive not found');
            return;
        }

        const filePath = path.join(Environment.env.ARCHIVE_DIR, year, month, archive.file_name);
        await ArchiveController.sendZip(req, res, filePath, archive.file_name);
    }

    /**
     * @openapi
     * /api/archive/yearly:
     *     get:
     *         tags: [Archive]
     *         summary: Get yearly archives
     *         description: |
     *             Returns all yearly archives with their torrents. Cached in Redis.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/archive/yearly
     *             ```
     *         responses:
     *             200:
     *                 description: Yearly archives
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 archives:
     *                                     type: array
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             year:
     *                                                 type: string
     *                                                 description: Year (YYYY)
     *                                             mode:
     *                                                 type: string
     *                                                 description: std, taiko, catch or mania
     *                                             file_name:
     *                                                 type: string
     *                                                 description: Zip file name
     *                                             size:
     *                                                 type: integer
     *                                                 description: Size in bytes
     *                                             beatmapset_count:
     *                                                 type: integer
     *                                                 description: Beatmapsets in the zip
     *                                             url:
     *                                                 type: string
     *                                                 description: Download URL
     *                                             torrent_url:
     *                                                 type: string
     *                                                 description: .torrent download URL
     *                                             seeds:
     *                                                 type: integer
     *                                                 description: Seeds, null if unknown
     *                                             peers:
     *                                                 type: integer
     *                                                 description: Seeds and leechers, null if unknown
     *                                             leechers:
     *                                                 type: integer
     *                                                 description: Leechers, null if unknown
     *                                             magnet:
     *                                                 type: string
     *                                                 description: Magnet link, null if unknown
     *             500:
     *                 description: Internal server error
     */
    static async listYearlyArchives(req: Request, res: Response): Promise<void> {
        const archives = await ArchiveService.getYearlyArchives();
        res.json(archives);
    }

    /**
     * @openapi
     * /api/archive/{year}/{mode}:
     *     get:
     *         tags: [Archive]
     *         summary: Download a yearly archive
     *         description: |
     *             Streams the zip. Downloads can be paused and resumed.
     *
     *             ```
     *             curl -OJ https://mirror.nekoha.moe/api/archive/2015/std
     *             ```
     *         parameters:
     *             -   name: year
     *                 in: path
     *                 required: true
     *                 description: Year (YYYY)
     *                 schema:
     *                     type: string
     *             -   name: mode
     *                 in: path
     *                 required: true
     *                 description: std, taiko, catch or mania
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: The archive
     *                 content:
     *                     application/zip:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid year or mode
     *             404:
     *                 description: Archive not found
     *             500:
     *                 description: Internal server error
     */
    static async downloadYearlyArchive(req: Request, res: Response): Promise<void> {
        const year = req.params.year;
        const mode = req.params.mode;
        if (!isValidYearAndMode(year, mode)) {
            sendError(res, 400, 'Invalid archive');
            return;
        }

        const fileName = `${year}-${mode}.zip`;
        const filePath = path.join(Environment.env.ARCHIVE_DIR, year, fileName);
        await ArchiveController.sendZip(req, res, filePath, fileName);
    }

    /**
     * @openapi
     * /api/archive/{year}/{mode}/torrent:
     *     get:
     *         tags: [Archive]
     *         summary: Get a yearly archive torrent file
     *         description: |
     *             Sends the .torrent for the yearly archive.
     *
     *             ```
     *             curl -OJ https://mirror.nekoha.moe/api/archive/2015/std/torrent
     *             ```
     *         parameters:
     *             -   name: year
     *                 in: path
     *                 required: true
     *                 description: Year (YYYY)
     *                 schema:
     *                     type: string
     *             -   name: mode
     *                 in: path
     *                 required: true
     *                 description: std, taiko, catch or mania
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: The torrent file
     *                 content:
     *                     application/x-bittorrent:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid year or mode
     *             404:
     *                 description: Torrent not found
     *             500:
     *                 description: Internal server error
     */
    static async getYearlyTorrent(req: Request, res: Response): Promise<void> {
        const year = req.params.year;
        const mode = req.params.mode;
        if (!isValidYearAndMode(year, mode)) {
            sendError(res, 400, 'Invalid archive');
            return;
        }

        const fileName = `${year}-${mode}.torrent`;
        const filePath = path.join(Environment.env.ARCHIVE_DIR, year, fileName);
        const fileStat = await fsp.stat(filePath).catch(() => null);
        if (!fileStat) {
            sendError(res, 404, 'Torrent not found');
            return;
        }

        res.setHeader('Content-Type', 'application/x-bittorrent');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Length', fileStat.size);
        fs.createReadStream(filePath).pipe(res);
    }

    private static async sendZip(req: Request, res: Response, filePath: string, fileName: string): Promise<void> {
        const fileStat = await fsp.stat(filePath).catch(() => null);
        if (!fileStat) {
            sendError(res, 404, 'Archive file not found in storage');
            return;
        }

        const size = fileStat.size;
        const lastModified = fileStat.mtime.toUTCString();
        const etag = `"${size}-${fileStat.mtime.getTime()}"`;

        let range = parseRange(req.headers.range, size);
        const ifRange = req.headers['if-range'];
        if (ifRange && ifRange !== etag && ifRange !== lastModified) {
            range = null;
        }

        let start = 0;
        let end = size - 1;
        if (range) {
            if (range.start > range.end) {
                res.setHeader('Content-Range', `bytes */${size}`);
                sendError(res, 416, 'Range not satisfiable');
                return;
            }
            start = range.start;
            end = range.end;
            res.status(206);
            res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        }
        const length = end - start + 1;

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Length', length);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Last-Modified', lastModified);
        res.setHeader('ETag', etag);

        const chunkSize = Environment.env.STREAM_CHUNK_SIZE_KB * 1024;
        const fileStream = fs.createReadStream(filePath, { start, end, highWaterMark: chunkSize });
        fileStream.on('open', () => fileStream.pipe(res));
        fileStream.on('error', (err) => {
            console.error('Error streaming archive:', err);
            if (res.headersSent) {
                res.destroy(err);
                return;
            }
            sendError(res, 500, 'Failed to stream archive');
        });
        res.on('close', () => {
            // resumed downloads aren't counted
            if (!range && fileStream.bytesRead >= size) {
                DownloadService.recordDownload(size);
            }
            fileStream.destroy();
        });
    }
}