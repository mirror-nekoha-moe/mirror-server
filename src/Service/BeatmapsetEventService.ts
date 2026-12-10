import cluster from 'cluster';
import { Cache } from '@Core/Cache/Cache';
import { EVENT_MESSAGE } from '@Core/Http/EventSocket';
import { BeatmapsetRepository } from '@Repository/BeatmapsetRepository';
import { BeatmapRepository } from '@Repository/BeatmapRepository';
import { BeatmapRow } from '@Model/BeatmapModel';
import { BeatmapsetEventView } from '@View/BeatmapsetEventView';
import { BeatmapsetService } from '@Service/BeatmapsetService';
import { BeatmapService } from '@Service/BeatmapService';
import { StorageService } from '@Service/StorageService';
import { OszService } from '@Service/OszService';

const CHANNEL = 'beatmapset_events';

export class BeatmapsetEventService {
    static start(): void {
        Cache.subscribe(CHANNEL, (message) => {
            BeatmapsetEventService.handleMessage(message)
                .catch((err) => console.error('Failed to send beatmapset event:', err));
        });
    }

    private static async handleMessage(message: string): Promise<void> {
        const payload = JSON.parse(message);
        const beatmapsetId: number | null = payload.beatmapset_id;

        let row = null;
        let beatmapRows: BeatmapRow[] = [];
        if (beatmapsetId) {
            row = await BeatmapsetRepository.getById(beatmapsetId);
            if (row) {
                beatmapRows = await BeatmapRepository.getByBeatmapsetId(beatmapsetId);
            }
        }

        const json = BeatmapsetEventView.render(payload.source, payload.type, payload.event, row, beatmapRows);
        const data = JSON.stringify(json);

        let isBeatmapset = payload.type.startsWith('beatmapset');
        if (payload.source === 'beatmapset_events') {
            isBeatmapset = true;
        }

        for (const worker of Object.values(cluster.workers ?? {})) {
            worker?.send({ type: EVENT_MESSAGE, data, isBeatmapset });
        }

        if (beatmapsetId && row && json.beatmapset) {
            await BeatmapsetService.setCachedBeatmapset(beatmapsetId, json.beatmapset);
            await BeatmapService.setCachedBeatmaps(beatmapRows, row);
        }

        if (beatmapsetId && payload.type === 'beatmapsetUpdate') {
            await BeatmapsetEventService.cacheOsuFiles(beatmapsetId);
        }
    }

    private static async cacheOsuFiles(beatmapsetId: number): Promise<void> {
        const osz = await StorageService.findOsz(beatmapsetId);
        if (osz.status !== 'found') {
            return;
        }
        const osuFiles = await OszService.readOsuFiles(osz.filePath);
        await OszService.cacheOsuFiles(osuFiles);
    }
}