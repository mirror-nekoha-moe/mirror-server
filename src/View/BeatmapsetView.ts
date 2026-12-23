import { BeatmapsetRow } from '@Model/BeatmapsetModel';
import { BeatmapRow } from '@Model/BeatmapModel';
import { BeatmapView } from '@View/BeatmapView';
import { toRanked, toNum, toIso, toGenre, toLanguage } from '@View/Format';

/**
 * @openapi
 * components:
 *     schemas:
 *         Beatmapset:
 *             type: object
 *             properties:
 *                 anime_cover:
 *                     type: boolean
 *                     description: Whether the cover uses anime art style
 *                 artist:
 *                     type: string
 *                     description: Song artist
 *                 artist_unicode:
 *                     type: string
 *                     description: Song artist (unicode)
 *                 bpm:
 *                     type: number
 *                     description: BPM
 *                 can_be_hyped:
 *                     type: boolean
 *                     description: Whether the beatmapset can be hyped
 *                 creator:
 *                     type: string
 *                     description: Mapper username
 *                 deleted_at:
 *                     type: string
 *                     description: ISO date when deleted
 *                 description:
 *                     type: object
 *                     description: Description object
 *                     properties:
 *                         description:
 *                             type: string
 *                             description: Beatmapset description
 *                 discussion_enabled:
 *                     type: boolean
 *                     description: Whether the discussion page is enabled
 *                 discussion_locked:
 *                     type: boolean
 *                     description: Whether the discussion page is locked
 *                 favourite_count:
 *                     type: integer
 *                     description: Number of favourites
 *                 genre_id:
 *                     type: integer
 *                     description: Genre ID
 *                 genre:
 *                     type: object
 *                     description: Genre object
 *                     properties:
 *                         id:
 *                             type: integer
 *                             description: Genre ID
 *                         name:
 *                             type: string
 *                             description: Genre name
 *                 hype:
 *                     type: object
 *                     description: Hype progress (current, required), null when not hypeable
 *                 id:
 *                     type: integer
 *                     description: Beatmapset ID
 *                 is_scoreable:
 *                     type: boolean
 *                     description: Whether scores can be submitted
 *                 language_id:
 *                     type: integer
 *                     description: Language ID
 *                 language:
 *                     type: object
 *                     description: Language object
 *                     properties:
 *                         id:
 *                             type: integer
 *                             description: Language ID
 *                         name:
 *                             type: string
 *                             description: Language name
 *                 last_updated:
 *                     type: string
 *                     description: ISO date of last update
 *                 legacy_thread_url:
 *                     type: string
 *                     description: Forum thread URL
 *                 more_information:
 *                     type: string
 *                     description: Additional information
 *                 nsfw:
 *                     type: boolean
 *                     description: Whether the beatmapset is marked NSFW
 *                 offset:
 *                     type: integer
 *                     description: Audio offset
 *                 play_count:
 *                     type: integer
 *                     description: Total play count
 *                 preview_url:
 *                     type: string
 *                     description: Audio preview URL
 *                 ranked:
 *                     type: integer
 *                     description: Ranked status in integer
 *                 ranked_date:
 *                     type: string
 *                     description: ISO date when ranked
 *                 rating:
 *                     type: number
 *                     description: Average map rating
 *                 source:
 *                     type: string
 *                     description: Source
 *                 spotlight:
 *                     type: boolean
 *                     description: Whether this is a spotlight beatmapset
 *                 status:
 *                     type: string
 *                     description: Ranked status as string
 *                 storyboard:
 *                     type: boolean
 *                     description: Whether the beatmapset includes a storyboard
 *                 submitted_date:
 *                     type: string
 *                     description: ISO date when submitted
 *                 tags:
 *                     type: string
 *                     description: Space-separated tags
 *                 title:
 *                     type: string
 *                     description: Song title
 *                 title_unicode:
 *                     type: string
 *                     description: Song title (unicode)
 *                 track_id:
 *                     type: integer
 *                     description: Featured artist track ID
 *                 user_id:
 *                     type: integer
 *                     description: Mapper user ID
 *                 version_count:
 *                     type: integer
 *                     description: Number of uploaded versions
 *                 video:
 *                     type: boolean
 *                     description: Whether the beatmapset includes a video
 *                 covers:
 *                     type: object
 *                     description: Cover image URLs
 *                     properties:
 *                         cover:
 *                             type: string
 *                         cover@2x:
 *                             type: string
 *                         card:
 *                             type: string
 *                         card@2x:
 *                             type: string
 *                         list:
 *                             type: string
 *                         list@2x:
 *                             type: string
 *                         slimcover:
 *                             type: string
 *                         slimcover@2x:
 *                             type: string
 *                 availability:
 *                     type: object
 *                     description: // download_disabled is not reliable, mirror stores its own state
 *                     properties:
 *                         download_disabled:
 *                             type: boolean
 *                         more_information:
 *                             type: string
 *                 beatmaps:
 *                     type: array
 *                     description: Array of beatmaps in this set, plus top_tag_ids and current_user_tag_ids
 *                     items:
 *                         $ref: '#/components/schemas/Beatmap'
 *                 converts:
 *                     type: array
 *                     description: Converted difficulties for the other modes, same structure as beatmaps
 *                     items:
 *                         type: object
 *                 current_nominations:
 *                     type: array
 *                     description: Current nominations
 *                     items:
 *                         type: object
 *                 nominations_summary:
 *                     type: object
 *                     description: Nomination progress
 *                 pack_tags:
 *                     type: array
 *                     description: Beatmap pack tags
 *                     items:
 *                         type: string
 *                 ratings:
 *                     type: array
 *                     description: Rating counts from 0 to 10
 *                     items:
 *                         type: integer
 *                 recent_favourites:
 *                     type: array
 *                     description: Users who recently favourited
 *                     items:
 *                         type: object
 *                 related_tags:
 *                     type: array
 *                     description: User tags used on the difficulties
 *                     items:
 *                         type: object
 *                 related_users:
 *                     type: array
 *                     description: Users related to the beatmapset
 *                     items:
 *                         type: object
 *                 user:
 *                     type: object
 *                     description: Mapper user object
 *                 mirror:
 *                     type: object
 *                     description: Mirror-only data
 *                     properties:
 *                         beatmap_count:
 *                             type: integer
 *                         downloaded:
 *                             type: boolean
 *                         downloaded_last_updated:
 *                             type: string
 *                             description: last_updated of the stored .osz
 *                         download_disabled:
 *                             type: boolean
 *                         file_size:
 *                             type: integer
 *                         last_sync:
 *                             type: string
 *                             description: last time the set was synced from osu!
 *                         mode_osu_count:
 *                             type: integer
 *                         mode_taiko_count:
 *                             type: integer
 *                         mode_fruits_count:
 *                             type: integer
 *                         mode_mania_count:
 *                             type: integer
 */

