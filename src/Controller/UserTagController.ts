import { Request, Response } from 'express';
import { UserTagService } from '@Service/UserTagService';

export class UserTagController {
    /**
     * @openapi
     * /api/tags:
     *     get:
     *         tags: [Beatmap]
     *         summary: Get all beatmap tags
     *         description: |
     *             Returns the osu! tag list, same as osu! api v2 GET /tags. Cached in Redis.
     *
     *             ```
     *             curl https://mirror.nekoha.moe/api/tags
     *             ```
     *         responses:
     *             200:
     *                 description: Tags
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 tags:
     *                                     type: array
     *                                     items:
     *                                         type: object
     *                                         properties:
     *                                             id:
     *                                                 type: integer
     *                                                 description: Tag ID, used in top_tag_ids
     *                                             name:
     *                                                 type: string
     *                                             ruleset_id:
     *                                                 type: integer
     *                                                 nullable: true
     *                                                 description: 0 osu, 1 taiko, 2 fruits, 3 mania, null for all modes
     *                                             description:
     *                                                 type: string
     *             500:
     *                 description: Internal server error
     */
    static async getUserTags(req: Request, res: Response): Promise<void> {
        const tags = await UserTagService.getUserTags();
        res.json({ tags });
    }
}