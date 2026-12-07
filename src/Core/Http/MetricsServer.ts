import express from 'express';
import { Environment } from '@Bootstrap/Environment';
import { handle } from '@Core/Http/Http';
import { MetricsController } from '@Controller/MetricsController';

// prometheus only
export class MetricsServer {
    static start(): void {
        const app = express();

        app.get('/metrics', handle(MetricsController.getMetrics, 'Failed to collect metrics'));

        app.listen(Environment.env.METRICS_PORT, () => {
            console.log(`Metrics server listening on port ${Environment.env.METRICS_PORT}`);
        });
    }
}