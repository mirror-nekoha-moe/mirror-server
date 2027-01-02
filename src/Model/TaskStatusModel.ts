export interface TaskStatusRow {
    name: string;
    running: boolean;
    started_at: Date | null;
    finished_at: Date | null;
    next_run_at: Date | null;
    error: string | null;
    progress: { done: number; total: number } | null;
}