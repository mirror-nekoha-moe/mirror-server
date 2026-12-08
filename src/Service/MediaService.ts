import fsp from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { Environment } from '@Bootstrap/Environment';
import { OszService, OsuFile } from '@Service/OszService';

const THUMBNAIL_WIDTH = 640;
const PREVIEW_SECONDS = 10;

function readOsuValue(osuFile: OsuFile, key: string): string | null {
    const pattern = new RegExp(`^${key}:\\s*(.+?)\\s*$`, 'm');
    const match = osuFile.buffer.toString('utf-8').match(pattern);
    if (!match) {
        return null;
    }
    return match[1];
}

function readBackgroundName(osuFile: OsuFile): string | null {
    const match = osuFile.buffer.toString('utf-8').match(/^0,0,"?([^",\r\n]+)"?/m);
    if (!match) {
        return null;
    }
    return match[1];
}

export class MediaService {
    static async findBackground(oszPath: string): Promise<string | null> {
        const osuFiles = await OszService.readOsuFiles(oszPath);
        for (const osuFile of osuFiles) {
            const name = readBackgroundName(osuFile);
            if (name !== null) {
                return name;
            }
        }
        return null;
    }

    static async findAudio(oszPath: string): Promise<{ name: string; previewTime: number } | null> {
        const osuFiles = await OszService.readOsuFiles(oszPath);
        for (const osuFile of osuFiles) {
            const name = readOsuValue(osuFile, 'AudioFilename');
            if (name === null) {
                continue;
            }

            let previewTime = parseInt(readOsuValue(osuFile, 'PreviewTime') ?? '', 10);
            if (isNaN(previewTime) || previewTime < 0) {
                previewTime = 0;
            }
            return { name, previewTime };
        }
        return null;
    }

    static async getThumbnail(beatmapsetId: number, oszPath: string, oszModified: Date): Promise<string | null> {
        const cachePath = path.join(Environment.env.MEDIA_DIR, 'thumbnail', `${beatmapsetId}.jpg`);
        if (await MediaService.isCached(cachePath, oszModified)) {
            return cachePath;
        }

        const name = await MediaService.findBackground(oszPath);
        if (name === null) {
            return null;
        }
        const image = await OszService.readFile(oszPath, name);
        if (image === null) {
            return null;
        }

        await MediaService.runFfmpeg(image, ['-vf', `scale=${THUMBNAIL_WIDTH}:-2`, '-q:v', '4', '-f', 'mjpeg'], cachePath);
        return cachePath;
    }

    static async getPreview(beatmapsetId: number, oszPath: string, oszModified: Date): Promise<string | null> {
        const cachePath = path.join(Environment.env.MEDIA_DIR, 'preview', `${beatmapsetId}.mp3`);
        if (await MediaService.isCached(cachePath, oszModified)) {
            return cachePath;
        }

        const audio = await MediaService.findAudio(oszPath);
        if (audio === null) {
            return null;
        }
        const audioFile = await OszService.readFile(oszPath, audio.name);
        if (audioFile === null) {
            return null;
        }

        const start = String(audio.previewTime / 1000);
        const args = ['-ss', start, '-t', String(PREVIEW_SECONDS), '-vn', '-b:a', '128k', '-f', 'mp3'];
        await MediaService.runFfmpeg(audioFile, args, cachePath);
        return cachePath;
    }

    // older than the .osz means the map got updated
    private static async isCached(cachePath: string, oszModified: Date): Promise<boolean> {
        const cacheStat = await fsp.stat(cachePath).catch(() => null);
        if (!cacheStat) {
            return false;
        }
        return cacheStat.mtime >= oszModified;
    }

    private static async runFfmpeg(input: Buffer, args: string[], outputPath: string): Promise<void> {
        await fsp.mkdir(path.dirname(outputPath), { recursive: true });
        const tempPath = `${outputPath}.${process.pid}.tmp`;

        await new Promise<void>((resolve, reject) => {
            const ffmpeg = spawn('ffmpeg', ['-v', 'error', '-y', '-i', 'pipe:0', ...args, tempPath]);
            // ffmpeg stops reading early with -t
            ffmpeg.stdin.on('error', () => {});
            ffmpeg.on('error', reject);
            ffmpeg.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(`ffmpeg exited with code ${code}`));
                    return;
                }
                resolve();
            });
            ffmpeg.stdin.end(input);
        });

        await fsp.rename(tempPath, outputPath);
    }
}