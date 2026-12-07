import { StatsRow, DataServedRow } from '@Model/StatsModel';
import { toNum } from '@View/Format';

function line(name: string, value: number | null): string {
    if (value === null) {
        return '';
    }
    return `mirror_${name} ${value}\n`;
}

export class MetricsView {
    static render(stats: StatsRow | null, dataServed: DataServedRow): string {
        let text = '';

        if (stats) {
            for (const [column, value] of Object.entries(stats)) {
                text += line(column, toNum(value));
            }
        }

        text += line('download_bytes_total', toNum(dataServed.download_bytes));
        text += line('api_bytes_total', toNum(dataServed.api_bytes));
        return text;
    }
}