// osu! api v2 shape plus our own mirror block
export class BeatmapsetView {
    static render(row: BeatmapsetRow, beatmapRows: BeatmapRow[] = []) {
        const beatmaps = [];
        for (const beatmapRow of beatmapRows) {
            beatmaps.push(BeatmapView.render(beatmapRow));
        }

        const beatmapset = BeatmapsetView.renderExtended(row);

        return {
            ...beatmapset,
            description: {
                description: row.description,
            },
            genre: toGenre(row.genre_id),
            language: toLanguage(row.language_id),
            more_information: row.more_information,
            version_count: toNum(row.version_count),

            beatmaps,
            converts: row.converts,
            current_nominations: row.current_nominations,
            pack_tags: row.pack_tags,
            recent_favourites: row.recent_favourites,
            related_tags: row.related_tags,
            related_users: row.related_users,
            user: row.user,

            mirror: {
                beatmap_count: toNum(row.beatmap_count),
                downloaded: row.downloaded,
                downloaded_last_updated: toIso(row.downloaded_last_updated),
                download_disabled: row.download_disabled,
                file_size: toNum(row.file_size),
                last_sync: toIso(row.last_sync),
                mode_osu_count: toNum(row.mode_osu_count),
                mode_taiko_count: toNum(row.mode_taiko_count),
                mode_fruits_count: toNum(row.mode_fruits_count),
                mode_mania_count: toNum(row.mode_mania_count),
            },
        };
    }

    // what osu! nests in GET /beatmaps/{id}
    static renderExtended(row: BeatmapsetRow) {
        return {
            anime_cover: row.anime_cover,
            artist: row.artist,
            artist_unicode: row.artist_unicode,
            bpm: toNum(row.bpm),
            can_be_hyped: row.can_be_hyped,
            creator: row.creator,
            deleted_at: toIso(row.deleted_at),
            discussion_enabled: row.discussion_enabled,
            discussion_locked: row.discussion_locked,
            favourite_count: toNum(row.favourite_count),
            genre_id: toNum(row.genre_id),
            hype: row.hype,
            id: toNum(row.id),
            is_scoreable: row.is_scoreable,
            language_id: toNum(row.language_id),
            last_updated: toIso(row.last_updated),
            legacy_thread_url: row.legacy_thread_url,
            nominations_summary: row.nominations_summary,
            nsfw: row.nsfw,
            offset: toNum(row.offset),
            play_count: toNum(row.playcount),
            preview_url: row.preview_url,
            ranked: toRanked(row.status),
            ranked_date: toIso(row.ranked_date),
            rating: toNum(row.rating),
            ratings: row.ratings,
            source: row.source,
            spotlight: row.spotlight,
            status: row.status,
            storyboard: row.storyboard,
            submitted_date: toIso(row.submitted_date),
            tags: row.tags,
            title: row.title,
            title_unicode: row.title_unicode,
            track_id: toNum(row.track_id),
            user_id: toNum(row.user_id),
            video: row.video,

            covers: {
                cover: row.cover,
                'cover@2x': row.cover_2x,
                card: row.card,
                'card@2x': row.card_2x,
                list: row.list,
                'list@2x': row.list_2x,
                slimcover: row.slimcover,
                'slimcover@2x': row.slimcover_2x,
            },

            availability: {
                download_disabled: row.download_disabled,
                more_information: row.more_information,
            },
        };
    }
}

export type BeatmapsetJson = ReturnType<typeof BeatmapsetView.render>;