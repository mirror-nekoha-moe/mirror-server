import { Database } from '@Core/Database/Connection';
import { TaskDefinitionRow, TaskQueueRow } from '@Model/TaskQueueModel';

export class TaskQueueRepository {
    static async getDefinitions(): Promise<TaskDefinitionRow[]> {
        const res = await Database.query<TaskDefinitionRow>(
            `SELECT task, description, params_schema FROM public.task_definitions ORDER BY task ASC`
        );
        return res.rows;
    }

    static async getLatest(limit: number): Promise<TaskQueueRow[]> {
        const res = await Database.query<TaskQueueRow>(`
            SELECT id, task, params, status, created_at, started_at, finished_at, error, progress
            FROM public.task_queue
            ORDER BY id DESC
            LIMIT $1
        `, [limit]);
        return res.rows;
    }

    static async enqueue(item: Pick<TaskQueueRow, 'task' | 'params'>): Promise<void> {
        await Database.query(
            `INSERT INTO public.task_queue (task, params) VALUES ($1, $2)`,
            [item.task, JSON.stringify(item.params)]
        );
    }
}