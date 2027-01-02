import { Database } from '@Core/Database/Connection';
import { MirrorLogRow } from '@Model/MirrorLogModel';

export class MirrorLogRepository {
    static async getLatest(type: string, limit: number): Promise<MirrorLogRow[]> {
        const res = await Database.query<MirrorLogRow>(`
            SELECT id, type, message, created_at FROM public.mirror_log
            WHERE type = $1
            ORDER BY id DESC
            LIMIT $2
        `, [type, limit]);
        return res.rows;
    }
}