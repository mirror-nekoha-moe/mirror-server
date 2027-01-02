import { Request, Response } from 'express';
import { Environment } from '@Bootstrap/Environment';
import { sendError } from '@Core/Http/Http';
import { getSessionUser } from '@Controller/AuthController';
import { AdminService } from '@Service/AdminService';

const LOG_TYPES = ['log', 'alert'];

async function isAdmin(req: Request): Promise<boolean> {
    const user = await getSessionUser(req);
    return user !== null && user.id === Environment.env.ADMIN_OSU_UID;
}

export class AdminController {
    static async getLogs(req: Request, res: Response): Promise<void> {
        res.setHeader('Cache-Control', 'no-store');
        if (!await isAdmin(req)) {
            sendError(res, 403, 'Not allowed');
            return;
        }

        const type = String(req.query.type ?? 'log');
        if (!LOG_TYPES.includes(type)) {
            sendError(res, 400, 'Invalid log type');
            return;
        }

        const logs = await AdminService.getLogs(type);
        res.json(logs);
    }

    static async getTasks(req: Request, res: Response): Promise<void> {
        res.setHeader('Cache-Control', 'no-store');
        if (!await isAdmin(req)) {
            sendError(res, 403, 'Not allowed');
            return;
        }

        const tasks = await AdminService.getTasks();
        res.json(tasks);
    }

    static async runTask(req: Request, res: Response): Promise<void> {
        if (!await isAdmin(req)) {
            sendError(res, 403, 'Not allowed');
            return;
        }

        const task = String(req.body.task ?? '');
        const params = req.body.params ?? {};
        if (task === '' || typeof params !== 'object' || Array.isArray(params)) {
            sendError(res, 400, 'Invalid task');
            return;
        }

        await AdminService.runTask(task, params);
        res.status(204).end();
    }
}