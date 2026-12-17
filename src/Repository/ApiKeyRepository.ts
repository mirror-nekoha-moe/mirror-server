import { Database } from '@Core/Database/Connection';
import { ApiKeyRow } from '@Model/ApiKeyModel';

export class ApiKeyRepository {
    static async getByOsuUid(osuUid: number): Promise<ApiKeyRow[]> {
        const res = await Database.query<ApiKeyRow>(`
            SELECT id, api_key, osu_uid, name
            FROM api_keys
            WHERE osu_uid = $1
            ORDER BY id ASC
        `, [osuUid]);
        return res.rows;
    }

    static async exists(apiKey: string): Promise<boolean> {
        const res = await Database.query(`
            SELECT 1
            FROM api_keys
            WHERE api_key = $1
        `, [apiKey]);
        return res.rows.length > 0;
    }

    static async insertKey(apiKey: Omit<ApiKeyRow, 'id'>): Promise<ApiKeyRow> {
        const res = await Database.query<ApiKeyRow>(`
            INSERT INTO api_keys (api_key, osu_uid, name)
            VALUES ($1, $2, $3)
            RETURNING id, api_key, osu_uid, name
        `, [apiKey.api_key, apiKey.osu_uid, apiKey.name]);
        return res.rows[0];
    }

    static async deleteKey(id: number, osuUid: number): Promise<void> {
        await Database.query(`
            DELETE FROM api_keys
            WHERE id = $1
                AND osu_uid = $2
        `, [id, osuUid]);
    }
}