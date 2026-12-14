import { randomBytes } from 'crypto';
import { Cache } from '@Core/Cache/Cache';
import { OsuUser } from '@Service/OsuAuthService';

export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

function sessionKey(token: string): string {
    return `session:${token}`;
}

export class SessionService {
    static async create(user: OsuUser): Promise<string> {
        const token = randomBytes(32).toString('hex');
        await Cache.setJson(sessionKey(token), user, SESSION_TTL_SECONDS);
        return token;
    }

    static async getUser(token: string): Promise<OsuUser | null> {
        return Cache.getJson<OsuUser>(sessionKey(token));
    }

    static async remove(token: string): Promise<void> {
        await Cache.remove(sessionKey(token));
    }
}