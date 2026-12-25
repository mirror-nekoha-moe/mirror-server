import type { ParsedQs } from 'qs';
import { Cache } from '@Core/Cache/Cache';
import { Environment } from '@Bootstrap/Environment';
import { readQueryString } from '@Core/Http/Http';
import { BeatmapsetRepository } from '@Repository/BeatmapsetRepository';
import { BeatmapRepository } from '@Repository/BeatmapRepository';
import { BeatmapsetView, BeatmapsetJson } from '@View/BeatmapsetView';
import { BeatmapRow } from '@Model/BeatmapModel';
import { SearchCondition, SearchFilters, SearchOperator } from '@Model/BeatmapsetModel';

const VALID_STATUSES = ['ranked', 'approved', 'loved', 'pending', 'graveyard', 'wip', 'qualified'];

const MODE_COLUMNS = new Map<string, string>([
    ['osu', 'mode_osu_count']
    ,['taiko', 'mode_taiko_count']
    ,['fruits', 'mode_fruits_count']
    ,['catch', 'mode_fruits_count']
    ,['mania', 'mode_mania_count']
]);

const SORT_COLUMNS = new Map<string, string>([
    ['id', 'id']
    ,['title', 'title']
    ,['artist', 'artist']
    ,['creator', 'creator']
    ,['bpm', 'bpm']
    ,['updated', 'last_updated']
    ,['ranked', 'ranked_date']
    ,['submitted', 'submitted_date']
    ,['favourites', 'favourite_count']
    ,['difficulty', 'difficulty']
    ,['diffs', 'beatmap_count']
    ,['size', 'file_size']
    ,['plays', 'playcount']
    ,['rating', 'rating']
]);

const OSU_MODES = ['osu', 'taiko', 'fruits', 'mania'];

// [query param, table, column, value type]
const BOOL_PARAMS: [string, 'set' | 'beatmap', string, 'bool' | 'exists' | 'dmca'][] = [
    ['video', 'set', 'video', 'bool']
    ,['storyboard', 'set', 'storyboard', 'bool']
    ,['spotlight', 'set', 'spotlight', 'bool']
    ,['featured', 'set', 'track_id', 'exists']
    ,['scoreable', 'set', 'is_scoreable', 'bool']
    ,['unavailable', 'set', 'download_disabled', 'bool']
    ,['dmca', 'set', 'more_information', 'dmca']
    ,['deleted', 'set', 'deleted_at', 'exists']
    ,['downloaded', 'set', 'downloaded', 'bool']
    ,['lazer', 'beatmap', 'lazer_only', 'bool']
];

// [table, column, value type]
const SEARCH_KEYS = new Map<string, ['set' | 'beatmap', string, 'number' | 'date' | 'array' | 'text' | 'tag']>([
    ['id', ['set', 'id', 'number']]
    ,['user', ['set', 'user_id', 'number']]
    ,['track', ['set', 'track_id', 'number']]
    ,['pack', ['set', 'pack_tags', 'array']]
    ,['bpm', ['set', 'bpm', 'number']]
    ,['favourites', ['set', 'favourite_count', 'number']]
    ,['plays', ['set', 'playcount', 'number']]
    ,['diffs', ['set', 'beatmap_count', 'number']]
    ,['rating', ['set', 'rating', 'number']]
    ,['size', ['set', 'file_size', 'number']]
    ,['genre', ['set', 'genre_id', 'number']]
    ,['language', ['set', 'language_id', 'number']]
    ,['submitted', ['set', 'submitted_date', 'date']]
    ,['ranked', ['set', 'ranked_date', 'date']]
    ,['updated', ['set', 'last_updated', 'date']]
    ,['title', ['set', 'title', 'text']]
    ,['artist', ['set', 'artist', 'text']]
    ,['creator', ['set', 'creator', 'text']]
    ,['tags', ['set', 'tags', 'text']]
    ,['tag', ['set', 'related_tags', 'tag']]
    ,['source', ['set', 'source', 'text']]
    ,['map', ['beatmap', 'id', 'number']]
    ,['stars', ['beatmap', 'difficulty_rating', 'number']]
    ,['ar', ['beatmap', 'ar', 'number']]
    ,['cs', ['beatmap', 'cs', 'number']]
    ,['od', ['beatmap', 'accuracy', 'number']]
    ,['hp', ['beatmap', 'drain', 'number']]
    ,['length', ['beatmap', 'total_length', 'number']]
    ,['drain', ['beatmap', 'hit_length', 'number']]
    ,['passes', ['beatmap', 'passcount', 'number']]
    ,['circles', ['beatmap', 'count_circles', 'number']]
    ,['sliders', ['beatmap', 'count_sliders', 'number']]
    ,['spinners', ['beatmap', 'count_spinners', 'number']]
    ,['combo', ['beatmap', 'max_combo', 'number']]
    ,['diff', ['beatmap', 'version', 'text']]
    ,['md5', ['beatmap', 'checksum', 'text']]
]);

