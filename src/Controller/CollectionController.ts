import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { Request, Response } from 'express';
import { Environment } from '@Bootstrap/Environment';
import { sendError } from '@Core/Http/Http';
import { CollectionService } from '@Service/CollectionService';

export class CollectionController {
    static async listCollections(req: Request, res: Response): Promise<void> {
        const collections = await CollectionService.getCollections();
        res.json(collections);
    }

    static async downloadCollection(req: Request, res: Response): Promise<void> {
        const year = req.params.year;
        const format = req.params.format;

        const validYear = /^\d{4}$/.test(year);
        const validFormat = format === 'osdb' || format === 'db';
        if (!validYear || !validFormat) {
            sendError(res, 400, 'Invalid collection');
            return;
        }

        await CollectionController.sendFile(res, `${year}.${format}`);
    }

    static async downloadAllCollections(req: Request, res: Response): Promise<void> {
        await CollectionController.sendFile(res, 'collection.db');
    }

    private static async sendFile(res: Response, fileName: string): Promise<void> {
        const filePath = path.join(Environment.env.COLLECTION_DIR, fileName);
        const fileStat = await fsp.stat(filePath).catch(() => null);
        if (!fileStat) {
            sendError(res, 404, 'Collection not found');
            return;
        }

        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Length', fileStat.size);
        fs.createReadStream(filePath).pipe(res);
    }
}