import path from 'path';
import { Request, Response } from 'express';
import { parseId, sendError } from '@Core/Http/Http';
import { BeatmapsetRepository } from '@Repository/BeatmapsetRepository';
import { StorageService } from '@Service/StorageService';
import { OszService } from '@Service/OszService';
import { MediaService } from '@Service/MediaService';

export class MediaController {
    /**
     * @api {get} /api/media/:id/background Get the full background image
     * @apiName media-background
     * @apiGroup Media
     * @apiDescription Returns the background image.
     * @apiParam {Number} id Beatmapset ID
     * @apiSuccess {File} image The background image (jpg or png)
     * @apiError 400 Invalid beatmapset ID (must be a positive number)
     * @apiError 404 Beatmapset not found, not downloaded, or has no background
     * @apiExample {curl} Example usage:
     *     curl -O https://mirror.nekoha.moe/api/media/12345/background
     */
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
     * @api {get} /api/media/:id/thumbnail Get a small background image
     * @apiName media-thumbnail
     * @apiGroup Media
     * @apiDescription Returns the background as 640px jpg.
     * @apiParam {Number} id Beatmapset ID
     * @apiSuccess {File} image The thumbnail (image/jpeg)
     * @apiError 400 Invalid beatmapset ID (must be a positive number)
     * @apiError 404 Beatmapset not found, not downloaded, or has no background
     * @apiExample {curl} Example usage:
     *     curl -O https://mirror.nekoha.moe/api/media/12345/thumbnail
     */
    static async getThumbnail(req: Request, res: Response): Promise<void> {
        const osz = await MediaController.findOsz(req, res);
        if (!osz) {
            return;
        }

        const thumbnailPath = await MediaService.getThumbnail(osz.id, osz.filePath, osz.modified);
        if (thumbnailPath === null) {
            sendError(res, 404, 'No background in this beatmapset');
            return;
        }

        res.sendFile(thumbnailPath);
    }

    /**
     * @api {get} /api/media/:id/preview Get the audio preview
     * @apiName media-preview
     * @apiGroup Media
     * @apiDescription Returns a 10 second mp3 preview.
     * @apiParam {Number} id Beatmapset ID
     * @apiSuccess {File} audio The preview (audio/mpeg)
     * @apiError 400 Invalid beatmapset ID (must be a positive number)
     * @apiError 404 Beatmapset not found, not downloaded, or has no audio
     * @apiExample {curl} Example usage:
     *     curl -O https://mirror.nekoha.moe/api/media/12345/preview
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
     * @api {get} /api/media/:id/audio Get the full song
     * @apiName media-audio
     * @apiGroup Media
     * @apiDescription Returns the audio file.
     * @apiParam {Number} id Beatmapset ID
     * @apiSuccess {File} audio The song (mp3 or ogg)
     * @apiError 400 Invalid beatmapset ID (must be a positive number)
     * @apiError 404 Beatmapset not found, not downloaded, or has no audio
     * @apiExample {curl} Example usage:
     *     curl -O https://mirror.nekoha.moe/api/media/12345/audio
     */
    static async getAudio(req: Request, res: Response): Promise<void> {
        const osz = await MediaController.findOsz(req, res);
        if (!osz) {
            return;
        }

        const audio = await MediaService.findAudio(osz.filePath);
        if (audio === null) {
            sendError(res, 404, 'No audio in this beatmapset');
            return;
        }
        const audioFile = await OszService.readFile(osz.filePath, audio.name);
        if (audioFile === null) {
            sendError(res, 404, 'Audio file missing from the .osz');
            return;
        }

        res.type(path.extname(audio.name));
        res.send(audioFile);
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