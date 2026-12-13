CREATE TABLE IF NOT EXISTS public.download_stats (
    day DATE PRIMARY KEY DEFAULT CURRENT_DATE,
    downloads BIGINT NOT NULL DEFAULT 0,
    bytes_sent BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.api_request_stats (
    day DATE PRIMARY KEY DEFAULT CURRENT_DATE,
    requests BIGINT NOT NULL DEFAULT 0,
    bytes_sent BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.api_keys (
    api_key TEXT,
    discord_uid TEXT,
    osu_uid BIGINT
);