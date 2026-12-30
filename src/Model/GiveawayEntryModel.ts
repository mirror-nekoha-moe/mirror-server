import { DbNumber } from '@Model/BeatmapsetModel';

export interface GiveawayEntryRow {
    osu_uid: DbNumber;
    username: string;
}