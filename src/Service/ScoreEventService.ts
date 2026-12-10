import cluster from 'cluster';
import { Cache } from '@Core/Cache/Cache';
import { SCORE_MESSAGE } from '@Core/Http/EventSocket';

const CHANNEL = 'scores';

export class ScoreEventService {

    private static counts = new Map<number, number>();

    static getCounts(): Map<number, number> {
        return ScoreEventService.counts;
    }

    static start(): void {
        Cache.subscribe(CHANNEL, (message) => {
            const scores: { ruleset_id: number }[] = JSON.parse(message);
            for (const score of scores) {
                const count = ScoreEventService.counts.get(score.ruleset_id) ?? 0;
                ScoreEventService.counts.set(score.ruleset_id, count + 1);
            }

            for (const worker of Object.values(cluster.workers ?? {})) {
                worker?.send({ type: SCORE_MESSAGE, data: message });
            }
        });
    }
}