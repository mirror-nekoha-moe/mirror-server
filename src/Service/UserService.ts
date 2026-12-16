import { Environment } from '@Bootstrap/Environment';
import { UserRepository } from '@Repository/UserRepository';
import { OsuUser } from '@Service/OsuAuthService';

export class UserService {
    static async saveUser(user: OsuUser): Promise<void> {
        await UserRepository.saveUser({
            osu_uid: user.id,
            username: user.username,
            admin: user.id === Environment.env.ADMIN_OSU_UID,
        });
    }
}