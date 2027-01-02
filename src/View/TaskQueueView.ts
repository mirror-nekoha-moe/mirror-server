import { TaskDefinitionRow, TaskQueueRow } from '@Model/TaskQueueModel';

export type TaskQueueJson = ReturnType<typeof TaskQueueView.render>;
export type TaskDefinitionJson = ReturnType<typeof TaskQueueView.renderDefinition>;

export class TaskQueueView {
    static render(row: TaskQueueRow) {
        return {
            id: row.id,
            task: row.task,
            params: row.params,
            status: row.status,
            created_at: row.created_at,
            started_at: row.started_at,
            finished_at: row.finished_at,
            error: row.error,
            progress: row.progress,
        };
    }

    static renderDefinition(row: TaskDefinitionRow) {
        return {
            task: row.task,
            description: row.description,
            params: row.params_schema,
        };
    }
}