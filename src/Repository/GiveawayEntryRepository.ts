import { Database } from '@Core/Database/Connection';
import { GiveawayEntryRow } from '@Model/GiveawayEntryModel';

export class GiveawayEntryRepository {
    static async exists(osuUid: number): Promise<boolean> {
        const res = await Database.query(`
            SELECT 1
            FROM giveaway_entries
            WHERE osu_uid = $1
        `, [osuUid]);
        return res.rows.length > 0;
    }

    static async insertEntry(entry: GiveawayEntryRow): Promise<void> {
        await Database.query(`
            INSERT INTO giveaway_entries (osu_uid, username)
            VALUES ($1, $2)
            ON CONFLICT (osu_uid) DO NOTHING
        `, [entry.osu_uid, entry.username]);
    }
}