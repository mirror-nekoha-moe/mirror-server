import { Database } from '@Core/Database/Connection';
import { UserRow } from '@Model/UserModel';

export class UserRepository {
    static async saveUser(user: Omit<UserRow, 'created_at'>): Promise<void> {
        await Database.query(`
            INSERT INTO users (osu_uid, username, admin)
            VALUES ($1, $2, $3)
            ON CONFLICT (osu_uid) DO UPDATE
                SET username = EXCLUDED.username,
                    admin = users.admin OR EXCLUDED.admin
        `, [user.osu_uid, user.username, user.admin]);
    }
}