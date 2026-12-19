import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

const PING_INTERVAL = 30000;
export const EVENT_MESSAGE = 'beatmapset_event';
export const SCORE_MESSAGE = 'score_event';

export const SCORE_MODES = new Map<string, number>([
    ['osu', 0],
    ['taiko', 1],
    ['fruits', 2],
    ['mania', 3],
]);

function readMode(url: string): string | null {
    const query = url.split('?')[1] ?? '';
    return new URLSearchParams(query).get('mode');
}

function sendToAll(wss: WebSocketServer, message: string): void {
    for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

export class EventSocket {
    private static allEvents: WebSocketServer | null = null;
    private static beatmapsetEvents: WebSocketServer | null = null;
    private static scoreEvents: WebSocketServer | null = null;
    private static scoreModes = new WeakMap<WebSocket, number>();

    /**
     * @api {get} /api/event osu! events (WebSocket)
     * @apiName event
     * @apiGroup Events
     * @apiSampleRequest off
     * @apiDescription Sends every osu! event as JSON. /api/ws is the same.
     * @apiSuccess {String} source     events or beatmapset_events
     * @apiSuccess {String} type       osu! event type
     * @apiSuccess {Object} event      osu! event
     * @apiSuccess {Object} beatmapset Beatmapset with beatmaps (see /api/beatmapsets/:id for structure), null for events without a beatmapset
     * @apiExample {js} Example usage:
     *     const ws = new WebSocket('wss://mirror.nekoha.moe/api/event');
     */

    /**
     * @api {get} /api/event/beatmapset Beatmapset events (WebSocket)
     * @apiName eventBeatmapset
     * @apiGroup Events
     * @apiSampleRequest off
     * @apiDescription Same as /api/event, only beatmapset events.
     * @apiSuccess {String} source     events or beatmapset_events
     * @apiSuccess {String} type       osu! event type
     * @apiSuccess {Object} event      osu! event
     * @apiSuccess {Object} beatmapset Beatmapset with beatmaps (see /api/beatmapsets/:id for structure)
     * @apiExample {js} Example usage:
     *     const ws = new WebSocket('wss://mirror.nekoha.moe/api/event/beatmapset');
     */
    /**
     * @api {get} /api/scores osu! scores (WebSocket)
     * @apiName scores
     * @apiGroup Events
     * @apiSampleRequest off
     * @apiDescription Sends every new passed osu! score as JSON, same format as osu! api v2 /scores.
     * @apiParam {String="osu","taiko","fruits","mania"} [mode] Only scores of this mode, all modes when left out
     * @apiExample {js} Example usage:
     *     const ws = new WebSocket('wss://mirror.nekoha.moe/api/scores?mode=osu');
     */
    static start(server: Server): void {
        const allEvents = new WebSocketServer({ noServer: true });
        const beatmapsetEvents = new WebSocketServer({ noServer: true });
        const scoreEvents = new WebSocketServer({ noServer: true });
        this.allEvents = allEvents;
        this.beatmapsetEvents = beatmapsetEvents;
        this.scoreEvents = scoreEvents;

        server.on('upgrade', (req, socket, head) => {
            const path = (req.url ?? '').split('?')[0];

            let wss = null;
            if (path === '/api/ws' || path === '/api/event') {
                wss = allEvents;
            } else if (path === '/api/event/beatmapset') {
                wss = beatmapsetEvents;
            } else if (path === '/api/scores') {
                wss = scoreEvents;
            }

            if (!wss) {
                socket.destroy();
                return;
            }

            let mode: number | undefined = undefined;
            const modeName = readMode(req.url ?? '');
            if (wss === scoreEvents && modeName !== null) {
                mode = SCORE_MODES.get(modeName);
                if (mode === undefined) {
                    socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
                    socket.destroy();
                    return;
                }
            }

            wss.handleUpgrade(req, socket, head, (ws) => {
                if (mode !== undefined) {
                    EventSocket.scoreModes.set(ws, mode);
                }
                wss.emit('connection', ws, req);
            });
        });

        // proxies close idle connections
        setInterval(() => {
            for (const client of allEvents.clients) {
                client.ping();
            }
            for (const client of beatmapsetEvents.clients) {
                client.ping();
            }
            for (const client of scoreEvents.clients) {
                client.ping();
            }
        }, PING_INTERVAL);

        process.on('message', (msg: { type: string; data: string; isBeatmapset: boolean }) => {
            if (msg?.type === EVENT_MESSAGE) {
                EventSocket.broadcast(msg.data, msg.isBeatmapset);
            }
            if (msg?.type === SCORE_MESSAGE) {
                EventSocket.broadcastScores(msg.data);
            }
        });
    }

    static broadcast(message: string, isBeatmapset: boolean): void {
        if (this.allEvents) {
            sendToAll(this.allEvents, message);
        }
        if (isBeatmapset && this.beatmapsetEvents) {
            sendToAll(this.beatmapsetEvents, message);
        }
    }
    static broadcastScores(data: string): void {
        if (!this.scoreEvents || this.scoreEvents.clients.size === 0) {
            return;
        }

        const scores: { ruleset_id: number }[] = JSON.parse(data);
        for (const score of scores) {
            const message = JSON.stringify(score);
            for (const client of this.scoreEvents.clients) {
                if (client.readyState !== WebSocket.OPEN) {
                    continue;
                }
                const mode = this.scoreModes.get(client);
                if (mode !== undefined && mode !== score.ruleset_id) {
                    continue;
                }
                client.send(message);
            }
        }
    }
}