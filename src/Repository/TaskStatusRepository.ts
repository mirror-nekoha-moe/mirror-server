import { Database } from '@Core/Database/Connection';
import { TaskStatusRow } from '@Model/TaskStatusModel';

export class TaskStatusRepository {
    static async getAll(): Promise<TaskStatusRow[]> {
        const res = await Database.query<TaskStatusRow>(`
            SELECT name, running, started_at, finished_at, next_run_at, error, progress
            FROM public.task_status
            ORDER BY name ASC
        `);
        return res.rows;
    }
}