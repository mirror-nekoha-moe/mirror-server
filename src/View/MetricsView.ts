import { StatsRow, DataServedRow } from '@Model/StatsModel';
import { toNum } from '@View/Format';
import { SCORE_MODES } from '@Core/Http/EventSocket';

function line(name: string, value: number | null): string {
    if (value === null) {
        return '';
    }
    return `mirror_${name} ${value}\n`;
}

export class MetricsView {
    static render(stats: StatsRow | null, dataServed: DataServedRow, scoreCounts: Map<number, number>): string {
        let text = '';

        if (stats) {
            for (const [column, value] of Object.entries(stats)) {
                text += line(column, toNum(value));
            }
        }

        text += line('download_bytes_total', toNum(dataServed.download_bytes));
        text += line('api_bytes_total', toNum(dataServed.api_bytes));

        for (const [mode, rulesetId] of SCORE_MODES) {
            const count = scoreCounts.get(rulesetId) ?? 0;
            text += `mirror_scores_total{mode="${mode}"} ${count}\n`;
        }
        return text;
    }
}