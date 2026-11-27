// Keeps the "Latest video" embed on the site pointing at the newest upload.
//
// Runs inside GitHub Actions (see .github/workflows/latest-video.yml).
// Reads the channel's public RSS feed, then rewrites the YouTube video ID
// in the built index.html -- no API key, no account, no billing.
//
// Note: index.source.html is gitignored, so it is not available in CI.
// This script edits index.html directly. Rebuilding locally from source
// will reset the ID until the next scheduled run.

import { readFileSync, writeFileSync } from 'node:fs';

const CHANNEL_ID = 'UCfj4ixkaQO5jRdI8pwAPQnQ';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const TARGET = 'index.html';

const res = await fetch(FEED_URL);
if (!res.ok) {
    console.error(`Feed request failed: ${res.status} ${res.statusText}`);
    process.exit(1);
}

const xml = await res.text();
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
