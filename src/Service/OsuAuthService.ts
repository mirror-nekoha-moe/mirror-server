import { Environment } from '@Bootstrap/Environment';

const OSU_URL = 'https://osu.ppy.sh';

export interface OsuUser {
    id: number;
    username: string;
    avatar_url: string;
}

function redirectUri(): string {
    return `https://${Environment.env.DOMAIN}/api/auth/callback`;
}

export class OsuAuthService {
    static getLoginUrl(state: string): string {
        const params = new URLSearchParams({
            client_id: Environment.env.OSU_API_CLIENT_ID,
            redirect_uri: redirectUri(),
            response_type: 'code',
            scope: 'identify',
            state: state,
        });
        return `${OSU_URL}/oauth/authorize?${params}`;
    }

    static async getUser(code: string): Promise<OsuUser> {
        const accessToken = await OsuAuthService.getAccessToken(code);
        const res = await fetch(`${OSU_URL}/api/v2/me`, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) {
            throw new Error(`osu! user request failed with status ${res.status}`);
        }

        const user = await res.json() as OsuUser;
        return {
            id: user.id,
            username: user.username,
            avatar_url: user.avatar_url,
        };
    }

    private static async getAccessToken(code: string): Promise<string> {
        const res = await fetch(`${OSU_URL}/oauth/token`, {
            method: 'POST',
            body: new URLSearchParams({
                client_id: Environment.env.OSU_API_CLIENT_ID,
                client_secret: Environment.env.OSU_API_CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: redirectUri(),
            }),
        });
        if (!res.ok) {
            throw new Error(`osu! token request failed with status ${res.status}`);
        }

        const token = await res.json() as { access_token: string };
        return token.access_token;
    }
}