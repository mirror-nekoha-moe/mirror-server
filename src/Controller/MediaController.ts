import path from 'path';
import { Request, Response } from 'express';
import { parseId, sendError } from '@Core/Http/Http';
import { BeatmapsetRepository } from '@Repository/BeatmapsetRepository';
import { getSessionUser } from '@Controller/AuthController';
import { ApiKeyService } from '@Service/ApiKeyService';
import { StorageService } from '@Service/StorageService';
import { OszService } from '@Service/OszService';
import { MediaService } from '@Service/MediaService';

export class MediaController {
    static async getBackground(req: Request, res: Response): Promise<void> {
        const osz = await MediaController.findOsz(req, res);
        if (!osz) {
            return;
        }

        const name = await MediaService.findBackground(osz.filePath);
        if (name === null) {
            sendError(res, 404, 'No background in this beatmapset');
            return;
        }
        const image = await OszService.readFile(osz.filePath, name);
        if (image === null) {
            sendError(res, 404, 'Background file missing from the .osz');
            return;
        }

        res.type(path.extname(name));
        res.send(image);
    }

    /**
     * @openapi
     * /api/media/{id}/preview:
     *     get:
     *         tags: [Media]
     *         summary: Get the audio preview
     *         description: |
     *             Returns a 30 second mp3 preview.
     *
     *             ```
     *             curl -O https://mirror.nekoha.moe/api/media/12345/preview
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
     *                 description: The preview
     *                 content:
     *                     audio/mpeg:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             404:
     *                 description: Beatmapset not found, not downloaded, or has no audio
     */
    static async getPreview(req: Request, res: Response): Promise<void> {
        const osz = await MediaController.findOsz(req, res);
        if (!osz) {
            return;
        }

        const previewPath = await MediaService.getPreview(osz.id, osz.filePath, osz.modified);
        if (previewPath === null) {
            sendError(res, 404, 'No audio in this beatmapset');
            return;
        }

        res.sendFile(previewPath);
    }

    /**
     * @openapi
     * /api/media/{id}/audio:
     *     get:
     *         tags: [Media]
     *         summary: Get the full song
     *         description: |
     *             Returns the audio file, or a zip if the beatmapset has several songs. Needs an API key.
     *
     *             ```
     *             curl -OJ -H "X-API-Key: YOUR_KEY" https://mirror.nekoha.moe/api/media/12345/audio
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmapset ID
     *                 schema:
     *                     type: integer
     *             -   name: X-API-Key
     *                 in: header
     *                 required: true
     *                 description: Your API key
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: The song (mp3 or ogg), or a zip with all songs
     *                 content:
     *                     audio/mpeg:
     *                         schema:
     *                             type: string
     *                             format: binary
     *                     audio/ogg:
     *                         schema:
     *                             type: string
     *                             format: binary
     *                     application/zip:
     *                         schema:
     *                             type: string
     *                             format: binary
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             401:
     *                 description: Missing or invalid API key
     *             404:
     *                 description: Beatmapset not found, not downloaded, or has no audio
     */
    static async getAudio(req: Request, res: Response): Promise<void> {
        const validKey = await ApiKeyService.isValid(req.header('x-api-key'));
        const user = await getSessionUser(req);
        if (!validKey && !user) {
            sendError(res, 401, 'Missing or invalid API key');
            return;
        }

        const osz = await MediaController.findOsz(req, res);
        if (!osz) {
            return;
        }

        const songs = await MediaService.findSongs(osz.filePath);
        if (songs.length === 0) {
            sendError(res, 404, 'No audio in this beatmapset');
            return;
        }
        if (songs.length > 1) {
            MediaController.sendSongsZip(osz.id, osz.filePath, songs, res);
            return;
        }

        const song = await OszService.streamFile(osz.filePath, songs[0]);
        if (song === null) {
            sendError(res, 500, 'Failed to read audio file');
            return;
        }

        song.stream.on('error', (err) => {
            console.error('Error streaming audio:', err);
            res.destroy(err);
        });
        res.on('close', () => song.stream.destroy());
        res.attachment(`${osz.id}${path.extname(songs[0])}`);
        res.setHeader('Content-Length', song.sizeBytes);
        song.stream.pipe(res);
    }

    private static sendSongsZip(id: number, filePath: string, songs: string[], res: Response): void {
        const archive = OszService.createArchive(filePath, (name) => songs.includes(name));
        archive.on('error', (err) => {
            console.error('Archiver error:', err);
            if (res.headersSent) {
                res.destroy(err);
                return;
            }
            sendError(res, 500, 'Failed to zip audio files');
        });
        res.attachment(`${id}.zip`);
        archive.pipe(res);
    }

    private static async findOsz(req: Request, res: Response): Promise<{ id: number; filePath: string; modified: Date } | null> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID. Must be a positive number.');
            return null;
        }

        const beatmapset = await BeatmapsetRepository.getById(id);
        if (!beatmapset) {
            sendError(res, 404, 'Beatmapset not found');
            return null;
        }
        if (!beatmapset.downloaded) {
            sendError(res, 404, 'Beatmapset not downloaded yet');
            return null;
        }
        if (beatmapset.missing_audio || beatmapset.dmca) {
            sendError(res, 410, 'Beatmapset not available');
            return null;
        }

        const osz = await StorageService.findOsz(id);
        if (osz.status !== 'found') {
            sendError(res, 404, 'Beatmapset .osz file not found');
            return null;
        }

        return { id, filePath: osz.filePath, modified: osz.modified };
    }
}