import { Database } from '@Core/Database/Connection';
import { Environment } from '@Bootstrap/Environment';
import { BeatmapsetRow, OszSizeRow, SearchCondition, SearchFilters } from '@Model/BeatmapsetModel';

const SEARCH_PAGE_SIZE = 100;
const TEXT_SEARCH_COLUMNS = ['title', 'artist', 'title_unicode', 'artist_unicode', 'creator', 'tags', 'source'];
const FUZZY_SEARCH_COLUMNS = ['title', 'artist', 'title_unicode', 'artist_unicode', 'creator', 'source'];

function conditionSql(column: string, condition: SearchCondition, addParam: (value: unknown) => string): string {
    const value = condition.value;

    if (typeof value === 'boolean') {
        let wanted = value;
        if (condition.operator === '!=') {
            wanted = !value;
        }
        if (condition.kind === 'exists') {
            if (wanted) {
                return `${column} IS NOT NULL`;
            }
            return `${column} IS NULL`;
        }
        if (condition.kind === 'dmca') {
            if (wanted) {
                return `${column} ILIKE '%gist.github%'`;
            }
            return `(${column} ILIKE '%gist.github%') IS NOT TRUE`;
        }
        if (wanted) {
            return `${column} IS TRUE`;
        }
        return `${column} IS NOT TRUE`;
    }

    if (condition.kind === 'array') {
        const placeholder = addParam(value);
        if (condition.operator === '!=') {
            return `(${column} ? ${placeholder}) IS NOT TRUE`;
        }
        return `${column} ? ${placeholder}`;
    }

    if (condition.kind === 'tag') {
        const placeholder = addParam(value);
        if (condition.operator === '!=') {
            return `(${column} @> ${placeholder}::jsonb) IS NOT TRUE`;
        }
        return `${column} @> ${placeholder}::jsonb`;
    }

    if (typeof value === 'string') {
        const placeholder = addParam(`%${value}%`);
        if (condition.operator === '!=') {
            return `${column} NOT ILIKE ${placeholder}`;
        }
        return `${column} ILIKE ${placeholder}`;
    }

    return `${column} ${condition.operator} ${addParam(value)}`;
}

export class BeatmapsetRepository {
    static async getById(id: number): Promise<BeatmapsetRow | null> {
        const res = await Database.query<BeatmapsetRow>(
            `SELECT * FROM ${Environment.env.TABLE_BEATMAPSET} WHERE id = $1`,
            [id]
        );
        return res.rows[0] ?? null;
    }

    static async getByIds(ids: number[]): Promise<BeatmapsetRow[]> {
        const res = await Database.query<BeatmapsetRow>(
            `SELECT * FROM ${Environment.env.TABLE_BEATMAPSET} WHERE id = ANY($1)`,
            [ids]
        );
        return res.rows;
    }

    static async getOszSize(id: number): Promise<OszSizeRow | null> {
        const res = await Database.query<OszSizeRow>(
            `SELECT id, file_size FROM ${Environment.env.TABLE_BEATMAPSET} WHERE id = $1`,
            [id]
        );
        return res.rows[0] ?? null;
    }

    static async getAllOszSizes(): Promise<OszSizeRow[]> {
        const res = await Database.query<OszSizeRow>(
            `SELECT id, file_size FROM ${Environment.env.TABLE_BEATMAPSET}`
        );
        return res.rows;
    }

    static async search(filters: SearchFilters): Promise<BeatmapsetRow[]> {
        const beatmapsetTable = Environment.env.TABLE_BEATMAPSET;
        const beatmapTable = Environment.env.TABLE_BEATMAP;

        const where = [];
        const values: unknown[] = [];

        const addParam = (value: unknown): string => {
            values.push(value);
            return `$${values.length}`;
        };

        const similarities = [];
        for (const word of filters.words) {
            const textClauses = [];
            const likePlaceholder = addParam(`%${word}%`);
            for (const column of TEXT_SEARCH_COLUMNS) {
                textClauses.push(`${column} ILIKE ${likePlaceholder}`);
            }
            if (filters.fuzzy) {
                const wordPlaceholder = addParam(word);
                const columnSimilarities = [];
                for (const column of FUZZY_SEARCH_COLUMNS) {
                    textClauses.push(`${wordPlaceholder} <% ${column}`);
                    columnSimilarities.push(`word_similarity(${wordPlaceholder}, ${column})`);
                }
                similarities.push(`GREATEST(${columnSimilarities.join(', ')})`);
            }
            where.push(`(${textClauses.join(' OR ')})`);
        }

        if (filters.statuses.length > 0) {
            where.push(`status = ANY(${addParam(filters.statuses)})`);
        }

        if (filters.modeColumns.length > 0) {
            const modeClauses = [];
            for (const column of filters.modeColumns) {
                modeClauses.push(`${column} > 0`);
            }
            where.push(`(${modeClauses.join(' OR ')})`);
        }

        for (const condition of filters.setConditions) {
            where.push(conditionSql(condition.column, condition, addParam));
        }

        // all difficulty filters have to hit the same beatmap
        const beatmapFilters = [];
        for (const condition of filters.beatmapConditions) {
            beatmapFilters.push(conditionSql(`bm.${condition.column}`, condition, addParam));
        }
        if (beatmapFilters.length > 0) {
            where.push(`EXISTS (
                SELECT 1 FROM ${beatmapTable} bm
                WHERE bm.beatmapset_id = ${beatmapsetTable}.id AND ${beatmapFilters.join(' AND ')}
            )`);
        }

        let whereSql = '';
        if (where.length > 0) {
            whereSql = `WHERE ${where.join(' AND ')}`;
        }

        // pkey cant do DESC NULLS LAST and id is never null anyway
        let nullsOrder = 'NULLS LAST';
        if (filters.sortColumn === 'id') {
            nullsOrder = '';
        }

        let sortSql = filters.sortColumn;
        if (filters.sortColumn === 'difficulty') {
            // min for asc and max for desc like osu!
            let aggregate = 'MAX';
            if (filters.sortDirection === 'ASC') {
                aggregate = 'MIN';
            }
            let modeSql = '';
            if (filters.modes.length > 0) {
                modeSql = `AND bm.mode = ANY(${addParam(filters.modes)})`;
            }
            sortSql = `(
                SELECT ${aggregate}(bm.difficulty_rating) FROM ${beatmapTable} bm
                WHERE bm.beatmapset_id = ${beatmapsetTable}.id AND bm.convert IS NOT TRUE ${modeSql}
            )`;
        }

        let orderSql = `${sortSql} ${filters.sortDirection} ${nullsOrder}`;
        if (filters.fuzzy) {
            orderSql = `${similarities.join(' + ')} DESC, ${orderSql}`;
        }

        const offset = (filters.page - 1) * SEARCH_PAGE_SIZE;
        const query = `
            SELECT * FROM ${beatmapsetTable}
            ${whereSql}
            ORDER BY ${orderSql}
            LIMIT ${SEARCH_PAGE_SIZE} OFFSET ${offset}
        `;

        const res = await Database.query<BeatmapsetRow>(query, values);
        return res.rows;
    }
}