const GENRES = new Map<string, number>([
    ['unspecified', 1]
    ,['videogame', 2]
    ,['anime', 3]
    ,['rock', 4]
    ,['pop', 5]
    ,['other', 6]
    ,['novelty', 7]
    ,['hiphop', 9]
    ,['electronic', 10]
    ,['metal', 11]
    ,['classical', 12]
    ,['folk', 13]
    ,['jazz', 14]
]);

const LANGUAGES = new Map<string, number>([
    ['unspecified', 1]
    ,['english', 2]
    ,['japanese', 3]
    ,['chinese', 4]
    ,['instrumental', 5]
    ,['korean', 6]
    ,['french', 7]
    ,['german', 8]
    ,['swedish', 9]
    ,['spanish', 10]
    ,['italian', 11]
    ,['russian', 12]
    ,['polish', 13]
    ,['other', 14]
]);


export interface SearchResponse {
    beatmapsets: BeatmapsetJson[];
}

function parseIntOrNull(value: unknown): number | null {
    const text = readQueryString(value);
    if (!text) {
        return null;
    }
    const number = parseInt(text, 10);
    if (isNaN(number)) {
        return null;
    }
    return number;
}

function splitList(value: unknown): string[] {
    const text = readQueryString(value);
    if (!text) {
        return [];
    }
    const items = [];
    for (const part of text.split(',')) {
        items.push(part.trim().toLowerCase());
    }
    return items;
}

function unquote(text: string): string {
    if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
        return text.slice(1, -1);
    }
    return text;
}

function parseBoolean(text: string): boolean | null {
    if (text === 'true') {
        return true;
    }
    if (text === 'false') {
        return false;
    }
    return null;
}

function parseDateRange(text: string): { start: Date; end: Date } | null {
    const match = text.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    if (match[2] === undefined) {
        return { start: new Date(Date.UTC(year, 0, 1)), end: new Date(Date.UTC(year + 1, 0, 1)) };
    }

    const month = Number(match[2]) - 1;
    if (match[3] === undefined) {
        return { start: new Date(Date.UTC(year, month, 1)), end: new Date(Date.UTC(year, month + 1, 1)) };
    }

    const day = Number(match[3]);
    return { start: new Date(Date.UTC(year, month, day)), end: new Date(Date.UTC(year, month, day + 1)) };
}

function dateConditions(column: string, operator: SearchOperator, text: string): SearchCondition[] {
    const range = parseDateRange(text);
    if (range === null) {
        return [];
    }

    if (operator === '=') {
        return [
            { column, operator: '>=', value: range.start },
            { column, operator: '<', value: range.end },
        ];
    }
    if (operator === '>') {
        return [{ column, operator: '>=', value: range.end }];
    }
    if (operator === '>=') {
        return [{ column, operator: '>=', value: range.start }];
    }
    if (operator === '<') {
        return [{ column, operator: '<', value: range.start }];
    }
    if (operator === '<=') {
        return [{ column, operator: '<', value: range.end }];
    }
    return [];
}

function numberValue(key: string, text: string): number | null {
    if (key === 'genre' && GENRES.has(text.toLowerCase())) {
        return GENRES.get(text.toLowerCase())!;
    }
    if (key === 'language' && LANGUAGES.has(text.toLowerCase())) {
        return LANGUAGES.get(text.toLowerCase())!;
    }

    const number = parseFloat(text);
    if (isNaN(number)) {
        return null;
    }
    if (key === 'size') {
        // MB
        return number * 1024 * 1024;
    }
    return number;
}

