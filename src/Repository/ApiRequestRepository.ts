import { Database } from '@Core/Database/Connection';
import { ApiRequestRow } from '@Model/ApiRequestModel';

export class ApiRequestRepository {
    static async insertApiRequests(rows: ApiRequestRow[]): Promise<void> {
        const values: unknown[] = [];
        const placeholders = [];
        for (const row of rows) {
            const rowValues = [
                row.created_at,
                row.ip,
                row.method,
                row.route,
                row.path,
                JSON.stringify(row.params),
                JSON.stringify(row.query),
                row.status,
                row.latency_ms,
                row.duration_ms,
                row.bytes,
                row.user_agent,
                row.referer
            ];

            const numbers = [];
            for (const value of rowValues) {
                values.push(value);
                numbers.push(`$${values.length}`);
            }
            placeholders.push(`(${numbers.join(',')})`);
        }

        await Database.query(`
            INSERT INTO public.api_requests (
                created_at,
                ip,
                method,
                route,
                path,
                params,
                query,
                status,
                latency_ms,
                duration_ms,
                bytes,
                user_agent,
                referer
            ) VALUES ${placeholders.join(',')}
        `, values);
    }

    static async deleteOlderThan(days: number): Promise<void> {
        await Database.query(
            `DELETE FROM public.api_requests WHERE created_at < NOW() - ($1 || ' days')::interval`,
            [days]
        );
    }
}