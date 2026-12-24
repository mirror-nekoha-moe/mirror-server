import { Database } from '@Core/Database/Connection';
import { UserTagRow } from '@Model/UserTagModel';

export class UserTagRepository {
    static async getAll(): Promise<UserTagRow[]> {
        const res = await Database.query<UserTagRow>(
            `SELECT id, name, ruleset_id, description FROM public.user_tags ORDER BY id ASC`
        );
        return res.rows;
    }
}