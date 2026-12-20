import { BeatmapsetJson } from '@View/BeatmapsetView';

function escapeHtml(text: string): string {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');
}

export class PreviewView {
    static renderBeatmapset(beatmapset: BeatmapsetJson): string {
        const title = escapeHtml(`${beatmapset.artist} - ${beatmapset.title}`);
        const description = escapeHtml(`Mapped by ${beatmapset.creator}, ${beatmapset.status}`);

        return `
            <!DOCTYPE html>
            <html lang="en">
                <head>
                    <meta charset="UTF-8">
                    <title>${title}</title>
                    <meta property="og:title" content="${title}">
                    <meta property="og:description" content="${description}">
                    <meta property="og:image" content="${beatmapset.covers['cover@2x']}">
                    <meta property="og:site_name" content="Nekoha">
                    <meta property="og:url" content="https://mirror.nekoha.moe/beatmapsets/${beatmapset.id}">
                    <meta name="twitter:card" content="summary_large_image">
                    <meta name="theme-color" content="#00CEFF">
                </head>
            </html>
        `;
    }
}