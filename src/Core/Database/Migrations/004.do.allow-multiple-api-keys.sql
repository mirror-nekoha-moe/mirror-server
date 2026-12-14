ALTER TABLE public.api_keys ADD COLUMN IF NOT EXISTS id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
ALTER TABLE public.api_keys ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';

DROP INDEX IF EXISTS public.idx_api_keys_osu_uid;
CREATE INDEX idx_api_keys_osu_uid ON public.api_keys (osu_uid);