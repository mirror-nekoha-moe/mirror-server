import { randomBytes } from 'crypto';
import { ApiKeyRepository } from '@Repository/ApiKeyRepository';
import { ApiKeyRow } from '@Model/ApiKeyModel';

export const MAX_API_KEYS = 5;

export class ApiKeyService {
    static async getKeys(osuUid: number): Promise<ApiKeyRow[]> {
        return ApiKeyRepository.getByOsuUid(osuUid);
    }

    static async isValid(apiKey: string | undefined): Promise<boolean> {
        if (!apiKey) {
            return false;
        }
        return ApiKeyRepository.exists(apiKey);
    }

    static async generateKey(osuUid: number, name: string): Promise<ApiKeyRow | null> {
        const apiKeys = await ApiKeyRepository.getByOsuUid(osuUid);
        if (apiKeys.length >= MAX_API_KEYS) {
            return null;
        }

        return ApiKeyRepository.insertKey({
            api_key: randomBytes(32).toString('hex'),
            osu_uid: osuUid,
            name: name,
        });
    }

    static async deleteKey(id: number, osuUid: number): Promise<void> {
        await ApiKeyRepository.deleteKey(id, osuUid);
    }
}