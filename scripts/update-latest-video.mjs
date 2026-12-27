import { readFileSync, writeFileSync } from 'node:fs';

const CHANNEL_ID = 'UCfj4ixkaQO5jRdI8pwAPQnQ';
const FEEDS = [
    `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`,
    `https://www.youtube.com/feeds/videos.xml?playlist_id=UU${CHANNEL_ID.slice(2)}`,
    `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${CHANNEL_ID.slice(2)}`,
];
const TARGET = 'index.html';

async function fetchFeed() {
    let lastError;
    for (const url of FEEDS) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
                if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
                return await res.text();
            } catch (err) {
                lastError = err;
                console.error(`Feed attempt failed (${url}): ${err.message}`);
                if (attempt < 2) await new Promise((r) => setTimeout(r, 5000));
            }
        }
    }
    console.error(`All feeds unavailable (${lastError.message}); skipping update.`);
    process.exit(0);
}

const xml = await fetchFeed();
const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/)?.[1];

if (!entry) {
    console.error('No <entry> found in the feed; skipping update.');
    process.exit(0);
}

const id = entry.match(/<yt:videoId>\s*([A-Za-z0-9_-]{11})\s*<\/yt:videoId>/)?.[1];
const title = entry.match(/<title>([^<]*)<\/title>/)?.[1] ?? '(unknown)';

if (!id) {
    console.error('No video id found in the newest entry; skipping update.');
    process.exit(0);
}

const before = readFileSync(TARGET, 'utf8');

const after = before
    .replace(/youtube\.com\/embed\/[A-Za-z0-9_-]{11}/g, `youtube.com/embed/${id}`)
    .replace(/watch\?v=[A-Za-z0-9_-]{11}/g, `watch?v=${id}`);

if (after === before) {
    console.log(`Already up to date: ${id} - ${title}`);
    process.exit(0);
}

writeFileSync(TARGET, after);
console.log(`Updated to ${id} - ${title}`);
