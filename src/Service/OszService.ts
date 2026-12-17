import crypto from 'crypto';
import fs from 'fs';
import fsp from 'fs/promises';
import zlib from 'zlib';
import { Readable } from 'stream';
import { promisify } from 'util';
import yauzl, { Entry, RandomAccessReader, ZipFile } from 'yauzl';
import { ZipArchive } from 'archiver';
import { Cache } from '@Core/Cache/Cache';
import { Environment } from '@Bootstrap/Environment';

const VIDEO_EXTENSIONS = /\.(avi|flv|mp4|mov|wmv|m4v|mkv)$/i;
const EOCD_SIZE = 22;
const TAIL_SIZE = 256 * 1024;

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

function osuCacheKey(md5: string): string {
    return `osu:${md5}`;
}

class FileReader extends RandomAccessReader {
    constructor(private filePath: string, private tail: Buffer, private tailStart: number) {
        super();
    }

    _readStreamForRange(start: number, end: number) {
        const chunkSize = Environment.env.STREAM_CHUNK_SIZE_KB * 1024;
        return fs.createReadStream(this.filePath, { start, end: end - 1, highWaterMark: chunkSize });
    }

    read(buffer: Buffer, offset: number, length: number, position: number, callback: (err: Error | null) => void): void {
        if (position < this.tailStart) {
            super.read(buffer, offset, length, position, callback);
            return;
        }
        const start = position - this.tailStart;
        this.tail.copy(buffer, offset, start, start + length);
        callback(null);
    }
}

export interface OszEntry {
    name: string;
    directory: boolean;
    compressedSizeBytes: number;
    uncompressedSizeBytes: number;
    crc32: number;
    version: number;
}

export interface OsuFile {
    name: string;
    md5: string;
    buffer: Buffer;
}

export interface OszStream {
    stream: Readable;
    sizeBytes: number;
}

function isDirectory(entry: Entry): boolean {
    return entry.fileName.endsWith('/');
}

export class OszService {
    static async listEntries(filePath: string): Promise<OszEntry[]> {
        const zipfile = await OszService.open(filePath);
        const entries: OszEntry[] = [];

        await OszService.walk(zipfile, async (entry) => {
            entries.push({
                name: entry.fileName,
                directory: isDirectory(entry),
                compressedSizeBytes: entry.compressedSize,
                uncompressedSizeBytes: entry.uncompressedSize,
                crc32: entry.crc32,
                version: entry.versionNeededToExtract,
            });
        });

        return entries;
    }

    static async readOsuFiles(filePath: string): Promise<OsuFile[]> {
        const zipfile = await OszService.open(filePath);
        const osuFiles: OsuFile[] = [];

        await OszService.walk(zipfile, async (entry) => {
            if (isDirectory(entry) || !entry.fileName.endsWith('.osu')) {
                return;
            }
            const buffer = await OszService.readEntry(zipfile, entry);
            if (buffer === null) {
                return;
            }
            const md5 = crypto.createHash('md5').update(buffer).digest('hex');
            osuFiles.push({ name: entry.fileName, md5, buffer });
        });

        return osuFiles;
    }

    // stops at the first .osu file where find returns something
    static async findInOsuFiles<T>(filePath: string, find: (osuFile: Buffer) => T | null): Promise<T | null> {
        const zipfile = await OszService.open(filePath);
        let found: T | null = null;

        await OszService.walk(zipfile, async (entry) => {
            if (found !== null || isDirectory(entry) || !entry.fileName.endsWith('.osu')) {
                return;
            }
            const buffer = await OszService.readEntry(zipfile, entry);
            if (buffer !== null) {
                found = find(buffer);
            }
        });

        return found;
    }

    static async getCachedOsuFile(md5: string): Promise<Buffer | null> {
        const cached = await Cache.getBuffer(osuCacheKey(md5));
        if (!cached) {
            return null;
        }
        return gunzip(cached);
    }

    static async cacheOsuFiles(osuFiles: OsuFile[]): Promise<void> {
        for (const osuFile of osuFiles) {
            const compressed = await gzip(osuFile.buffer);
            await Cache.setBuffer(osuCacheKey(osuFile.md5), compressed, Environment.env.REDIS_CACHE_TIME_OSU);
        }
    }

    // this should be illegal
    static async readFile(filePath: string, name: string): Promise<Buffer | null> {
        const zipfile = await OszService.open(filePath);
        const wanted = name.replace(/\\/g, '/').toLowerCase();
        let found: Buffer | null = null;

        await OszService.walk(zipfile, async (entry) => {
            if (found !== null || entry.fileName.toLowerCase() !== wanted) {
                return;
            }
            found = await OszService.readEntry(zipfile, entry);
        });

        return found;
    }

