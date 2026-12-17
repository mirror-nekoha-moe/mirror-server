// pg gives BIGINT back as a string
export type DbNumber = number | string;

// beatmap-fetcher owns the schema
export interface BeatmapsetRow {
    [column: string]: any;
    id: DbNumber;
    downloaded: boolean | null;
    video: boolean | null;
    file_size: DbNumber | null;

    // TODO add to the table, download already checks them
    dmca?: boolean | null;
    missing_audio?: boolean | null;
}

export interface OszSizeRow {
    id: DbNumber;
    file_size: DbNumber | null;
}

export type SearchOperator = '=' | '!=' | '>' | '>=' | '<' | '<=';

export interface SearchCondition {
    column: string;
    operator: SearchOperator;
    value: number | string | boolean | Date;
    kind?: 'exists' | 'array' | 'dmca';
}

export interface SearchFilters {
    words: string[];
    fuzzy: boolean;
    statuses: string[];
    modeColumns: string[];
    setConditions: SearchCondition[];
    beatmapConditions: SearchCondition[];
    sortColumn: string;
    sortDirection: 'ASC' | 'DESC';
    page: number;
}