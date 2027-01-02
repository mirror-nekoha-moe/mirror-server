export interface TaskQueueRow {
    id: number;
    task: string;
    params: Record<string, unknown>;
    status: string;
    created_at: Date;
    started_at: Date | null;
    finished_at: Date | null;
    error: string | null;
    progress: { done: number; total: number } | null;
}

export interface TaskDefinitionRow {
    task: string;
    description: string;
    params_schema: Record<string, string>;
}