    static async streamFile(filePath: string, name: string): Promise<OszStream | null> {
        const zipfile = await OszService.open(filePath);
        let found: OszStream | null = null;

        await OszService.walk(zipfile, async (entry) => {
            if (found !== null || entry.fileName !== name) {
                return;
            }
            const stream = await OszService.openEntry(zipfile, entry);
            found = { stream, sizeBytes: entry.uncompressedSize };
        });

        return found;
    }

    static createArchiveWithoutVideo(filePath: string): ZipArchive {
        return OszService.createArchive(filePath, (name) => !VIDEO_EXTENSIONS.test(name));
    }

    static createArchive(filePath: string, isWanted: (name: string) => boolean): ZipArchive {
        // store = no recompression
        const archive = new ZipArchive({ store: true });

        OszService.open(filePath)
            .then((zipfile) => {
                return OszService.walk(zipfile, async (entry) => {
                    if (isWanted(entry.fileName)) {
                        await OszService.appendEntry(archive, zipfile, entry);
                    }
                });
            })
            .then(() => archive.finalize())
            .catch((err) => archive.destroy(err));

        return archive;
    }

    private static async open(filePath: string): Promise<ZipFile> {
        const { tail, tailStart } = await OszService.readTail(filePath);
        const zipSize = tailStart + OszService.findZipEnd(tail);
        const reader = new FileReader(filePath, tail, tailStart);

        return new Promise((resolve, reject) => {
            yauzl.fromRandomAccessReader(reader, zipSize, { lazyEntries: true }, (err, zipfile) => {
                if (err || !zipfile) {
                    reject(err ?? new Error('Failed to open zip'));
                    return;
                }
                resolve(zipfile);
            });
        });
    }

    private static async readTail(filePath: string): Promise<{ tail: Buffer; tailStart: number }> {
        const file = await fsp.open(filePath, 'r');
        try {
            const stat = await file.stat();
            const tailSize = Math.min(stat.size, TAIL_SIZE);
            const tailStart = stat.size - tailSize;
            const tail = Buffer.alloc(tailSize);
            await file.read(tail, 0, tailSize, tailStart);
            return { tail, tailStart };
        } finally {
            await file.close();
        }
    }

    // old .osz files might have a multipart boundary stuck after the zip end
    private static findZipEnd(tail: Buffer): number {
        const eocdIndex = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
        if (eocdIndex === -1) {
            throw new Error('No end of central directory found');
        }
        const commentLength = tail.readUInt16LE(eocdIndex + 20);
        return eocdIndex + EOCD_SIZE + commentLength;
    }

    // with lazyEntries nothing is read until readEntry()
    private static walk(zipfile: ZipFile, onEntry: (entry: Entry) => Promise<void>): Promise<void> {
        return new Promise((resolve, reject) => {
            zipfile.on('entry', (entry: Entry) => {
                onEntry(entry)
                    .then(() => zipfile.readEntry())
                    .catch(reject);
            });
            zipfile.on('end', () => resolve());
            zipfile.on('error', reject);
            zipfile.readEntry();
        });
    }

    private static openEntry(zipfile: ZipFile, entry: Entry): Promise<Readable> {
        return new Promise((resolve, reject) => {
            zipfile.openReadStream(entry, (err, stream) => {
                if (err || !stream) {
                    reject(err ?? new Error('Failed to open zip entry'));
                    return;
                }
                resolve(stream);
            });
        });
    }

    private static readEntry(zipfile: ZipFile, entry: Entry): Promise<Buffer | null> {
        return new Promise((resolve) => {
            zipfile.openReadStream(entry, (err, stream) => {
                if (err || !stream) {
                    resolve(null);
                    return;
                }
                const chunks: Buffer[] = [];
                stream.on('data', (chunk: Buffer) => chunks.push(chunk));
                stream.on('end', () => resolve(Buffer.concat(chunks)));
                stream.on('error', () => resolve(null));
            });
        });
    }

    private static appendEntry(archive: ZipArchive, zipfile: ZipFile, entry: Entry): Promise<void> {
        return new Promise((resolve) => {
            zipfile.openReadStream(entry, (err, stream) => {
                if (err || !stream) {
                    resolve();
                    return;
                }
                archive.append(stream, { name: entry.fileName });
                // wait for archiver to drain it before the next entry
                stream.on('end', () => resolve());
            });
        });
    }
}