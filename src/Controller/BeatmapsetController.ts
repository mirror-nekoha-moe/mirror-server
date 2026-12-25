import { Request, Response } from 'express';
import { parseId, parseIds, sendError } from '@Core/Http/Http';
import { BeatmapsetService } from '@Service/BeatmapsetService';
import { SearchService } from '@Service/SearchService';
import { PreviewView } from '@View/PreviewView';

// we could move that into env maybe? meh idk
const MAX_LOOKUP_SETS = 100;

export class BeatmapsetController {
    /**
     * @openapi
     * /api/beatmapsets/{id}:
     *     get:
     *         tags: [Beatmapset]
     *         summary: Get beatmapset metadata
     *         description: |
     *             Returns full metadata for a single beatmapset. Cached in Redis.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/beatmapsets/12345
     *             ```
     *
     *             Up to 100 comma separated IDs return { beatmapsets: [...] }, missing ones are left out.
     *             ```
     *             curl https://mirror.nekoha.moe/api/beatmapsets/1,2,3
     *             ```
     *         parameters:
     *             -   name: id
     *                 in: path
     *                 required: true
     *                 description: Beatmapset ID, or comma separated IDs
     *                 schema:
     *                     type: string
     *         responses:
     *             200:
     *                 description: Beatmapset
     *                 content:
     *                     application/json:
     *                         schema:
     *                             $ref: '#/components/schemas/Beatmapset'
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             404:
     *                 description: Beatmapset not found
     *             500:
     *                 description: Internal server error
     */
    static async getBeatmapset(req: Request, res: Response): Promise<void> {
        if (req.params.id.includes(',')) {
            const ids = parseIds(req.params.id);
            if (ids.length === 0) {
                sendError(res, 400, 'No valid beatmapset IDs');
                return;
            }
            if (ids.length > MAX_LOOKUP_SETS) {
                sendError(res, 400, `At most ${MAX_LOOKUP_SETS} beatmapsets per request`);
                return;
            }

            const beatmapsets = await BeatmapsetService.getBeatmapsets(ids);
            res.json({ beatmapsets });
            return;
        }

        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID. Must be a positive number.');
            return;
        }

        const beatmapset = await BeatmapsetService.getBeatmapset(id);
        if (!beatmapset) {
            sendError(res, 404, 'Beatmapset not found');
            return;
        }