function keyConditions(key: string, operator: SearchOperator, valueText: string): SearchCondition[] {
    const searchKey = SEARCH_KEYS.get(key);
    if (!searchKey) {
        return [];
    }

    const column = searchKey[1];
    const type = searchKey[2];
    if (type === 'number') {
        const value = numberValue(key, valueText);
        if (value === null) {
            return [];
        }
        return [{ column, operator, value }];
    }
    if (type === 'date') {
        return dateConditions(column, operator, valueText);
    }
    if (operator !== '=' && operator !== '!=') {
        return [];
    }
    if (type === 'array') {
        return [{ column, operator, value: valueText.toUpperCase(), kind: 'array' }];
    }
    if (type === 'tag') {
        let tag: object = { name: valueText.toLowerCase() };
        if (/^\d+$/.test(valueText)) {
            tag = { id: Number(valueText) };
        }
        return [{ column, operator, value: JSON.stringify([tag]), kind: 'tag' }];
    }
    return [{ column, operator, value: valueText }];
}

export class SearchService {
    static async search(query: ParsedQs): Promise<SearchResponse> {
        const cacheKey = SearchService.buildCacheKey(query);
        const cached = await Cache.getJson<SearchResponse>(cacheKey);
        if (cached) {
            return cached;
        }

        const filters = SearchService.parseFilters(query);
        let rows = await BeatmapsetRepository.search(filters);
        if (rows.length === 0 && filters.words.length > 0 && filters.page === 1) {
            filters.fuzzy = true;
            rows = await BeatmapsetRepository.search(filters);
        }

        const beatmapsets = [];
        if (rows.length > 0) {
            const ids = [];
            for (const row of rows) {
                ids.push(row.id);
            }
            const beatmapRows = await BeatmapRepository.getByBeatmapsetIds(ids);

            const beatmapsBySet = new Map<string, BeatmapRow[]>();
            for (const beatmapRow of beatmapRows) {
                const setId = String(beatmapRow.beatmapset_id);
                if (!beatmapsBySet.has(setId)) {
                    beatmapsBySet.set(setId, []);
                }
                beatmapsBySet.get(setId)!.push(beatmapRow);
            }

            for (const row of rows) {
                const beatmaps = beatmapsBySet.get(String(row.id)) ?? [];
                beatmapsets.push(BeatmapsetView.render(row, beatmaps));
            }
        }

        const response = { beatmapsets };
        await Cache.setJson(cacheKey, response, Environment.env.REDIS_CACHE_TIME);
        return response;
    }

    // same params in any order share a cache key
    private static buildCacheKey(query: ParsedQs): string {
        const keys = Object.keys(query).sort();
        const parts = [];
        for (const key of keys) {
            parts.push(`${key}=${query[key]}`);
        }
        return `search:${parts.join('&')}`;
    }

