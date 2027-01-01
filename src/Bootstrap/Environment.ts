import path from 'path';
import dotenv from 'dotenv';

const REQUIRED_VARS = [
    'DOMAIN',

    // osu! OAuth
    'OSU_API_CLIENT_ID',
    'OSU_API_CLIENT_SECRET',

    // PostgreSQL
    'PG_HOSTNAME',
    'PG_USERNAME',
    'PG_PASSWORD',
    'PG_DATABASE',

    // Table Names
    'TABLE_BEATMAPSET',
    'TABLE_BEATMAP',
    'TABLE_STATS',
    'TABLE_ARCHIVE',
    'TABLE_COLLECTION',

    // Redis
    'REDIS_HOST',
    'REDIS_PORT',
    'REDIS_CACHE_TIME',
    'REDIS_CACHE_TIME_LONG',
    'REDIS_CACHE_TIME_SHORT',
    'REDIS_CACHE_TIME_OSU',

    // Settings
    'STORAGE_DIR',
    'ARCHIVE_DIR',
    'COLLECTION_DIR',
    'MEDIA_DIR',
    'LOG_DIR',
    'PORT',
    'METRICS_PORT',
];

export interface EnvType {
    OSU_API_CLIENT_ID: string;
    OSU_API_CLIENT_SECRET: string;

    PG_HOSTNAME: string;
    PG_USERNAME: string;
    PG_PASSWORD: string;
    PG_DATABASE: string;
    PG_MAX_CONN: number;
    PG_CONN_TIMEOUT: number;
    PG_IDLE_TIMEOUT: number;
    PG_STATEMENT_TIMEOUT: number;

    TABLE_BEATMAPSET: string;
    TABLE_BEATMAP: string;
    TABLE_STATS: string;
    TABLE_ARCHIVE: string;
    TABLE_COLLECTION: string;

    REDIS_HOST: string;
    REDIS_PORT: number;
    REDIS_CACHE_TIME: number;
    REDIS_CACHE_TIME_LONG: number;
    REDIS_CACHE_TIME_SHORT: number;
    REDIS_CACHE_TIME_OSU: number;

    STORAGE_DIR: string;
    ARCHIVE_DIR: string;
    COLLECTION_DIR: string;
    MEDIA_DIR: string;
    LOG_DIR: string;
    STREAM_CHUNK_SIZE_KB: number;
    PREVIEW_SECONDS: number;
    PORT: number;
    METRICS_PORT: number;
    DOMAIN: string;
    ADMIN_OSU_UID: number;

    QBIT_URL: string;
    QBIT_USERNAME: string;
    QBIT_PASSWORD: string;

    DB_QUERY_CONCURRENCY: number;
    DB_QUEUE_LIMIT: number;
}

function readString(name: string): string {
    return process.env[name] ?? '';
}

function readNumber(name: string, fallback: number): number {
    const value = parseInt(process.env[name] ?? '', 10);
    if (isNaN(value)) {
        return fallback;
    }
    return value;
}

export class Environment {
    public static env: EnvType;

    public static initialize(): void {
        dotenv.config({ path: path.resolve(__dirname, '../.env') });

        let missingEnv = 0;
        for (const varName of REQUIRED_VARS) {
            const value = process.env[varName];
            if (!value || value.trim() === '') {
                console.error(`Environment variable "${varName}" is missing or empty.`);
                missingEnv++;
            }
        }
        if (missingEnv > 0) {
            process.exit(1);
        }

        Environment.env = {
            OSU_API_CLIENT_ID: readString('OSU_API_CLIENT_ID'),
            OSU_API_CLIENT_SECRET: readString('OSU_API_CLIENT_SECRET'),

            PG_HOSTNAME: readString('PG_HOSTNAME'),
            PG_USERNAME: readString('PG_USERNAME'),
            PG_PASSWORD: readString('PG_PASSWORD'),
            PG_DATABASE: readString('PG_DATABASE'),
            PG_MAX_CONN: readNumber('PG_MAX_CONN', 16),
            PG_CONN_TIMEOUT: readNumber('PG_CONN_TIMEOUT', 30000),
            PG_IDLE_TIMEOUT: readNumber('PG_IDLE_TIMEOUT', 30000),
            PG_STATEMENT_TIMEOUT: readNumber('PG_STATEMENT_TIMEOUT', 30000),

            TABLE_BEATMAPSET: readString('TABLE_BEATMAPSET'),
            TABLE_BEATMAP: readString('TABLE_BEATMAP'),
            TABLE_STATS: readString('TABLE_STATS'),
            TABLE_ARCHIVE: readString('TABLE_ARCHIVE'),
            TABLE_COLLECTION: readString('TABLE_COLLECTION'),

            REDIS_HOST: readString('REDIS_HOST'),
            REDIS_PORT: readNumber('REDIS_PORT', 6379),
            REDIS_CACHE_TIME: readNumber('REDIS_CACHE_TIME', 10800),
            REDIS_CACHE_TIME_LONG: readNumber('REDIS_CACHE_TIME_LONG', 172800),
            REDIS_CACHE_TIME_SHORT: readNumber('REDIS_CACHE_TIME_SHORT', 300),
            REDIS_CACHE_TIME_OSU: readNumber('REDIS_CACHE_TIME_OSU', 604800),

            STORAGE_DIR: readString('STORAGE_DIR'),
            ARCHIVE_DIR: readString('ARCHIVE_DIR'),
            COLLECTION_DIR: readString('COLLECTION_DIR'),
            MEDIA_DIR: readString('MEDIA_DIR'),
            LOG_DIR: readString('LOG_DIR'),
            STREAM_CHUNK_SIZE_KB: readNumber('STREAM_CHUNK_SIZE_KB', 4096),
            PREVIEW_SECONDS: readNumber('PREVIEW_SECONDS', 30),
            PORT: readNumber('PORT', 30727),
            METRICS_PORT: readNumber('METRICS_PORT', 30728),
            DOMAIN: readString('DOMAIN'),
            ADMIN_OSU_UID: readNumber('ADMIN_OSU_UID', 0),

            QBIT_URL: readString('QBIT_URL'),
            QBIT_USERNAME: readString('QBIT_USERNAME'),
            QBIT_PASSWORD: readString('QBIT_PASSWORD'),

            DB_QUERY_CONCURRENCY: readNumber('DB_QUERY_CONCURRENCY', 16),
            DB_QUEUE_LIMIT: readNumber('DB_QUEUE_LIMIT', 5000),
        };
    }
}