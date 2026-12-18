import { DbNumber } from '@Model/BeatmapsetModel';

export interface BeatmapRow {
    [column: string]: any;
    id: DbNumber;
    beatmapset_id: DbNumber;
    checksum: string | null;
}