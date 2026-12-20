import { readFileSync, writeFileSync } from 'node:fs';

const CHANNEL_ID = 'UCfj4ixkaQO5jRdI8pwAPQnQ';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const TARGET = 'index.html';

async function fetchFeed() {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const res = await fetch(FEED_URL);
            if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
            return await res.text();
        } catch (err) {
            lastError = err;
            console.error(`Feed attempt ${attempt} failed: ${err.message}`);
            if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 3000));
        }
    }
    console.error(`Feed request failed after 3 attempts: ${lastError.message}`);
    process.exit(1);
}

const xml = await fetchFeed();
const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/)?.[1];

if (!entry) {
    console.error('No <entry> found in the feed.');
    process.exit(1);
}

const id = entry.match(/<yt:videoId>\s*([A-Za-z0-9_-]{11})\s*<\/yt:videoId>/)?.[1];
const title = entry.match(/<title>([^<]*)<\/title>/)?.[1] ?? '(unknown)';

if (!id) {
    console.error('No video id found in the newest entry.');
    process.exit(1);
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
