// Build the site into dist/: copy public/, fill in the latest release
// version, and pin the inline theme script in the CSP by its hash.
// No dependencies. Cloudflare Workers Builds runs: node scripts/build.mjs
import { createHash } from "node:crypto";
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "badenpiland/omareader";
const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "public");
const out = join(root, "dist");

const TAG = /^v?\d+\.\d+\.\d+$/;
const tidy = (tag) => (tag.startsWith("v") ? tag : `v${tag}`);

// The API first; if it is rate limited (shared build machines often are),
// read where github.com/<repo>/releases/latest redirects to.
async function fromApi() {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "omareader-site-build" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`API HTTP ${res.status}`);
  return (await res.json()).tag_name;
}

async function fromRedirect() {
  const res = await fetch(`https://github.com/${REPO}/releases/latest`, {
    method: "HEAD",
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  const tag = (res.headers.get("location") || "").split("/tag/")[1];
  if (!tag) throw new Error(`redirect HTTP ${res.status}`);
  return decodeURIComponent(tag);
}

async function latestVersion() {
  if (process.env.OMAREADER_VERSION) return tidy(process.env.OMAREADER_VERSION);
  const errors = [];
  for (const read of [fromApi, fromRedirect]) {
    try {
      const tag = await read();
      if (TAG.test(tag)) return tidy(tag);
      errors.push(`unexpected tag ${tag}`);
    } catch (err) {
      errors.push(err.message);
    }
  }
  // Never fail the deploy over this: the link still goes to the latest release.
  console.warn(`Could not read the latest release (${errors.join("; ")}); writing "latest".`);
  return "latest";
}

function applyTokens(text, version, buildDate) {
  let result = text;
  if (version === "latest") {
    result = result.replaceAll("Latest release __VERSION__", "Latest release");
  }
  return result.replaceAll("__VERSION__", version).replaceAll("__BUILD_DATE__", buildDate);
}

const version = await latestVersion();
const buildDate = new Date().toISOString().slice(0, 10);
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });

const hashes = new Set();
for (const name of readdirSync(out).filter((f) => f.endsWith(".html"))) {
  const file = join(out, name);
  const html = applyTokens(readFileSync(file, "utf8"), version, buildDate);
  for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    hashes.add(`'sha256-${createHash("sha256").update(body).digest("base64")}'`);
  }
  writeFileSync(file, html);
}

if (hashes.size === 0) {
  throw new Error("No inline <script> blocks found; refusing to emit an empty CSP hash.");
}

for (const name of ["llms.txt", "sitemap.xml"]) {
  const file = join(out, name);
  if (existsSync(file)) {
    writeFileSync(file, applyTokens(readFileSync(file, "utf8"), version, buildDate));
  }
}

const headersFile = join(out, "_headers");
writeFileSync(
  headersFile,
  readFileSync(headersFile, "utf8").replace("__INLINE_SCRIPT_HASH__", [...hashes].join(" ")),
);

console.log(`Built dist/ with Omareader ${version} (${buildDate}).`);
