// Container entry point. Loads the app's secrets from Doppler, then starts the Next.js server.
//
// The container gets one secret: DOPPLER_TOKEN, a read-only Doppler service token for this
// app's config. Every other secret (DATABASE_URL, AUTH_SECRET, ...) is fetched from Doppler
// at start-up and never stored in AWS.
import process from "node:process";

const DOPPLER_DOWNLOAD_URL =
  "https://api.doppler.com/v3/configs/config/secrets/download?format=json";
// Set by the image or by the deployment; Doppler must not override them.
const PROTECTED = new Set(["APP", "PORT", "HOSTNAME", "NODE_ENV"]);

async function fetchSecrets(token) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(DOPPLER_DOWNLOAD_URL, {
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 401 || response.status === 403) {
        throw Object.assign(
          new Error(`Doppler refused the token (HTTP ${response.status})`),
          {
            fatal: true,
          },
        );
      }
      if (!response.ok)
        throw new Error(`Doppler answered HTTP ${response.status}`);
      const secrets = await response.json();
      if (!secrets || typeof secrets !== "object")
        throw new Error("Doppler sent no secrets");
      return secrets;
    } catch (error) {
      lastError = error;
      if (error.fatal) break;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
  throw lastError;
}

const app = process.env.APP;
if (app !== "web" && app !== "admin") {
  console.error("start: APP must be web or admin");
  process.exit(1);
}

const token = process.env.DOPPLER_TOKEN?.trim();
delete process.env.DOPPLER_TOKEN; // the app itself never sees the token
if (token) {
  try {
    const secrets = await fetchSecrets(token);
    let count = 0;
    for (const [name, value] of Object.entries(secrets)) {
      if (PROTECTED.has(name) || name.startsWith("DOPPLER_")) continue;
      process.env[name] = String(value);
      count += 1;
    }
    console.log(`start: loaded ${count} settings from Doppler`);
  } catch (error) {
    // Exit so Lightsail restarts the container rather than serving without secrets.
    console.error(
      `start: could not load secrets from Doppler: ${error.message}`,
    );
    process.exit(1);
  }
} else if (process.env.ALLOW_NO_DOPPLER !== "1") {
  console.error(
    "start: DOPPLER_TOKEN is not set (set ALLOW_NO_DOPPLER=1 for a local test)",
  );
  process.exit(1);
}

await import(`./apps/${app}/server.js`);
