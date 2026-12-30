import { GiveawayEntryRepository } from '@Repository/GiveawayEntryRepository';
import { OsuUser } from '@Service/OsuAuthService';

export class GiveawayService {
    static async isEntered(osuUid: number): Promise<boolean> {
        return GiveawayEntryRepository.exists(osuUid);
    }

    static async enter(user: OsuUser): Promise<void> {
        await GiveawayEntryRepository.insertEntry({
            osu_uid: user.id,
            username: user.username,
        });
    }
}