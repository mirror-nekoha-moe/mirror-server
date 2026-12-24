import { Cache } from '@Core/Cache/Cache';
import { Environment } from '@Bootstrap/Environment';
import { UserTagRepository } from '@Repository/UserTagRepository';
import { UserTagView, UserTagJson } from '@View/UserTagView';

export class UserTagService {
    static async getUserTags(): Promise<UserTagJson[]> {
        const cacheKey = 'user-tags';
        const cached = await Cache.getJson<UserTagJson[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const rows = await UserTagRepository.getAll();
        const userTags = [];
        for (const row of rows) {
            userTags.push(UserTagView.render(row));
        }

        await Cache.setJson(cacheKey, userTags, Environment.env.REDIS_CACHE_TIME_LONG);
        return userTags;
    }
}