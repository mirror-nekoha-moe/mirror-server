import { Database } from '@Core/Database/Connection';

export class SchemaUpdater {
    static async initialize(): Promise<void> {
        await SchemaUpdater.createDownloadStats();
        await SchemaUpdater.createApiRequestStats();
        await SchemaUpdater.createApiKeys();
        console.log('Database tables are ready');
    }

    private static async createDownloadStats(): Promise<void> {
        await Database.query(`
            CREATE TABLE IF NOT EXISTS download_stats (
                day DATE PRIMARY KEY DEFAULT CURRENT_DATE,
                downloads BIGINT NOT NULL DEFAULT 0,
                bytes_sent BIGINT NOT NULL DEFAULT 0
            );
        `);
        console.log('download_stats table is ready');
    }

    private static async createApiRequestStats(): Promise<void> {
        await Database.query(`
            CREATE TABLE IF NOT EXISTS api_request_stats (
                day DATE PRIMARY KEY DEFAULT CURRENT_DATE,
                requests BIGINT NOT NULL DEFAULT 0,
                bytes_sent BIGINT NOT NULL DEFAULT 0
            );
        `);
        // table existed before bytes_sent was added
        await Database.query(`
            ALTER TABLE api_request_stats
            ADD COLUMN IF NOT EXISTS bytes_sent BIGINT NOT NULL DEFAULT 0;
        `);
        console.log('api_request_stats table is ready');
    }

    private static async createApiKeys(): Promise<void> {
        await Database.query(`
            CREATE TABLE IF NOT EXISTS api_keys (
                api_key TEXT
                ,discord_uid TEXT
                ,osu_uid BIGINT
            );
        `);
        console.log('api_keys table is ready');
    }
}