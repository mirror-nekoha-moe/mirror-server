import { Express } from 'express';
import { handle } from '@Core/Http/Http';
import { BeatmapController } from '@Controller/BeatmapController';
import { BeatmapsetController } from '@Controller/BeatmapsetController';
import { FileController } from '@Controller/FileController';
import { MediaController } from '@Controller/MediaController';
import { ArchiveController } from '@Controller/ArchiveController';
import { CollectionController } from '@Controller/CollectionController';
import { StatsController } from '@Controller/StatsController';
import { AuthController } from '@Controller/AuthController';
import { UserTagController } from '@Controller/UserTagController';
import { AdminController } from '@Controller/AdminController';

export function registerRoutes(app: Express): void {
    // Metadata
    // keep lookup and search above :id
    app.get('/api/beatmaps/lookup', handle(BeatmapController.getBeatmapByChecksum, 'Failed to fetch beatmap'));
    app.get('/api/beatmaps/:id', handle(BeatmapController.getBeatmap, 'Failed to fetch beatmap'));
    app.get('/api/beatmapsets/search', handle(BeatmapsetController.search, 'Failed to search beatmapsets'));
    app.get('/api/beatmapsets/:id', handle(BeatmapsetController.getBeatmapset, 'Failed to fetch beatmapset'));
    app.get('/api/osz/:id', handle(BeatmapsetController.getOszSize, 'Failed to fetch beatmapset'));
    app.get('/api/oszFull', handle(BeatmapsetController.getAllOszSizes, 'Failed to fetch beatmapset'));
    app.get('/api/preview/beatmapset/:id', handle(BeatmapsetController.getPreview, 'Failed to fetch beatmapset'));
    app.get('/api/tags', handle(UserTagController.getUserTags, 'Failed to fetch tags'));

    // Files
    app.get('/api/beatmapsets/:id/download', handle(FileController.download, 'Failed to download beatmapset'));
    app.get('/api/osz/:id/content', handle(FileController.getOszContent, 'Internal server error'));
    app.get('/api/osu/:id', handle(FileController.getOsuFile, 'Internal server error'));
    app.get('/api/zip', handle(FileController.downloadZip, 'Failed to build zip'));
    app.get('/d/:id', handle(FileController.download, 'Failed to download beatmapset'));

    app.get('/beatmaps/:id', handle(BeatmapController.redirectToPage, 'Failed to fetch beatmap'));
    app.get('/b/:id', handle(BeatmapController.redirectToPage, 'Failed to fetch beatmap'));

    // Media
    app.get('/api/media/:id/preview', handle(MediaController.getPreview, 'Failed to fetch preview'));
    app.get('/api/media/:id/audio', handle(MediaController.getAudio, 'Failed to fetch audio'));

    // Archives
    app.get('/api/archive', handle(ArchiveController.listArchives, 'Failed to fetch archives'));
    app.get('/api/archive/yearly', handle(ArchiveController.listYearlyArchives, 'Failed to fetch yearly archives'));
    app.get('/api/archive/:year/:mode', handle(ArchiveController.downloadYearlyArchive, 'Failed to download archive'));
    // keep above the monthly route
    app.get('/api/archive/:year/:mode/torrent', handle(ArchiveController.getYearlyTorrent, 'Failed to fetch torrent file'));
    app.get('/api/archive/:year/:month/:mode', handle(ArchiveController.downloadArchive, 'Failed to download archive'));

    // Collections
    app.get('/api/collection', handle(CollectionController.listCollections, 'Failed to fetch collections'));
    app.get('/api/collection/all', handle(CollectionController.downloadAllCollections, 'Failed to download collection'));
    app.get('/api/collection/:year/:format', handle(CollectionController.downloadCollection, 'Failed to download collection'));

    // Stats
    app.get('/api/stats', handle(StatsController.getStats, 'Failed to fetch stats'));
    app.get('/api/download-stats', handle(StatsController.getDownloadStats, 'Failed to fetch download stats'));
    app.get('/api/api-request-stats', handle(StatsController.getApiRequestStats, 'Failed to fetch API request stats'));
    app.get('/api/api-requests-per-second', handle(StatsController.getRequestsPerSecond, 'Failed to fetch requests per second'));
    app.get('/api/data-served', handle(StatsController.getDataServed, 'Failed to fetch data served'));
    app.get('/api/api-call-stats', handle(StatsController.getApiCallStats, 'Failed to fetch API call stats'));

    // Account
    app.get('/api/auth/login', handle(AuthController.login, 'Failed to log in'));
    app.get('/api/auth/callback', handle(AuthController.callback, 'Failed to log in'));
    app.get('/api/auth/me', handle(AuthController.getMe, 'Failed to fetch account'));
    app.post('/api/auth/logout', handle(AuthController.logout, 'Failed to log out'));
    app.post('/api/auth/api-keys', handle(AuthController.generateApiKey, 'Failed to generate API key'));
    app.delete('/api/auth/api-keys/:id', handle(AuthController.deleteApiKey, 'Failed to delete API key'));
    app.post('/api/auth/giveaway', handle(AuthController.enterGiveaway, 'Failed to enter giveaway'));

    // Admin
    app.get('/api/admin/logs', handle(AdminController.getLogs, 'Failed to fetch logs'));
    app.get('/api/admin/tasks', handle(AdminController.getTasks, 'Failed to fetch tasks'));
    app.post('/api/admin/tasks', handle(AdminController.runTask, 'Failed to run task'));
}