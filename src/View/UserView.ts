import { OsuUser } from '@Service/OsuAuthService';
import { ApiKeyRow } from '@Model/ApiKeyModel';
import { ApiKeyView } from '@View/ApiKeyView';

export class UserView {
    static render(user: OsuUser, apiKeyRows: ApiKeyRow[], giveawayEntered: boolean, admin: boolean) {
        const apiKeys = [];
        for (const row of apiKeyRows) {
            apiKeys.push(ApiKeyView.render(row));
        }

        return {
            id: user.id,
            username: user.username,
            avatar_url: user.avatar_url,
            api_keys: apiKeys,
            giveaway_entered: giveawayEntered,
            admin: admin,
        };
    }
}