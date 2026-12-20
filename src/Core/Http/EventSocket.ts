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
     * @openapi
     * /api/event:
     *     get:
     *         tags: [Events]
     *         summary: osu! events (WebSocket)
     *         description: |
     *             Sends every osu! event as JSON. /api/ws is the same.
     *
     *             ```
     *             const ws = new WebSocket('wss://mirror.nekoha.moe/api/event');
     *             ```
     *         responses:
     *             101:
     *                 description: WebSocket connection, every message is JSON like this
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 source:
     *                                     type: string
     *                                     description: events or beatmapset_events
     *                                 type:
     *                                     type: string
     *                                     description: osu! event type
     *                                 event:
     *                                     type: object
     *                                     description: osu! event
     *                                 beatmapset:
     *                                     type: object
     *                                     description: Beatmapset with beatmaps (see /api/beatmapsets/{id} for structure), null for events without a beatmapset
     */

    /**
     * @openapi
     * /api/event/beatmapset:
     *     get:
     *         tags: [Events]
     *         summary: Beatmapset events (WebSocket)
     *         description: |
     *             Same as /api/event, only beatmapset events.
     *
     *             ```
     *             const ws = new WebSocket('wss://mirror.nekoha.moe/api/event/beatmapset');
     *             ```
     *         responses:
     *             101:
     *                 description: WebSocket connection, every message is JSON like this
     *                 content:
     *                     application/json:
     *                         schema:
     *                             type: object
     *                             properties:
     *                                 source:
     *                                     type: string
     *                                     description: events or beatmapset_events
     *                                 type:
     *                                     type: string
     *                                     description: osu! event type
     *                                 event:
     *                                     type: object
     *                                     description: osu! event
     *                                 beatmapset:
     *                                     type: object
     *                                     description: Beatmapset with beatmaps (see /api/beatmapsets/{id} for structure)
     */
    /**
     * @openapi
     * /api/scores:
     *     get:
     *         tags: [Events]
     *         summary: osu! scores (WebSocket)
     *         description: |
     *             Sends every new passed osu! score as JSON, same format as osu! api v2 /scores.
     *
     *             ```
     *             const ws = new WebSocket('wss://mirror.nekoha.moe/api/scores?mode=osu');
     *             ```
     *         parameters:
     *             -   name: mode
     *                 in: query
     *                 required: false
     *                 description: Only scores of this mode, all modes when left out
     *                 schema:
     *                     type: string
     *                     enum:
     *                         - osu
     *                         - taiko
     *                         - fruits
     *                         - mania
     *         responses:
     *             101:
     *                 description: WebSocket connection, every message is a passed score as JSON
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