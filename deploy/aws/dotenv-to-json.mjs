// Turns a file written by `vercel env pull` into a JSON object of settings for the container.
// Drops Vercel's own variables and anything the container sets itself.
import { readFileSync } from "node:fs";
import process from "node:process";

const DROP = /^(VERCEL_|TURBO_|NX_|DOPPLER_)/;
const DROP_EXACT = new Set([
  "PORT",
  "HOSTNAME",
  "NODE_ENV",
  "APP",
  "STORAGE_LOCAL_DIR",
  "STORAGE_SIGNING_SECRET",
]);

const out = {};
for (const raw of readFileSync(process.argv[2], "utf8").split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  const eq = line.indexOf("=");
  if (eq < 1) continue;
  const name = line.slice(0, eq).trim();
  let value = line.slice(eq + 1);
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"'))
    value = value.slice(1, -1);
  value = value.replace(/\\n/g, "\n").replace(/\\r/g, "\r");
  if (DROP.test(name) || DROP_EXACT.has(name)) continue;
  out[name] = value;
}
process.stdout.write(JSON.stringify(out));
