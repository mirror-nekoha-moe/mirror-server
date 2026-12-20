import fs from 'fs';
import { Request, Response } from 'express';
import { ZipArchive } from 'archiver';
import { Environment } from '@Bootstrap/Environment';
import { parseId, readQueryString, sendError } from '@Core/Http/Http';
import { BeatmapsetRepository } from '@Repository/BeatmapsetRepository';
import { BeatmapRepository } from '@Repository/BeatmapRepository';
import { StorageService } from '@Service/StorageService';
import { OszService, OsuFile } from '@Service/OszService';
import { DownloadService } from '@Service/DownloadService';

const MAX_ZIP_SETS = 100;

function safeFileName(name: string): string {
    return name.replace(/[<>:"/\\|?*]/g, '');
}

function findBeatmapId(osuFile: OsuFile): number | null {
    const match = osuFile.buffer.toString('utf-8').match(/^BeatmapID:\s*(\d+)/m);
    if (!match) {
        return null;
    }
    return parseInt(match[1], 10);
}

export class FileController {
    /**
     * @openapi
     * /api/beatmapsets/{id}/download:
     *     get:
     *         tags: [File]
     *         summary: Download a beatmapset (.osz file)
     *         description: |
     *             Streams the .osz archive of the beatmapset.
     *
     *             Download with video (default):
     *             ```
     *             curl -OJ https://mirror.nekoha.moe/api/beatmapsets/12345/download
     *             ```
     *
     *             Download without video:
     *             ```
     *             curl -OJ "https://mirror.nekoha.moe/api/beatmapsets/12345/download?noVideo=1"
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmapset ID
     *                 schema:
     *                     type: integer
     *             -   name: noVideo
     *                 in: query
     *                 required: false
     *                 description: Pass noVideo=1 to strip video files from the .osz (only applied when the beatmapset actually has a video)
     *                 schema:
     *                     type: string
     *                     default: '0'
     *         responses:
     *             200:
     *                 description: The beatmapset archive file
     *                 content:
     *                     application/x-osu-beatmap-archive:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             404:
     *                 description: Beatmapset not found (not yet downloaded), or folder/.osz is missing
     *             410:
     *                 description: Beatmapset unavailable (missing audio/DMCA takedown, NOTIFY ME TO FIX THIS SET)
     *             500:
     *                 description: Internal server error, or archive/repack failure
     */
    static async download(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID. Must be a positive number.');
            return;
        }

        await FileController.sendBeatmapset(id, req, res);
    }

    /**
     * @openapi
     * /b/{id}:
     *     get:
     *         tags: [File]
     *         summary: Download a beatmapset by beatmap ID
     *         description: |
     *             Streams the .osz archive of the beatmap.
     *
     *             Download:
     *             ```
     *             curl -OJ https://mirror.nekoha.moe/b/4753900
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmap ID
     *                 schema:
     *                     type: integer
     *             -   name: noVideo
     *                 in: query
     *                 required: false
     *                 description: Pass noVideo=1 to strip video files from the .osz
     *                 schema:
     *                     type: string
     *                     default: '0'
     *         responses:
     *             200:
     *                 description: The beatmapset archive file
     *                 content:
     *                     application/x-osu-beatmap-archive:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid beatmap ID (must be a positive number)
     *             404:
     *                 description: Beatmap not found, or the beatmapset is not downloaded
     *             410:
     *                 description: Beatmapset unavailable (missing audio/DMCA takedown)
     */
    static async downloadByBeatmap(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmap ID. Must be a positive number.');
            return;
        }

        const beatmap = await BeatmapRepository.getById(id);
        if (!beatmap) {
            sendError(res, 404, 'Beatmap not found');
            return;
        }

        await FileController.sendBeatmapset(Number(beatmap.beatmapset_id), req, res);
    }

    /**
     * @openapi
     * /api/zip:
     *     get:
     *         tags: [File]
     *         summary: Download several beatmapsets as one zip
     *         description: |
     *             Streams a zip of up to 100 .osz files.
     *
     *             ```
     *             curl -OJ "https://mirror.nekoha.moe/api/zip?ids=1,3,4"
     *             ```
     *         parameters:
     *             -   name: ids
     *                 in: query
     *                 required: true
     *                 description: Comma separated beatmapset IDs
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: The .osz files, sets that aren't downloaded are left out
     *                 content:
     *                     application/zip:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: No valid beatmapset IDs, or more than 100
     *             404:
     *                 description: None of the beatmapsets are downloaded
     */
    static async downloadZip(req: Request, res: Response): Promise<void> {
        const idsText = readQueryString(req.query.ids) ?? '';
        const ids: number[] = [];
        for (const part of idsText.split(',')) {
            const id = parseId(part);
            if (id !== null && !ids.includes(id)) {
                ids.push(id);
            }
        }
        if (ids.length === 0) {
            sendError(res, 400, 'No valid beatmapset IDs');
            return;
        }
        if (ids.length > MAX_ZIP_SETS) {
            sendError(res, 400, `At most ${MAX_ZIP_SETS} beatmapsets per zip`);
            return;
        }

        const beatmapsets = await BeatmapsetRepository.getByIds(ids);
        const files: { filePath: string; name: string; size: number; modified: Date }[] = [];
        for (const beatmapset of beatmapsets) {
            if (!beatmapset.downloaded || beatmapset.missing_audio || beatmapset.dmca) {
                continue;
            }
            const osz = await StorageService.findOsz(beatmapset.id);
            if (osz.status !== 'found') {
                continue;
            }
            const name = safeFileName(`${beatmapset.id} ${beatmapset.artist} - ${beatmapset.title}.osz`);
            files.push({ filePath: osz.filePath, name, size: osz.size, modified: osz.modified });
        }
        if (files.length === 0) {
            sendError(res, 404, 'None of the beatmapsets are downloaded');
            return;
        }

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', 'attachment; filename="beatmapsets.zip"');

        const archive = new ZipArchive({ store: true });
        archive.on('error', (err) => {
            console.error('Archiver error:', err);
            if (res.headersSent) {
                res.destroy(err);
                return;
            }
            sendError(res, 500, 'Failed to build zip');
        });
        archive.pipe(res);

        res.on('finish', () => {
            for (const file of files) {
                DownloadService.recordDownload(file.size);
            }
        });

        try {
            for (const file of files) {
                await FileController.appendFile(archive, file.filePath, file.name, file.modified);
            }
        } catch (err) {
            archive.destroy(err as Error);
            return;
        }
        archive.finalize().catch(() => {});
    }

    private static appendFile(archive: ZipArchive, filePath: string, name: string, modified: Date): Promise<void> {
        return new Promise((resolve, reject) => {
            const chunkSize = Environment.env.STREAM_CHUNK_SIZE_KB * 1024;
            const fileStream = fs.createReadStream(filePath, { highWaterMark: chunkSize });
            fileStream.on('error', reject);
            fileStream.on('end', () => resolve());
            archive.append(fileStream, { name, date: modified });
        });
    }

    private static async sendBeatmapset(id: number, req: Request, res: Response): Promise<void> {
        const beatmapset = await BeatmapsetRepository.getById(id);
        if (!beatmapset) {
            sendError(res, 404, 'Beatmapset not found');
            return;
        }
        if (!beatmapset.downloaded) {
            sendError(res, 404, 'Beatmapset not downloaded yet');
            return;
        }
        if (beatmapset.missing_audio) {
            sendError(res, 410, 'Beatmapset missing (not available for download)\nContact me to upload this mapset.');
            return;
        }
        if (beatmapset.dmca) {
            sendError(res, 410, 'Beatmapset missing (dmca takedown)\nContact me to upload this mapset.');
            return;
        }

        const osz = await StorageService.findOsz(id);
        if (osz.status === 'missing-folder') {
            sendError(res, 404, 'Beatmapset folder not found in storage');
            return;
        }
        if (osz.status === 'missing-osz') {
            sendError(res, 404, 'Beatmapset .osz file not found in folder');
            return;
        }

        res.setHeader('Content-Type', 'application/x-osu-beatmap-archive');
        res.setHeader('Content-Disposition', `attachment; filename="${id}.osz"`);

        // Only attempt video stripping if the map actually has a video
        const stripVideo = req.query.noVideo === '1' && beatmapset.video === true;
        if (stripVideo) {
            const archive = FileController.sendWithoutVideo(osz.filePath, res);
            res.on('finish', () => DownloadService.recordDownload(archive.pointer()));
            return;
        }

        res.setHeader('Content-Length', osz.size);

        const chunkSize = Environment.env.STREAM_CHUNK_SIZE_KB * 1024;
        const fileStream = fs.createReadStream(osz.filePath, { highWaterMark: chunkSize });
        fileStream.on('open', () => fileStream.pipe(res));
        fileStream.on('error', (err) => {
            console.error('Error streaming file:', err);
            if (res.headersSent) {
                res.destroy(err);
                return;
            }
            sendError(res, 500, 'Failed to stream beatmapset file');
        });
        res.on('close', () => {
            // clients hang up at Content-Length before 'finish' fires
            if (fileStream.bytesRead >= osz.size) {
                DownloadService.recordDownload(osz.size);
            }
            fileStream.destroy();
        });
    }

    /**
     * @openapi
     * /api/osz/{id}/content:
     *     get:
     *         tags: [File]
     *         summary: Get .osz archive contents
     *         description: |
     *             Returns json of files inside .osz archive.
     *
     *             Basic request:
     *             ```
     *             curl -X GET https://mirror.nekoha.moe/api/osz/12345/content
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmapset ID
     *                 schema:
     *                     type: integer
     *         responses:
     *             200:
     *                 description: Files inside the .osz
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 id:
     *                                     type: integer
     *                                     description: Beatmapset ID
     *                                 file:
     *                                     type: string
     *                                     description: Name of the .osz file
     *                                 entries:
     *                                     type: array
     *                                     description: List of archive entries
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             name:
     *                                                 type: string
     *                                                 description: File path inside archive
     *                                             directory:
     *                                                 type: boolean
     *                                                 description: Whether entry is a directory
     *                                             compressedSizeBytes:
     *                                                 type: integer
     *                                                 description: Size of compressed data in bytes
     *                                             uncompressedSizeBytes:
     *                                                 type: integer
     *                                                 description: Size after extraction in bytes
     *                                             crc32:
     *                                                 type: integer
     *                                                 description: CRC32 checksum of entry
     *                                             version:
     *                                                 type: integer
     *                                                 description: ZIP version required to extract entry
     *                         example:
     *                             {
     *                               "id": 12345,
     *                               "file": "song.osz",
     *                               "entries": [
     *                                 {
     *                                   "name": "Audio.mp3",
     *                                   "directory": false,
     *                                   "compressedSizeBytes": 1234567,
     *                                   "uncompressedSizeBytes": 2345678,
     *                                   "crc32": 123456789,
     *                                   "version": 20
     *                                 }
     *                               ]
     *                             }
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             404:
     *                 description: Beatmapset not found or no .osz file exists
     *             500:
     *                 description: Invalid or corrupted ZIP archive, or internal server error
     */
    static async getOszContent(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID');
            return;
        }

        const beatmapset = await BeatmapsetRepository.getById(id);
        if (!beatmapset) {
            sendError(res, 404, 'Beatmapset not found');
            return;
        }

        const osz = await StorageService.findOsz(id);
        if (osz.status === 'missing-folder') {
            sendError(res, 404, 'Beatmapset folder not found');
            return;
        }
        if (osz.status === 'missing-osz') {
            sendError(res, 404, 'No .osz file found');
            return;
        }

        let entries;
        try {
            entries = await OszService.listEntries(osz.filePath);
        } catch (err) {
            console.error('zip read error:', err);
            sendError(res, 500, 'Invalid or corrupted zip archive');
            return;
        }

        res.json({
            id,
            file: osz.fileName,
            entries,
        });
    }

    /**
     * @openapi
     * /api/osu/{id}:
     *     get:
     *         tags: [File]
     *         summary: Get .osu file for a beatmap
     *         description: |
     *             Returns the raw .osu file content for a beatmap.
     *
     *             Basic request:
     *             ```
     *             curl -X GET https://mirror.nekoha.moe/api/osu/4753900
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmap ID
     *                 schema:
     *                     type: integer
     *         responses:
     *             200:
     *                 description: Raw .osu file content
     *                 content:
     *                     text/plain:
     *                         schema:
     *                             type: string
     *             400:
     *                 description: Invalid beatmap ID (must be a positive number)
     *             404:
     *                 description: .osu file not found for this beatmap
     *             500:
     *                 description: Invalid or corrupted zip archive
     */
    static async getOsuFile(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmap ID');
            return;
        }

        const beatmap = await BeatmapRepository.getById(id);
        if (!beatmap) {
            sendError(res, 404, 'Beatmap not found');
            return;
        }

        if (beatmap.checksum !== null) {
            const cached = await OszService.getCachedOsuFile(beatmap.checksum);
            if (cached) {
                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                res.send(cached);
                return;
            }
        }

        const osz = await StorageService.findOsz(beatmap.beatmapset_id);
        if (osz.status === 'missing-folder') {
            sendError(res, 404, 'Beatmapset folder not found');
            return;
        }
        if (osz.status === 'missing-osz') {
            sendError(res, 404, 'No .osz file found');
            return;
        }

        let osuFiles: OsuFile[];
        try {
            osuFiles = await OszService.readOsuFiles(osz.filePath);
        } catch (err) {
            console.error('zip read error:', err);
            sendError(res, 500, 'Invalid or corrupted zip archive');
            return;
        }
        await OszService.cacheOsuFiles(osuFiles);

        let match = osuFiles.find((osuFile) => osuFile.md5 === beatmap.checksum);
        // old .osu files have no BeatmapID line
        if (!match) {
            match = osuFiles.find((osuFile) => findBeatmapId(osuFile) === id);
        }
        if (!match) {
            sendError(res, 404, '.osu file not found for this beatmap');
            return;
        }

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.send(match.buffer);
    }

    private static sendWithoutVideo(filePath: string, res: Response): ZipArchive {
        const archive = OszService.createArchiveWithoutVideo(filePath);
        archive.on('error', (err) => {
            console.error('Archiver error:', err);
            if (res.headersSent) {
                res.destroy(err);
                return;
            }
            sendError(res, 500, 'Failed to repack beatmapset');
        });
        archive.pipe(res);
        return archive;
    }
}