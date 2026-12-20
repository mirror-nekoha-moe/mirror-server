import { BeatmapRow } from '@Model/BeatmapModel';
import { BeatmapsetRow } from '@Model/BeatmapsetModel';
import { BeatmapsetView } from '@View/BeatmapsetView';
import { toRanked, toNum, toIso } from '@View/Format';

/**
 * @openapi
 * components:
 *     schemas:
 *         Beatmap:
 *             type: object
 *             properties:
 *                 beatmapset_id:
 *                     type: integer
 *                     description: Parent beatmapset ID
 *                 difficulty_rating:
 *                     type: number
 *                     description: Star rating
 *                 id:
 *                     type: integer
 *                     description: Beatmap ID
 *                 lazer_only:
 *                     type: boolean
 *                     description: Whether this beatmap is only available in osu!lazer
 *                 mode:
 *                     type: string
 *                     description: Game mode (osu/taiko/fruits/mania)
 *                 status:
 *                     type: string
 *                     description: Ranked status
 *                 total_length:
 *                     type: integer
 *                     description: Total length in seconds
 *                 user_id:
 *                     type: integer
 *                     description: UserID of the beatmap creator
 *                 version:
 *                     type: string
 *                     description: Difficulty name
 *                 accuracy:
 *                     type: number
 *                     description: Overall difficulty (OD)
 *                 ar:
 *                     type: number
 *                     description: Approach rate
 *                 bpm:
 *                     type: number
 *                     description: BPM
 *                 convert:
 *                     type: boolean
 *                     description: Whether this is a converted difficulty
 *                 count_circles:
 *                     type: integer
 *                     description: Hit circle count
 *                 count_sliders:
 *                     type: integer
 *                     description: Slider count
 *                 count_spinners:
 *                     type: integer
 *                     description: Spinner count
 *                 cs:
 *                     type: number
 *                     description: Circle size
 *                 deleted_at:
 *                     type: string
 *                     description: ISO date when deleted (null if not deleted)
 *                 drain:
 *                     type: number
 *                     description: HP drain rate
 *                 hit_length:
 *                     type: integer
 *                     description: Drain length in seconds
 *                 is_scoreable:
 *                     type: boolean
 *                     description: Whether scores can be submitted
 *                 last_updated:
 *                     type: string
 *                     description: ISO date of last update
 *                 mode_int:
 *                     type: integer
 *                     description: Game mode (0 osu/1 taiko/2 fruits/3 mania)
 *                 passcount:
 *                     type: integer
 *                     description: Pass count for this difficulty
 *                 playcount:
 *                     type: integer
 *                     description: Play count for this difficulty
 *                 ranked:
 *                     type: integer
 *                     description: Ranked status in integer
 *                 url:
 *                     type: string
 *                     description: URL to beatmap
 *                 checksum:
 *                     type: string
 *                     description: MD5 checksum of the .osu file
 *                 max_combo:
 *                     type: integer
 *                     description: Max Combo
 *                 failtimes:
 *                     type: object
 *                     description: Fail and exit points
 *                     properties:
 *                         exit:
 *                             type: array
 *                             items:
 *                                 type: number
 *                         fail:
 *                             type: array
 *                             items:
 *                                 type: number
 *                 owners:
 *                     type: array
 *                     description: Difficulty owners (id, username)
 *                     items:
 *                         type: object
 *                 current_user_playcount:
 *                     type: integer
 *                     description: Always 0
 *                 beatmapset:
 *                     type: object
 *                     description: Parent beatmapset without beatmaps (see /api/beatmapsets/{id} for structure)
 */
export class BeatmapView {
    // beatmap inside GET /beatmapsets/{id}
    static render(row: BeatmapRow) {
        const beatmap = BeatmapView.renderExtended(row);

        return {
            ...beatmap,
            top_tag_ids: row.top_tag_ids,
            current_user_tag_ids: [],
        };
    }

    // GET /beatmaps/{id} has the set but no tag ids
    static renderWithBeatmapset(row: BeatmapRow, beatmapsetRow: BeatmapsetRow | null) {
        const beatmap = BeatmapView.renderExtended(row);

        let beatmapset = null;
        if (beatmapsetRow) {
            beatmapset = BeatmapsetView.renderExtended(beatmapsetRow);
        }

        return {
            ...beatmap,
            beatmapset,
        };
    }

    static renderExtended(row: BeatmapRow) {
        return {
            beatmapset_id: toNum(row.beatmapset_id),
            difficulty_rating: toNum(row.difficulty_rating),
            id: toNum(row.id),
            lazer_only: row.lazer_only,
            mode: row.mode,
            status: row.status,
            total_length: toNum(row.total_length),
            user_id: toNum(row.user_id),
            version: row.version,
            accuracy: toNum(row.accuracy),
            ar: toNum(row.ar),
            bpm: toNum(row.bpm),
            convert: row.convert,
            count_circles: toNum(row.count_circles),
            count_sliders: toNum(row.count_sliders),
            count_spinners: toNum(row.count_spinners),
            cs: toNum(row.cs),
            deleted_at: toIso(row.deleted_at),
            drain: toNum(row.drain),
            hit_length: toNum(row.hit_length),
            is_scoreable: row.is_scoreable,
            last_updated: toIso(row.last_updated),
            mode_int: toNum(row.mode_int),
            passcount: toNum(row.passcount),
            playcount: toNum(row.playcount),
            ranked: toRanked(row.status),
            url: row.url,
            checksum: row.checksum,
            max_combo: toNum(row.max_combo),
            failtimes: row.failtimes,
            owners: row.owners,
            // osu! sends this for guest tokens too
            current_user_playcount: 0,
        };
    }
}

export type BeatmapJson = ReturnType<typeof BeatmapView.renderWithBeatmapset>;