import { ApiRequestRepository } from '@Repository/ApiRequestRepository';
import { ApiRequestRow } from '@Model/ApiRequestModel';

const FLUSH_INTERVAL_MS = 5 * 1000;
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 90;
const MAX_PENDING_ROWS = 10000;
const INSERT_BATCH_SIZE = 1000;

export class ApiRequestLogService {
    private static pending: ApiRequestRow[] = [];
    private static droppedRows = 0;
    private static flushing = false;

    static add(row: ApiRequestRow): void {
        if (ApiRequestLogService.pending.length >= MAX_PENDING_ROWS) {
            ApiRequestLogService.droppedRows++;
            return;
        }
        ApiRequestLogService.pending.push(row);
    }

    static start(): void {
        setInterval(() => ApiRequestLogService.flush(), FLUSH_INTERVAL_MS);
    }

    static startCleanup(): void {
        ApiRequestLogService.cleanup();
        setInterval(() => ApiRequestLogService.cleanup(), CLEANUP_INTERVAL_MS);
    }

    private static async flush(): Promise<void> {
        if (ApiRequestLogService.flushing) {
            return;
        }

        if (ApiRequestLogService.droppedRows > 0) {
            console.error(`Dropped ${ApiRequestLogService.droppedRows} api_requests rows, too many requests`);
            ApiRequestLogService.droppedRows = 0;
        }

        const rows = ApiRequestLogService.pending;
        if (rows.length === 0) {
            return;
        }
        ApiRequestLogService.pending = [];
        ApiRequestLogService.flushing = true;

        try {
            for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
                const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
                await ApiRequestRepository.insertApiRequests(batch);
            }
        } catch (err) {
            console.error('Failed to write api_requests:', err);
        } finally {
            ApiRequestLogService.flushing = false;
        }
    }

    private static cleanup(): void {
        ApiRequestRepository.deleteOlderThan(RETENTION_DAYS)
            .catch((err) => console.error('Failed to clean up api_requests:', err));
    }
}