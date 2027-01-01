import { Database } from '@Core/Database/Connection';
import { Environment } from '@Bootstrap/Environment';
import { CollectionRow } from '@Model/CollectionModel';

export class CollectionRepository {
    static async getAll(): Promise<CollectionRow[]> {
        const res = await Database.query<CollectionRow>(`
            SELECT year, beatmap_count, beatmapset_count, updated_at
            FROM ${Environment.env.TABLE_COLLECTION}
            ORDER BY year DESC
        `);
        return res.rows;
    }
}