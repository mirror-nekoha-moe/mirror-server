import { Cache } from '@Core/Cache/Cache';
import { Environment } from '@Bootstrap/Environment';
import { CollectionRepository } from '@Repository/CollectionRepository';
import { CollectionView, CollectionJson } from '@View/CollectionView';

export class CollectionService {
    static async getCollections(): Promise<CollectionJson[]> {
        const cacheKey = 'collections';
        const cached = await Cache.getJson<CollectionJson[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const rows = await CollectionRepository.getAll();
        const collections = [];
        for (const row of rows) {
            collections.push(CollectionView.render(row));
        }

        await Cache.setJson(cacheKey, collections, Environment.env.REDIS_CACHE_TIME_SHORT);
        return collections;
    }
}