import { randomBytes } from 'crypto';
import { CookieOptions, Request, Response } from 'express';
import { Environment } from '@Bootstrap/Environment';
import { parseId, readCookie, readQueryString, sendError } from '@Core/Http/Http';
import { ApiKeyService, MAX_API_KEYS } from '@Service/ApiKeyService';
import { GiveawayService } from '@Service/GiveawayService';
import { OsuAuthService, OsuUser } from '@Service/OsuAuthService';
import { SessionService, SESSION_TTL_SECONDS } from '@Service/SessionService';
import { UserService } from '@Service/UserService';
import { ApiKeyView } from '@View/ApiKeyView';
import { UserView } from '@View/UserView';

const SESSION_COOKIE = 'session';
const STATE_COOKIE = 'oauth_state';
const STATE_TTL_MS = 10 * 60 * 1000;
const ACCOUNT_PAGE = '/account';
const MAX_KEY_NAME_LENGTH = 50;

const COOKIE_OPTIONS: CookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
};

export async function getSessionUser(req: Request): Promise<OsuUser | null> {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token) {
        return null;
    }
    return SessionService.getUser(token);
}

export class AuthController {
    static async login(req: Request, res: Response): Promise<void> {
        const state = randomBytes(16).toString('hex');
        res.cookie(STATE_COOKIE, state, { ...COOKIE_OPTIONS, maxAge: STATE_TTL_MS });
        res.redirect(OsuAuthService.getLoginUrl(state));
    }

    static async callback(req: Request, res: Response): Promise<void> {
        // cancelled on the osu! page
        if (req.query.error) {
            res.redirect(ACCOUNT_PAGE);
            return;
        }

        const code = readQueryString(req.query.code);
        const state = readQueryString(req.query.state);
        if (!code || !state || state !== readCookie(req, STATE_COOKIE)) {
            sendError(res, 400, 'Invalid login, please try again');
            return;
        }

        const user = await OsuAuthService.getUser(code);
        await UserService.saveUser(user);
        const token = await SessionService.create(user);

        res.clearCookie(STATE_COOKIE, COOKIE_OPTIONS);
        res.cookie(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_TTL_SECONDS * 1000 });
        res.redirect(ACCOUNT_PAGE);
    }

    static async logout(req: Request, res: Response): Promise<void> {
        const token = readCookie(req, SESSION_COOKIE);
        if (token) {
            await SessionService.remove(token);
        }
        res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
        res.status(204).end();
    }

    static async getMe(req: Request, res: Response): Promise<void> {
        res.setHeader('Cache-Control', 'no-store');

        const user = await getSessionUser(req);
        if (!user) {
            sendError(res, 401, 'Not logged in');
            return;
        }

        const apiKeys = await ApiKeyService.getKeys(user.id);
        const giveawayEntered = await GiveawayService.isEntered(user.id);
        res.json(UserView.render(user, apiKeys, giveawayEntered, user.id === Environment.env.ADMIN_OSU_UID));
    }

    static async enterGiveaway(req: Request, res: Response): Promise<void> {
        const user = await getSessionUser(req);
        if (!user) {
            sendError(res, 401, 'Not logged in');
            return;
        }

        await GiveawayService.enter(user);
        res.status(204).end();
    }

    static async generateApiKey(req: Request, res: Response): Promise<void> {
        const user = await getSessionUser(req);
        if (!user) {
            sendError(res, 401, 'Not logged in');
            return;
        }

        const name = String(req.body.name ?? '').trim();
        if (name === '' || name.length > MAX_KEY_NAME_LENGTH) {
            sendError(res, 400, `Name must be 1 to ${MAX_KEY_NAME_LENGTH} characters long`);
            return;
        }

        const apiKey = await ApiKeyService.generateKey(user.id, name);
        if (!apiKey) {
            sendError(res, 400, `You can only have ${MAX_API_KEYS} API keys`);
            return;
        }
        res.json(ApiKeyView.render(apiKey));
    }

    static async deleteApiKey(req: Request, res: Response): Promise<void> {
        const user = await getSessionUser(req);
        if (!user) {
            sendError(res, 401, 'Not logged in');
            return;
        }

        const id = parseId(req.params.id);
        if (id === null) {
            sendError(res, 400, 'Invalid API key ID');
            return;
        }

        await ApiKeyService.deleteKey(id, user.id);
        res.status(204).end();
    }
}