    private static parseFilters(query: ParsedQs): SearchFilters {
        const statusList = splitList(query.status);
        const modeList = splitList(query.mode);
        const setConditions: SearchCondition[] = [];
        const beatmapConditions: SearchCondition[] = [];

        const setId = parseIntOrNull(query.id);
        if (setId !== null) {
            setConditions.push({ column: 'id', operator: '=', value: setId });
        }
        const mapId = parseIntOrNull(query.map_id);
        if (mapId !== null) {
            beatmapConditions.push({ column: 'id', operator: '=', value: mapId });
        }
        for (const [param, table, column, type] of BOOL_PARAMS) {
            const value = parseBoolean(readQueryString(query[param]) ?? '');
            if (value === null) {
                continue;
            }
            const condition: SearchCondition = { column, operator: '=', value };
            if (type === 'exists') {
                condition.kind = 'exists';
            }
            if (type === 'dmca') {
                condition.kind = 'dmca';
            }
            if (table === 'set') {
                setConditions.push(condition);
            } else {
                beatmapConditions.push(condition);
            }
        }

        const osuMode = parseIntOrNull(query.m);
        if (osuMode !== null && osuMode >= 0 && osuMode < OSU_MODES.length) {
            modeList.push(OSU_MODES[osuMode]);
        }

        const osuStatus = readQueryString(query.s);
        if (osuStatus === 'ranked') {
            statusList.push('ranked', 'approved');
        } else if (osuStatus !== undefined) {
            statusList.push(osuStatus);
        }

        const genre = parseIntOrNull(query.g);
        if (genre !== null) {
            setConditions.push({ column: 'genre_id', operator: '=', value: genre });
        }
        const language = parseIntOrNull(query.l);
        if (language !== null) {
            setConditions.push({ column: 'language_id', operator: '=', value: language });
        }

        const extras = (readQueryString(query.e) ?? '').split('.');
        if (extras.includes('video')) {
            setConditions.push({ column: 'video', operator: '=', value: true });
        }
        if (extras.includes('storyboard')) {
            setConditions.push({ column: 'storyboard', operator: '=', value: true });
        }

        const general = (readQueryString(query.c) ?? '').split('.');
        if (general.includes('spotlights')) {
            setConditions.push({ column: 'spotlight', operator: '=', value: true });
        }
        if (general.includes('featured_artists')) {
            setConditions.push({ column: 'track_id', operator: '=', value: true, kind: 'exists' });
        }

        // nsfw=true includes nsfw like osu!
        if (query.nsfw === 'false') {
            setConditions.push({ column: 'nsfw', operator: '=', value: false });
        }

        // downloaded=any turns this off
        if (query.downloaded === undefined) {
            setConditions.push({ column: 'downloaded', operator: '=', value: true });
        }

        const words = [];
        const q = readQueryString(query.q) ?? '';
        const tokens = q.match(/[^\s"]*"[^"]*"|\S+/g) ?? [];
        for (const token of tokens) {
            const match = token.match(/^([a-z][a-z0-9]*)(>=|<=|!=|>|<|=|:)(.+)$/i);
            if (!match) {
                words.push(unquote(token));
                continue;
            }

            const key = match[1].toLowerCase();
            let operator = match[2] as SearchOperator | ':';
            if (operator === ':') {
                operator = '=';
            }
            const valueText = unquote(match[3]);

            if (key === 'status' && operator === '=') {
                statusList.push(...splitList(valueText));
                continue;
            }
            if (key === 'mode' && operator === '=') {
                modeList.push(...splitList(valueText));
                continue;
            }

            const searchKey = SEARCH_KEYS.get(key);
            if (!searchKey) {
                words.push(unquote(token));
                continue;
            }

            const conditions = keyConditions(key, operator, valueText);
            if (conditions.length === 0) {
                words.push(unquote(token));
                continue;
            }
            if (searchKey[0] === 'set') {
                setConditions.push(...conditions);
            } else {
                beatmapConditions.push(...conditions);
            }
        }

        const statuses = [];
        for (const status of statusList) {
            if (VALID_STATUSES.includes(status)) {
                statuses.push(status);
            }
        }

        // fruits and catch are the same column
        const modeColumns = new Set<string>();
        const modes = [];
        for (const mode of modeList) {
            const column = MODE_COLUMNS.get(mode);
            if (!column) {
                continue;
            }
            modeColumns.add(column);
            if (mode === 'catch') {
                modes.push('fruits');
            } else {
                modes.push(mode);
            }
        }

        const sortParts = (readQueryString(query.sort) ?? '').split('_');
        const sort = sortParts[0];
        let order = readQueryString(query.order);
        if (sortParts.length === 2) {
            order = sortParts[1];
        }

        let sortColumn = 'ranked_date';
        if (SORT_COLUMNS.has(sort)) {
            sortColumn = SORT_COLUMNS.get(sort)!;
        }

        let sortDirection: 'ASC' | 'DESC' = 'DESC';
        if (order === 'asc') {
            sortDirection = 'ASC';
        }

        let page = parseIntOrNull(query.page) ?? 1;
        if (page < 1) {
            page = 1;
        }

        return {
            words,
            fuzzy: false,
            statuses,
            modeColumns: Array.from(modeColumns),
            modes,
            setConditions,
            beatmapConditions,
            sortColumn,
            sortDirection,
            page,
        };
    }
}