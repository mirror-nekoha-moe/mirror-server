export interface ApiRequestRow {
    created_at: Date;
    ip: string;
    method: string;
    route: string | null;
    path: string;
    params: object;
    query: object;
    status: number;
    latency_ms: number;
    duration_ms: number;
    bytes: number;
    user_agent: string | null;
    referer: string | null;
}