import { BeatmapsetRow } from '@Model/BeatmapsetModel';
import { toNum } from '@View/Format';

function renderSet(row: BeatmapsetRow | null) {
    if (!row) {
        return null;
    }
    return {
        id: toNum(row.id),
        artist: row.artist,
        title: row.title,
        creator: row.creator,
        status: row.status,
        ranked_date: row.ranked_date,
        last_updated: row.last_updated,
        downloaded: row.downloaded === true,
    };
}

export class StatusView {
    static render(latestRanked: BeatmapsetRow | null, latestDownloaded: BeatmapsetRow | null) {
        return {
            latest_ranked: renderSet(latestRanked),
            latest_downloaded: renderSet(latestDownloaded),
        };
    }
}

export type StatusJson = ReturnType<typeof StatusView.render>;