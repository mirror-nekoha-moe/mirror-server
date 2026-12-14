import { DbNumber } from '@Model/BeatmapsetModel';

export interface ApiKeyRow {
    id: number;
    api_key: string;
    osu_uid: DbNumber;
    name: string;
}