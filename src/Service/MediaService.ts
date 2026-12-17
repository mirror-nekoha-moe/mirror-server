import fsp from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { Environment } from '@Bootstrap/Environment';
import { OszService, OsuFile } from '@Service/OszService';

const PREVIEW_QUALITY = 0;
const WARMUP_SECONDS = 1;
const FADE_IN_SECONDS = 0.5;
const FFMPEG_TIMEOUT_MS = 30000;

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

    static async findSongs(oszPath: string): Promise<string[]> {
        const wanted = new Set<string>();
        for (const osuFile of await OszService.readOsuFiles(oszPath)) {
            const name = readOsuValue(osuFile.buffer, 'AudioFilename');
            if (name !== null) {
                wanted.add(name.replace(/\\/g, '/').toLowerCase());
            }
        }

        const songs = [];
        for (const entry of await OszService.listEntries(oszPath)) {
            if (wanted.has(entry.name.toLowerCase())) {
                songs.push(entry.name);
            }
        }
        return songs;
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

        await fsp.mkdir(path.dirname(cachePath), { recursive: true });
        const tempDir = await fsp.mkdtemp(`${cachePath}.`);
        try {
            // ffmpeg cant jump to the preview time in a piped ogg
            const songPath = path.join(tempDir, 'song');
            const previewPath = path.join(tempDir, 'preview');
            await fsp.writeFile(songPath, audioFile);
            await MediaService.createPreview(songPath, audio.previewTime, previewPath);
            await fsp.rename(previewPath, cachePath);
        } finally {
            await fsp.rm(tempDir, { recursive: true, force: true });
        }
        return cachePath;
    }

    private static async createPreview(songPath: string, previewTime: number, previewPath: string): Promise<void> {
        let startSeconds = previewTime / 1000;
        if (previewTime < 0) {
            const duration = await MediaService.probeDuration(songPath);
            startSeconds = duration / 2;
        }
        // mp3 starts with a loud spike if the frames before are missing
        const seekSeconds = Math.max(startSeconds - WARMUP_SECONDS, 0);
        const skipSeconds = startSeconds - seekSeconds;
        const fadeIn = `afade=t=in:st=${skipSeconds}:d=${FADE_IN_SECONDS}`;

        await MediaService.runFfmpeg([
            '-ss', String(seekSeconds),
            '-i', songPath,
            '-ss', String(skipSeconds),
            '-t', String(Environment.env.PREVIEW_SECONDS),
            '-vn',
            '-af', fadeIn,
            '-q:a', String(PREVIEW_QUALITY),
            '-f', 'mp3',
            previewPath,
        ]);
    }

    // older than the .osz means the map got updated
    private static async isCached(cachePath: string, oszModified: Date): Promise<boolean> {
        const cacheStat = await fsp.stat(cachePath).catch(() => null);
        if (!cacheStat) {
            return false;
        }
        return cacheStat.mtime >= oszModified;
    }

    private static async probeDuration(songPath: string): Promise<number> {
        const output = await MediaService.runFfprobe(['-show_entries', 'format=duration', songPath]);
        const duration = parseFloat(output);
        if (isNaN(duration)) {
            return 0;
        }
        return duration;
    }

    private static runFfprobe(args: string[]): Promise<string> {
        return new Promise((resolve, reject) => {
            const ffprobe = spawn('ffprobe', ['-v', 'error', '-of', 'csv=p=0', ...args]);
            let stdout = '';
            ffprobe.stdout.on('data', (chunk) => {
                stdout += chunk;
            });
            ffprobe.on('error', reject);
            ffprobe.on('close', () => {
                resolve(stdout);
            });
        });
    }

    private static runFfmpeg(args: string[]): Promise<void> {
        return new Promise((resolve, reject) => {
            const ffmpeg = spawn('ffmpeg', ['-v', 'error', ...args], {
                timeout: FFMPEG_TIMEOUT_MS,
                // ffmpeg ignores SIGTERM when it hangs
                killSignal: 'SIGKILL',
            });
            ffmpeg.on('error', reject);
            ffmpeg.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(`ffmpeg exited with code ${code}`));
                    return;
                }
                resolve();
            });
        });
    }
}