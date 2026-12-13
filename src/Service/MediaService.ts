import fsp from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { Environment } from '@Bootstrap/Environment';
import { OszService, OsuFile } from '@Service/OszService';

function readOsuValue(osuFile: Buffer, key: string): string | null {
    // \s would run into the next line when the value is empty
    const pattern = new RegExp(`^${key}:[ \\t]*(\\S[^\\r\\n]*?)[ \\t\\r]*$`, 'm');
    const match = osuFile.toString('utf-8').match(pattern);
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
        return OszService.findInOsuFiles(oszPath, (osuFile) => {
            const name = readOsuValue(osuFile, 'AudioFilename');
            if (name === null) {
                return null;
            }

            let previewTime = parseInt(readOsuValue(osuFile, 'PreviewTime') ?? '', 10);
            if (isNaN(previewTime)) {
                previewTime = -1;
            }
            return { name, previewTime };
        });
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

        let startSeconds = audio.previewTime / 1000;
        if (audio.previewTime < 0) {
            const duration = await MediaService.probeDuration(audioFile, cachePath);
            startSeconds = duration / 2;
        }
        const start = String(startSeconds);
        const length = String(Environment.env.PREVIEW_SECONDS);
        const args = ['-ss', start, '-t', length, '-vn', '-f', 'mp3'];
        try {
            await MediaService.runFfmpeg(audioFile, [...args, '-c:a', 'copy'], cachePath);
        } catch {
            // only mp3 can be copied, other audio files have to be re-encoded
            await MediaService.runFfmpeg(audioFile, [...args, '-b:a', '256k'], cachePath);
        }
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

    // ffprobe cant get the length from a pipe
    private static async probeDuration(input: Buffer, outputPath: string): Promise<number> {
        await fsp.mkdir(path.dirname(outputPath), { recursive: true });
        const tempPath = `${outputPath}.${process.pid}.probe`;
        await fsp.writeFile(tempPath, input);

        const output = await new Promise<string>((resolve, reject) => {
            const args = ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tempPath];
            const ffprobe = spawn('ffprobe', args);
            let stdout = '';
            ffprobe.stdout.on('data', (chunk) => {
                stdout += chunk;
            });
            ffprobe.on('error', reject);
            ffprobe.on('close', () => {
                resolve(stdout);
            });
        }).finally(() => fsp.rm(tempPath, { force: true }));

        const duration = parseFloat(output);
        if (isNaN(duration)) {
            return 0;
        }
        return duration;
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