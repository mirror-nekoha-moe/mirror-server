import { MirrorLogRepository } from '@Repository/MirrorLogRepository';
import { TaskQueueRepository } from '@Repository/TaskQueueRepository';
import { TaskStatusRepository } from '@Repository/TaskStatusRepository';
import { MirrorLogView, MirrorLogJson } from '@View/MirrorLogView';
import { TaskQueueView, TaskQueueJson, TaskDefinitionJson } from '@View/TaskQueueView';
import { TaskStatusView, TaskStatusJson } from '@View/TaskStatusView';

const LOG_LIMIT = 300;
const TASK_LIMIT = 50;

export class AdminService {
    static async getLogs(type: string): Promise<MirrorLogJson[]> {
        const rows = await MirrorLogRepository.getLatest(type, LOG_LIMIT);
        const logs = [];
        for (const row of rows) {
            logs.push(MirrorLogView.render(row));
        }
        return logs;
    }

    static async getTasks(): Promise<{ definitions: TaskDefinitionJson[]; queue: TaskQueueJson[]; runners: TaskStatusJson[] }> {
        const definitionRows = await TaskQueueRepository.getDefinitions();
        const definitions = [];
        for (const row of definitionRows) {
            definitions.push(TaskQueueView.renderDefinition(row));
        }

        const queueRows = await TaskQueueRepository.getLatest(TASK_LIMIT);
        const queue = [];
        for (const row of queueRows) {
            queue.push(TaskQueueView.render(row));
        }

        const statusRows = await TaskStatusRepository.getAll();
        const runners = [];
        for (const row of statusRows) {
            runners.push(TaskStatusView.render(row));
        }

        return { definitions, queue, runners };
    }

    static async runTask(task: string, params: Record<string, unknown>): Promise<void> {
        await TaskQueueRepository.enqueue({ task, params });
    }
}