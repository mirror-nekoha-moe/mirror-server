CREATE TABLE IF NOT EXISTS public.api_requests (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip TEXT NOT NULL,
    method TEXT NOT NULL,
    route TEXT NULL,
    path TEXT NOT NULL,
    params JSONB NULL,
    query JSONB NULL,
    status SMALLINT NOT NULL,
    latency_ms INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL,
    bytes BIGINT NOT NULL,
    user_agent TEXT NULL,
    referer TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_api_requests_created_at ON public.api_requests (created_at);