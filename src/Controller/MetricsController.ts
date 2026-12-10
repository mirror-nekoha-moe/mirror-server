import { Request, Response } from 'express';
import { StatsRepository } from '@Repository/StatsRepository';
import { MetricsView } from '@View/MetricsView';
import { ScoreEventService } from '@Service/ScoreEventService';

export class MetricsController {
    // skip StatsService
    static async getMetrics(req: Request, res: Response): Promise<void> {
        const stats = await StatsRepository.getStats();
        const dataServed = await StatsRepository.getTotalDataServed();

        res.type('text/plain; version=0.0.4');
        res.send(MetricsView.render(stats, dataServed, ScoreEventService.getCounts()));
    }
}