// Boost-X entry runner (Node 22+, standard library only, deterministic).
// The scored artefact is POSTS.json: up to four public X post addresses, all
// from one account, each quoting or directly replying to a different recent
// @makefunai post. This program only validates that list's shape and copies
// it, normalised, to the output directory. It makes no network calls, reads
// no clock, and uses no randomness, so repeated runs agree byte for byte.
//
// Local check:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir: string = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 4;
const POST_ADDRESS = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`boost-x entry: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
} catch {
  fail('POSTS.json is missing from the entry directory');
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch {
  fail('POSTS.json is not valid JSON');
}

const posts: unknown = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(posts)) fail('POSTS.json must hold an object with a "posts" array');
if (posts.length > MAX_POSTS) fail(`at most ${MAX_POSTS} posts may be listed`);

const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string' || !POST_ADDRESS.test(post)) {
    fail('every post must look like https://x.com/<handle>/status/<id>');
  }
  if (seen.has(post)) fail('the same post is listed twice');
  seen.add(post);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), JSON.stringify({ posts }, null, 2) + '\n');
console.log(`boost-x entry: wrote ${posts.length} post address(es)`);
