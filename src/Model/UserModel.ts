import { DbNumber } from '@Model/BeatmapsetModel';

export interface UserRow {
    osu_uid: DbNumber;
    username: string;
    admin: boolean;
    created_at: Date;
}