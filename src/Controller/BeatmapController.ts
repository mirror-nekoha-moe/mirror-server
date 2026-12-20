import { Request, Response } from 'express';
import { parseId, readQueryString, sendError } from '@Core/Http/Http';
import { BeatmapService } from '@Service/BeatmapService';

export class BeatmapController {
    /**
     * @openapi
     * /api/beatmaps/{id}:
     *     get:
     *         tags: [Beatmap]
     *         summary: Get beatmap metadata
     *         description: |
     *             Returns full metadata for a single beatmap. Cached in Redis.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/beatmaps/123456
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
     *                 description: Beatmap
     *                 content:
     *                     application/json:
     *                         schema:
     *                             $ref: '#/components/schemas/Beatmap'
     *             400:
     *                 description: Invalid beatmap ID (must be a positive number)
     *             404:
     *                 description: Beatmap not found
     *             500:
     *                 description: Internal server error
     */
    static async getBeatmap(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmap ID. Must be a positive number.');
            return;
        }

        const beatmap = await BeatmapService.getBeatmap(id);
        if (!beatmap) {
            sendError(res, 404, 'Beatmap not found');
            return;
        }

        res.json(beatmap);
    }

    /**
     * @openapi
     * /api/beatmaps/lookup:
     *     get:
     *         tags: [Beatmap]
     *         summary: Get beatmap metadata by checksum
     *         description: |
     *             Returns full metadata for a single beatmap. Cached in Redis.
     *
     *             ```
     *             curl "https://mirror.nekoha.moe/api/beatmaps/lookup?checksum=233f55099932d0696a3ef192041bc30d"
     *             ```
     *         parameters:
     *             -   name: checksum
     *                 in: query
     *                 required: true
     *                 description: MD5 checksum of the .osu file
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: Beatmap
     *                 content:
     *                     application/json:
     *                         schema:
     *                             $ref: '#/components/schemas/Beatmap'
     *             400:
     *                 description: Invalid checksum (must be 32 hex characters)
     *             404:
     *                 description: Beatmap not found
     *             500:
     *                 description: Internal server error
     */
    static async getBeatmapByChecksum(req: Request, res: Response): Promise<void> {
        const checksum = (readQueryString(req.query.checksum) ?? '').toLowerCase();
        if (!/^[0-9a-f]{32}$/.test(checksum)) {
            sendError(res, 400, 'Invalid checksum. Must be 32 hex characters.');
            return;
        }

        const beatmap = await BeatmapService.getBeatmapByChecksum(checksum);
        if (!beatmap) {
            sendError(res, 404, 'Beatmap not found');
            return;
        }

        res.json(beatmap);
    }

    static async redirectToPage(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmap ID. Must be a positive number.');
            return;
        }

        const beatmap = await BeatmapService.getBeatmap(id);
        if (!beatmap) {
            sendError(res, 404, 'Beatmap not found');
            return;
        }

        res.redirect(301, `/beatmapsets/${beatmap.beatmapset_id}#${beatmap.mode}/${id}`);
    }
}