        res.json(beatmapset);
    }

    /**
     * @openapi
     * /api/beatmapsets/search:
     *     get:
     *         tags: [Beatmapset]
     *         summary: Search beatmapsets
     *         description: |
     *             Full beatmapset search with text, status, mode, difficulty, and metadata filters. Returns 100 results per page with embedded beatmaps array. Cached in Redis.
     *
     *             Basic search:
     *             ```
     *             curl "https://mirror.nekoha.moe/api/beatmapsets/search?q=camellia&status=ranked&page=1"
     *             ```
     *
     *             With filters:
     *             ```
     *             curl "https://mirror.nekoha.moe/api/beatmapsets/search?q=camellia+stars>=6+ranked>=2015"
     *             ```
     *
     *             With video filter:
     *             ```
     *             curl "https://mirror.nekoha.moe/api/beatmapsets/search?video=true&status=ranked"
     *             ```
     *         parameters:
     *             -   name: q
     *                 in: query
     *                 required: false
     *                 description: 'Search text, can have filters like stars>=6 or ranked>=2015 Keys: stars, ar, cs, od, hp, length, drain, circles, sliders, spinners, combo, passes, map, diff, md5, id, user, track, pack, bpm, plays, favourites, diffs, rating, size, genre, language, submitted, ranked, updated, title, artist, creator, tags, tag, source, status, mode'
     *                 schema:
     *                     type: string
     *             -   name: page
     *                 in: query
     *                 required: false
     *                 description: Page number (100 results per page)
     *                 schema:
     *                     type: integer
     *                     default: 1
     *             -   name: sort
     *                 in: query
     *                 required: false
     *                 description: 'Sort field: id, title, artist, creator, bpm, updated, ranked, submitted, favourites, difficulty, diffs, size, plays, rating. Also takes the osu! format like ranked_desc'
     *                 schema:
     *                     type: string
     *                     default: ranked
     *             -   name: order
     *                 in: query
     *                 required: false
     *                 description: 'Sort direction: asc / desc'
     *                 schema:
     *                     type: string
     *                     default: desc
     *             -   name: status
     *                 in: query
     *                 required: false
     *                 description: 'Comma-separated status filter: ranked, approved, loved, qualified, pending, wip, graveyard'
     *                 schema:
     *                     type: string
     *             -   name: mode
     *                 in: query
     *                 required: false
     *                 description: 'Comma-separated mode filter: osu, taiko, fruits, mania'
     *                 schema:
     *                     type: string
     *             -   name: m
     *                 in: query
     *                 required: false
     *                 description: 'osu! mode: 0 osu, 1 taiko, 2 fruits, 3 mania'
     *                 schema:
     *                     type: integer
     *             -   name: s
     *                 in: query
     *                 required: false
     *                 description: 'osu! status: any, ranked (ranked and approved), loved, qualified, pending, wip, graveyard'
     *                 schema:
     *                     type: string
     *             -   name: g
     *                 in: query
     *                 required: false
     *                 description: osu! genre ID
     *                 schema:
     *                     type: integer
     *             -   name: l
     *                 in: query
     *                 required: false
     *                 description: osu! language ID
     *                 schema:
     *                     type: integer
     *             -   name: e
     *                 in: query
     *                 required: false
     *                 description: 'osu! extras: video, storyboard, dot separated'
     *                 schema:
     *                     type: string
     *             -   name: c
     *                 in: query
     *                 required: false
     *                 description: 'osu! general: spotlights, featured_artists, dot separated'
     *                 schema:
     *                     type: string
     *             -   name: id
     *                 in: query
     *                 required: false
     *                 description: Exact beatmapset ID lookup
     *                 schema:
     *                     type: integer
     *             -   name: map_id
     *                 in: query
     *                 required: false
     *                 description: Exact beatmap (difficulty) ID lookup
     *                 schema:
     *                     type: integer
     *             -   name: video
     *                 in: query
     *                 required: false
     *                 description: 'Filter by video presence: "true" = has video, "false" = no video'
     *                 schema:
     *                     type: string
     *             -   name: storyboard
     *                 in: query
     *                 required: false
     *                 description: true or false
     *                 schema:
     *                     type: string
     *             -   name: nsfw
     *                 in: query
     *                 required: false
     *                 description: false hides nsfw maps, true or empty includes them
     *                 schema:
     *                     type: string
     *             -   name: spotlight
     *                 in: query
     *                 required: false
     *                 description: true or false
     *                 schema:
     *                     type: string
     *             -   name: featured
     *                 in: query
     *                 required: false
     *                 description: Featured artist track, true or false
     *                 schema:
     *                     type: string
     *             -   name: scoreable
     *                 in: query
     *                 required: false
     *                 description: true or false
     *                 schema:
     *                     type: string
     *             -   name: unavailable
     *                 in: query
     *                 required: false
     *                 description: Download disabled on osu!, true or false
     *                 schema:
     *                     type: string
     *             -   name: dmca
     *                 in: query
     *                 required: false
     *                 description: Has a DMCA notice on osu!, true or false
     *                 schema:
     *                     type: string
     *             -   name: deleted
     *                 in: query
     *                 required: false
     *                 description: Deleted on osu!, true or false
     *                 schema:
     *                     type: string
     *             -   name: lazer
     *                 in: query
     *                 required: false
     *                 description: Has a lazer only difficulty, true or false
     *                 schema:
     *                     type: string
     *             -   name: downloaded
     *                 in: query
     *                 required: false
     *                 description: Stored on the mirror, true, false or any
     *                 schema:
     *                     type: string
     *                     default: 'true'
     *         responses:
     *             200:
     *                 description: Search results
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 beatmapsets:
     *                                     type: array
     *                                     description: List of beatmapsets, each with a nested beatmaps array
     *                                     items:
     *                                         $ref: '#/components/schemas/Beatmapset'
     *             500:
     *                 description: Internal server error
     */
    static async search(req: Request, res: Response): Promise<void> {
        const response = await SearchService.search(req.query);
        res.json(response);
    }

    /**
     * @openapi
     * /api/osz/{id}:
     *     get:
     *         tags: [Beatmapset]
     *         summary: Get .osz file size for a beatmapset
     *         description: |
     *             Returns the stored file size (in bytes) of a beatmapset's .osz archive.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/osz/12345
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
     *                 description: .osz file size
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 id:
     *                                     type: integer
     *                                     description: Beatmapset ID
     *                                 file_size:
     *                                     type: integer
     *                                     description: Size of the .osz file in bytes
     *             400:
     *                 description: Invalid beatmapset ID (must be a positive number)
     *             404:
     *                 description: Beatmapset not found
     *             500:
     *                 description: Internal server error
     */
    static async getOszSize(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID. Must be a positive number.');
            return;
        }

        const oszSize = await BeatmapsetService.getOszSize(id);
        if (!oszSize) {
            sendError(res, 404, 'Beatmapset not found');
            return;
        }

        res.json(oszSize);
    }

    /**
     * @openapi
     * /api/oszFull:
     *     get:
     *         tags: [Beatmapset]
     *         summary: Get all beatmapset .osz file sizes
     *         description: |
     *             Returns id + file_size for every beatmapset in the database.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/oszFull
     *             ```
     *         responses:
     *             200:
     *                 description: .osz file sizes of all beatmapsets
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 beatmapsets:
     *                                     type: array
     *                                     description: List of beatmapsets
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             id:
     *                                                 type: integer
     *                                                 description: Beatmapset ID
     *                                             file_size:
     *                                                 type: integer
     *                                                 description: Size of the .osz file in bytes
     *             404:
     *                 description: No beatmapsets found
     *             500:
     *                 description: Internal server error
     */
    static async getAllOszSizes(req: Request, res: Response): Promise<void> {
        const payload = await BeatmapsetService.getAllOszSizesJson();
        if (payload === null) {
            sendError(res, 404, 'No beatmapsets found (report this error)');
            return;
        }

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Length', Buffer.byteLength(payload));
        res.end(payload);
    }

    static async getPreview(req: Request, res: Response): Promise<void> {
        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid beatmapset ID. Must be a positive number.');
            return;
        }

        const beatmapset = await BeatmapsetService.getBeatmapset(id);
        if (!beatmapset) {
            sendError(res, 404, 'Beatmapset not found');
            return;
        }

        res.type('html').send(PreviewView.renderBeatmapset(beatmapset));
    }
}