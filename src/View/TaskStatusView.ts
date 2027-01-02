import { TaskStatusRow } from '@Model/TaskStatusModel';

export type TaskStatusJson = ReturnType<typeof TaskStatusView.render>;

export class TaskStatusView {
    static render(row: TaskStatusRow) {
        return {
            name: row.name,
            running: row.running,
            started_at: row.started_at,
            finished_at: row.finished_at,
            next_run_at: row.next_run_at,
            error: row.error,
            progress: row.progress,
        };
    }
}