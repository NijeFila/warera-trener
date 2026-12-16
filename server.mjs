import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createGzip } from "node:zlib";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Resend } from "resend";
import { createProfileViewStore } from "./server/profile-view-store.mjs";
import { bearerTokenMatches, createRateLimiter, requestIp } from "./server/request-security.mjs";
import { createWarEraVerifier } from "./server/warera-verifier.mjs";
import { createSpyWealthClient, mergeMissingSpySnapshots } from "./server/spy-wealth.mjs";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const distDir = join(rootDir, "dist");
const indexFile = join(distDir, "index.html");
const dataDir = resolve(rootDir, process.env.TRAINER_DATA_DIR || "data");
const wealthSnapshotsFile = join(dataDir, "wealth-snapshots.jsonl");
const profileViewsFile = join(dataDir, "profile-views.jsonl");
const marketSnapshotsFile = join(dataDir, "market-snapshots.jsonl");

const resendApiKey = process.env.RESEND_API_KEY?.trim();
const feedbackFromEmail = process.env.FEEDBACK_FROM_EMAIL?.trim();
const feedbackToEmail = process.env.FEEDBACK_TO_EMAIL?.trim() || "";
const adminStatsToken = process.env.ADMIN_STATS_TOKEN?.trim() || "";
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const MAX_JSON_BODY_BYTES = 16 * 1024;
const MAX_WEALTH_SNAPSHOT_ROWS = 20_000;
const MAX_WEALTH_SNAPSHOT_USERS = 2_000;
const MAX_MARKET_SNAPSHOT_DAYS = 365;
const MAX_PROFILE_VIEW_USERS = 2_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMITS = new Map([
  ["/api/feedback", { limit: 5 }],
  ["/api/wealth-snapshot", { limit: 30 }],
  ["/api/wealth-history", { limit: 120 }],
  ["/api/profile-views", { limit: 30 }],
  ["/api/market-history", { limit: 120 }],
  ["/api/image", { limit: 600 }],
]);
const trustProxy = ["1", "true", "loopback"].includes(String(process.env.TRUST_PROXY || "").toLowerCase());
const rateLimiter = createRateLimiter({ windowMs: RATE_LIMIT_WINDOW_MS, maxBuckets: 10_000 });
const warEraVerifier = createWarEraVerifier({
  ...(process.env.WARERA_API_BASE_URL ? { baseUrl: process.env.WARERA_API_BASE_URL } : {}),
  onRequest: (details) => logEvent("warera_request", details),
});
const spyWealthClient = process.env.SPYWARERA_BASE_URL
  ? createSpyWealthClient({ baseUrl: process.env.SPYWARERA_BASE_URL })
  : createSpyWealthClient();
const profileViewStore = createProfileViewStore({ filePath: profileViewsFile, maxUsers: MAX_PROFILE_VIEW_USERS });
let wealthWriteQueue = Promise.resolve();
let marketWriteQueue = Promise.resolve();

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".gif", "image/gif"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
]);

async function handleRequest(req, res) {
  const startedAt = Date.now();
  res.once("finish", () => {
    const pathname = (() => {
      try { return new URL(req.url || "/", "http://localhost").pathname; } catch { return "invalid"; }
    })();
    logEvent("http_request", { method: req.method, path: pathname, status: res.statusCode, durationMs: Date.now() - startedAt });
  });
  try {
    applySecurityHeaders(res);
    const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (requestUrl.pathname === "/healthz") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." });
        return;
      }
      sendJson(res, 200, { ok: true, uptimeSeconds: Math.floor(process.uptime()) });
      return;
    }

    if (requestUrl.pathname === "/readyz") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." });
        return;
      }
      const ready = await fileExists(indexFile);
      sendJson(res, ready ? 200 : 503, { ok: ready });
      return;
    }

    if (requestUrl.pathname === "/api/feedback") {
      await handleFeedback(req, res, requestUrl);
      return;
    }

    if (requestUrl.pathname === "/api/wealth-snapshot") {
      await handleWealthSnapshot(req, res);
      return;
    }

    if (requestUrl.pathname === "/api/wealth-history") {
      await handleWealthHistory(req, res, requestUrl);
      return;
    }

    if (requestUrl.pathname === "/api/profile-views") {
      await handleProfileViews(req, res);
      return;
    }

    if (requestUrl.pathname === "/api/market-history") {
      await handleMarketHistory(req, res, requestUrl);
      return;
    }

    if (requestUrl.pathname === "/api/image") {
      await handleImageProxy(req, res, requestUrl);
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }

    await serveAppAsset(req, res, requestUrl.pathname);
  } catch (error) {
    console.error("[trainer] unexpected server error", error);
    sendJson(res, 500, { error: "Nešto je pošlo naopako. Probaj ponovo." });
  }
}

function logEvent(event, details = {}) {
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), event, ...details }));
}

export function createTrainerServer() {
  const server = createServer(handleRequest);
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

const allowedImageHosts = new Set([
  "app.warera.io",
  "api2.warera.io",
  "media.warera.io",
  "cdn.discordapp.com",
  "media.discordapp.net",
  "spywarera.com",
]);

function isAllowedImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && allowedImageHosts.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function fetchAllowedImage(initialUrl) {
  let currentUrl = initialUrl;
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    if (!isAllowedImageUrl(currentUrl)) throw new Error("Image host is not allowed.");
    const response = await fetch(currentUrl, {
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,image/svg+xml,image/*;q=0.8" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Image redirect has no location.");
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }
    return response;
  }
  throw new Error("Too many image redirects.");
}

async function handleImageProxy(req, res, requestUrl) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!allowApiRequest(req, res, "/api/image")) return;

  const sourceUrl = requestUrl.searchParams.get("url") || "";
  if (!isAllowedImageUrl(sourceUrl)) {
    sendJson(res, 400, { error: "Image URL is not allowed." });
    return;
  }

  let upstream;
  try {
    upstream = await fetchAllowedImage(sourceUrl);
  } catch {
    sendJson(res, 502, { error: "Image could not be loaded." });
    return;
  }

  if (!upstream.ok) {
    sendJson(res, upstream.status, { error: "Image host returned an error." });
    return;
  }

  const contentType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() || "";
  const contentLength = Number(upstream.headers.get("content-length") || 0);
  if (!contentType.startsWith("image/") || contentLength > 5 * 1024 * 1024) {
    sendJson(res, 415, { error: "Unsupported image response." });
    return;
  }

  const image = Buffer.from(await upstream.arrayBuffer());
  if (image.byteLength > 5 * 1024 * 1024) {
    sendJson(res, 413, { error: "Image is too large." });
    return;
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Length", String(image.byteLength));
  res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (req.method === "HEAD") res.end();
  else res.end(image);
}

async function handleFeedback(req, res, requestUrl) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!allowApiRequest(req, res, "/api/feedback")) {
    return;
  }
  if (!feedbackToEmail) {
    sendJson(res, 503, { error: "Slanje komentara nije podešeno na ovom serveru." });
    return;
  }

  let payload;

  try {
    payload = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: "Neispravan JSON payload." });
    return;
  }

  const subject = sanitizeHeaderText(payload.subject, 120);
  const message = sanitizeBodyText(payload.message, 4_000);
  const playerName = sanitizeBodyText(payload.playerName, 80) || null;
  const page = sanitizeBodyText(payload.page, 240) || sanitizeBodyText(requestUrl.searchParams.get("page"), 240) || "/";

  if (!subject || !message) {
    sendJson(res, 400, { error: "Tema i poruka su obavezni." });
    return;
  }

  const submittedAt = new Date().toISOString();
  const text = [
    "Novi feedback iz WarEra Trener aplikacije",
    "",
    `Tema: ${subject}`,
    `Igrač: ${playerName ?? "nije ostavljeno"}`,
    `Stranica: ${page}`,
    `Poslato: ${submittedAt}`,
    "",
    "Poruka:",
    message,
  ].join("\n");

  const html = `
    <div style="font-family: Segoe UI, Arial, sans-serif; color: #1f1b16; line-height: 1.5;">
      <h2 style="margin-bottom: 16px;">Novi feedback iz WarEra Trener aplikacije</h2>
      <p><strong>Tema:</strong> ${escapeHtml(subject)}</p>
      <p><strong>Igrač:</strong> ${escapeHtml(playerName ?? "nije ostavljeno")}</p>
      <p><strong>Stranica:</strong> ${escapeHtml(page)}</p>
      <p><strong>Poslato:</strong> ${escapeHtml(submittedAt)}</p>
      <hr style="margin: 20px 0; border: 0; border-top: 1px solid #ddd5ca;" />
      <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
    </div>
  `;

  try {
    if (resend && feedbackFromEmail) {
      await resend.emails.send({
        from: feedbackFromEmail,
        to: feedbackToEmail,
        subject: `[WarEra Trener] ${subject}`,
        text,
        html,
        replyTo: feedbackToEmail,
      });
    } else {
      await sendMailWithSendmail({
        from: feedbackFromEmail || `WarEra Trener <noreply@${process.env.FEEDBACK_FALLBACK_DOMAIN || "localhost"}>`,
        to: feedbackToEmail,
        subject: `[WarEra Trener] ${subject}`,
        text,
        html,
      });
    }

    sendJson(res, 200, { ok: true });
  } catch (error) {
    console.error("[trainer] feedback send failed", error);
    sendJson(res, 500, { error: "Poruka nije poslata. Probaj ponovo za minut." });
  }
}

async function handleWealthSnapshot(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!allowApiRequest(req, res, "/api/wealth-snapshot")) {
    return;
  }

  let payload;

  try {
    payload = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: "Neispravan JSON payload." });
    return;
  }

  const requestedUserId = sanitizeBodyText(payload.userId, 80);
  if (!requestedUserId) {
    sendJson(res, 400, { error: "Neispravan wealth snapshot." });
    return;
  }

  let verifiedProfile;
  try {
    verifiedProfile = await warEraVerifier.fetchVerifiedProfile(requestedUserId);
  } catch (error) {
    console.error("[trainer] wealth verification failed", error);
    sendJson(res, 502, { error: "WarEra trenutno ne može da potvrdi podatke." });
    return;
  }
  const snapshot = {
    userId: verifiedProfile.userId,
    username: verifiedProfile.username,
    date: todayKey(),
    capturedAt: verifiedProfile.verifiedAt,
    wealth: verifiedProfile.wealth,
  };

  const history = await enqueueWealthWrite(async () => {
    const currentSnapshots = await readWealthSnapshots();
    const nextSnapshots = compactWealthSnapshots(upsertDailyWealthSnapshot(currentSnapshots, snapshot));
    await writeWealthSnapshots(nextSnapshots);
    return publicWealthHistory(nextSnapshots, snapshot.userId);
  });
  await profileViewStore.record(verifiedProfile);
  sendJson(res, 200, { ok: true, history });
}

async function handleWealthHistory(req, res, requestUrl) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!checkRateLimit(req, res, "/api/wealth-history")) {
    return;
  }

  const userId = requestUrl.searchParams.get("userId")?.trim();
  if (!userId) {
    sendJson(res, 400, { error: "userId je obavezan." });
    return;
  }

  let spySnapshots = [];
  if (process.env.SPYWARERA_ENABLED !== "false") {
    try {
      spySnapshots = await spyWealthClient.fetchHistory(userId);
    } catch (error) {
      logEvent("spywarera_wealth_unavailable", { reason: error instanceof Error ? error.message : "unknown" });
    }
  }

  const history = await enqueueWealthWrite(async () => {
    const currentSnapshots = await readWealthSnapshots();
    const mergedSnapshots = compactWealthSnapshots(mergeMissingSpySnapshots(currentSnapshots, spySnapshots, userId));
    const currentKeys = new Set(currentSnapshots.map((snapshot) => `${snapshot.userId}:${snapshot.date}:${snapshot.source || "local"}`));
    const historyChanged = mergedSnapshots.some((snapshot) => !currentKeys.has(`${snapshot.userId}:${snapshot.date}:${snapshot.source || "local"}`));
    if (historyChanged) {
      await writeWealthSnapshots(mergedSnapshots);
    }
    return publicWealthHistory(mergedSnapshots, userId);
  });
  sendJson(res, 200, { history });
}

async function handleProfileViews(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!checkRateLimit(req, res, "/api/profile-views")) {
    return;
  }
  if (!bearerTokenMatches(req, adminStatsToken)) {
    sendJson(res, 403, { error: "Admin token je obavezan." });
    return;
  }

  res.setHeader("Cache-Control", "no-store");
  sendJson(res, 200, { views: await profileViewStore.list() });
}

async function handleMarketHistory(req, res, requestUrl) {
  if (req.method === "GET") {
    if (!checkRateLimit(req, res, "/api/market-history")) {
      return;
    }

    const requestedItems = String(requestUrl.searchParams.get("items") || "")
      .split(",")
      .map((item) => sanitizeHeaderText(item, 40))
      .filter(Boolean)
      .slice(0, 12);
    const snapshots = await readMarketSnapshots();
    const history = snapshots.slice(-90).map((snapshot) => ({
      date: snapshot.date,
      capturedAt: snapshot.capturedAt,
      prices: requestedItems.length
        ? Object.fromEntries(requestedItems.filter((item) => snapshot.prices[item] !== undefined).map((item) => [item, snapshot.prices[item]]))
        : snapshot.prices,
    }));
    sendJson(res, 200, { history });
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  if (!allowApiRequest(req, res, "/api/market-history")) {
    return;
  }

  try {
    await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: "Podaci o cenama nisu ispravni." });
    return;
  }

  let snapshot;
  try {
    const verifiedPrices = await warEraVerifier.fetchVerifiedPrices();
    snapshot = { date: todayKey(), capturedAt: new Date().toISOString(), prices: verifiedPrices };
  } catch (error) {
    console.error("[trainer] market verification failed", error);
    sendJson(res, 502, { error: "WarEra trenutno ne može da potvrdi cene." });
    return;
  }
  const history = await enqueueMarketWrite(async () => {
    const snapshots = await readMarketSnapshots();
    const withoutToday = snapshots.filter((item) => item.date !== snapshot.date);
    const next = [...withoutToday, snapshot]
      .sort((left, right) => String(left.date).localeCompare(String(right.date)))
      .slice(-MAX_MARKET_SNAPSHOT_DAYS);
    await writeMarketSnapshots(next);
    return next.slice(-90);
  });
  sendJson(res, 200, { ok: true, history });
}

async function serveAppAsset(req, res, pathname) {
  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname);
  } catch {
    sendJson(res, 400, { error: "Invalid path." });
    return;
  }

  if (relativePath === "/") {
    relativePath = "/index.html";
  }

  const cleanedPath = normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
  let targetPath = join(distDir, cleanedPath);

  const requestedExtension = extname(cleanedPath).toLowerCase();
  if (!(await fileExists(targetPath)) || cleanedPath.endsWith("/")) {
    if (requestedExtension && cleanedPath !== "/index.html") {
      sendJson(res, 404, { error: "Not found." });
      return;
    }
    targetPath = indexFile;
  }

  if (!targetPath.startsWith(distDir)) {
    sendJson(res, 403, { error: "Forbidden." });
    return;
  }

  if (targetPath === indexFile) {
    await serveAppDocument(req, res, pathname);
    return;
  }

  const extension = extname(targetPath).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", mimeTypes.get(extension) || "application/octet-stream");
  if (cleanedPath.startsWith("/assets/")) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else if (extension === ".html") {
    res.setHeader("Cache-Control", "no-cache");
  }

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  const stream = createReadStream(targetPath);
  stream.on("error", (error) => {
    console.error("[trainer] asset stream failed", error);
    if (!res.headersSent) {
      sendJson(res, error.code === "ENOENT" ? 404 : 500, { error: "Asset nije dostupan." });
      return;
    }
    res.destroy(error);
  });
  req.on("aborted", () => stream.destroy());
  const acceptsGzip = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(String(req.headers["accept-encoding"] || ""));
  const compressible = extension === ".css" || extension === ".js" || extension === ".json" || extension === ".svg" || extension === ".txt";
  if (acceptsGzip && compressible) {
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    const gzip = createGzip({ level: 6 });
    gzip.on("error", (error) => res.destroy(error));
    stream.pipe(gzip).pipe(res);
    return;
  }
  stream.pipe(res);
}

const publicOrigin = "https://trener.e-srbija.org";

function appDocumentMetadata(pathname) {
  if (pathname === "/" || pathname === "/index.html") {
    return {
      status: 200,
      title: "WarEra Trener",
      description: "Unesi WarEra ime i proveri koje ulaganje sada najviše pomaže tvom nalogu.",
      robots: "index,follow",
      canonical: `${publicOrigin}/`,
      fallback: "<main><h1>WarEra Trener</h1><p>Pronađi svoj WarEra profil i dobiješ jasan sledeći korak za razvoj naloga.</p></main>",
    };
  }
  if (pathname === "/vodic") {
    return {
      status: 200,
      title: "Vodič za WarEra ekonomiju | WarEra Trener",
      description: "Praktičan vodič kroz misije, firme, automatizaciju, market i bezbedno planiranje WarEra naloga.",
      robots: "index,follow",
      canonical: `${publicOrigin}/vodic`,
      fallback: "<main><h1>Vodič za WarEra ekonomiju</h1><p>Počni od misija i otključavanja marketa, zatim izgradi povezane firme i ulaži u automatizaciju. Trener koristi aktuelna WarEra pravila i cene da predlog prilagodi profilu.</p><h2>Redosled razvoja</h2><ol><li>Završi dostupne misije i skupljaj XP.</li><li>Pokreni concrete i limestone lanac.</li><li>Ulaži u stabilnu automatizaciju pre sporednih kupovina.</li><li>Na marketu računaj ukupan trošak i naknade.</li></ol></main>",
    };
  }
  if (pathname === "/privatnost") {
    return {
      status: 200,
      title: "Privatnost | WarEra Trener",
      description: "Kako WarEra Trener obrađuje javne podatke profila, lokalna podešavanja, analitiku i povratne informacije.",
      robots: "index,follow",
      canonical: `${publicOrigin}/privatnost`,
      fallback: "<main><h1>Privatnost</h1><p>WarEra Trener koristi javne podatke profila za izračunavanje preporuka. API ključ ostaje u pregledaču. Server čuva ograničenu istoriju potvrđenih snapshot-a i agregiranu statistiku korišćenja.</p></main>",
    };
  }
  if (/^\/[^/]+\/?$/.test(pathname)) {
    return {
      status: 200,
      title: "WarEra profil | WarEra Trener",
      description: "Personalizovana analiza javnog WarEra profila.",
      robots: "noindex,follow",
      canonical: `${publicOrigin}/`,
      fallback: "<main><h1>WarEra profil</h1><p>Učitavam aktuelne podatke i pripremam preporuku.</p></main>",
    };
  }
  return {
    status: 404,
    title: "Stranica nije pronađena | WarEra Trener",
    description: "Tražena stranica ne postoji.",
    robots: "noindex,nofollow",
    canonical: `${publicOrigin}/`,
    fallback: "<main><h1>Stranica nije pronađena</h1><p>Vrati se na početnu stranu i potraži WarEra profil.</p></main>",
  };
}

function replaceMetaContent(document, attribute, value, content) {
  const pattern = new RegExp(`<meta([^>]*${attribute}=["']${value}["'][^>]*)content=["'][^"']*["']([^>]*)>`, "i");
  return document.replace(pattern, `<meta$1content="${content}"$2>`);
}

async function serveAppDocument(req, res, pathname) {
  const metadata = appDocumentMetadata(pathname);
  let document = await readFile(indexFile, "utf8");
  document = document
    .replace(/<title>[^<]*<\/title>/i, `<title>${metadata.title}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${metadata.canonical}" />`)
    .replace("<!--APP_FALLBACK-->", metadata.fallback);
  document = replaceMetaContent(document, "name", "description", metadata.description);
  document = replaceMetaContent(document, "name", "robots", metadata.robots);
  document = replaceMetaContent(document, "property", "og:title", metadata.title);
  document = replaceMetaContent(document, "property", "og:description", metadata.description);
  document = replaceMetaContent(document, "property", "og:url", metadata.canonical);
  document = replaceMetaContent(document, "name", "twitter:title", metadata.title);
  document = replaceMetaContent(document, "name", "twitter:description", metadata.description);

  res.statusCode = metadata.status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(document);
}

async function fileExists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function readJsonBody(req) {
  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.startsWith("application/json")) {
    throw new Error("Unsupported content type.");
  }

  const contentLength = Number(req.headers["content-length"] || 0);
  if (contentLength > MAX_JSON_BODY_BYTES) {
    throw new Error("Payload too large.");
  }

  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    totalBytes += buffer.byteLength;
    if (totalBytes > MAX_JSON_BODY_BYTES) {
      throw new Error("Payload too large.");
    }
    chunks.push(buffer);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  const payload = JSON.parse(raw || "{}");
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Payload must be an object.");
  }
  return payload;
}

function sendJson(res, status, body) {
  if (res.writableEnded) {
    return;
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readAnalyticsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.origin : "";
  } catch {
    return "";
  }
}

// The Plausible instance the build reports to; it must match VITE_PLAUSIBLE_API_HOST.
const analyticsOrigin = readAnalyticsOrigin(process.env.ANALYTICS_ORIGIN?.trim() || "");
const analyticsSource = analyticsOrigin ? ` ${analyticsOrigin}` : "";

function applySecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      `connect-src 'self' https://api2.warera.io${analyticsSource}`,
      `script-src 'self'${analyticsSource} 'sha256-V3oyvBbGGCSrYCjeWf0Nz47fSlxgjr/zkD2twJRyKck='`,
      "img-src 'self' data: https://app.warera.io https://api2.warera.io https://media.warera.io https://cdn.discordapp.com https://media.discordapp.net",
      "style-src 'self' 'unsafe-inline'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  );
}

function checkRateLimit(req, res, route) {
  const config = RATE_LIMITS.get(route);
  if (!config) {
    return true;
  }

  const key = `${route}:${requestIp(req, { trustProxy })}`;
  const result = rateLimiter.check(key, config.limit);
  if (!result.allowed) {
    res.setHeader("Retry-After", String(result.retryAfterSeconds));
    sendJson(res, 429, { error: "Previše zahteva. Sačekaj malo pa probaj ponovo." });
    return false;
  }

  return true;
}

function isSameOrigin(req) {
  const host = String(req.headers.host || "");
  const origin = req.headers.origin ? new URL(String(req.headers.origin)).host : null;
  if (origin) {
    return origin === host;
  }

  const referer = req.headers.referer ? new URL(String(req.headers.referer)).host : null;
  return Boolean(referer) && referer === host;
}

function allowApiRequest(req, res, route) {
  if (!checkRateLimit(req, res, route)) {
    return false;
  }

  try {
    if (!isSameOrigin(req)) {
      sendJson(res, 403, { error: "Cross-site zahtev nije dozvoljen." });
      return false;
    }
  } catch {
    sendJson(res, 403, { error: "Neispravan origin." });
    return false;
  }

  return true;
}

function sanitizeHeaderText(value, maxLength) {
  return typeof value === "string" ? value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength) : "";
}

function sanitizeBodyText(value, maxLength) {
  return typeof value === "string" ? value.split(String.fromCharCode(0)).join("").trim().slice(0, maxLength) : "";
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function readMarketSnapshots() {
  let raw = "";
  try {
    raw = await readFile(marketSnapshotsFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter((item) => item && item.date && item.capturedAt && item.prices && typeof item.prices === "object")
    .sort((left, right) => String(left.date).localeCompare(String(right.date)))
    .slice(-MAX_MARKET_SNAPSHOT_DAYS);
}

function enqueueMarketWrite(task) {
  const next = marketWriteQueue.then(task, task);
  marketWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function writeMarketSnapshots(snapshots) {
  await mkdir(dataDir, { recursive: true });
  const body = snapshots.map((snapshot) => JSON.stringify(snapshot)).join("\n");
  const tempFile = `${marketSnapshotsFile}.${process.pid}.tmp`;
  await writeFile(tempFile, body ? `${body}\n` : "", "utf8");
  await rename(tempFile, marketSnapshotsFile);
}

async function readWealthSnapshots() {
  let raw = "";

  try {
    raw = await readFile(wealthSnapshotsFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }

  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter((item) => item && item.userId && item.date && item.wealth);
}

function upsertDailyWealthSnapshot(snapshots, snapshot) {
  const withoutSameDay = snapshots.filter((item) => !(item.userId === snapshot.userId && item.date === snapshot.date));
  return [...withoutSameDay, snapshot].sort((left, right) => {
    const userCompare = String(left.userId).localeCompare(String(right.userId));
    return userCompare || String(left.date).localeCompare(String(right.date));
  });
}

function compactWealthSnapshots(snapshots) {
  const rowsByUser = new Map();
  for (const snapshot of snapshots) {
    const rows = rowsByUser.get(snapshot.userId) ?? [];
    rows.push(snapshot);
    rowsByUser.set(snapshot.userId, rows);
  }

  const users = [...rowsByUser.entries()]
    .map(([userId, rows]) => ({
      userId,
      rows: rows.sort((left, right) => String(left.date).localeCompare(String(right.date))).slice(-90),
      latest: rows.at(-1)?.capturedAt ?? rows.at(-1)?.date ?? "",
    }))
    .sort((left, right) => String(right.latest).localeCompare(String(left.latest)))
    .slice(0, MAX_WEALTH_SNAPSHOT_USERS);

  return users
    .flatMap((entry) => entry.rows)
    .sort((left, right) => {
      const userCompare = String(left.userId).localeCompare(String(right.userId));
      return userCompare || String(left.date).localeCompare(String(right.date));
    })
    .slice(-MAX_WEALTH_SNAPSHOT_ROWS);
}

function enqueueWealthWrite(task) {
  const next = wealthWriteQueue.then(task, task);
  wealthWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function writeWealthSnapshots(snapshots) {
  await mkdir(dataDir, { recursive: true });
  const body = snapshots.map((snapshot) => JSON.stringify(snapshot)).join("\n");
  const tempFile = `${wealthSnapshotsFile}.${process.pid}.tmp`;
  await writeFile(tempFile, body ? `${body}\n` : "", "utf8");
  await rename(tempFile, wealthSnapshotsFile);
}

function publicWealthHistory(snapshots, userId) {
  return snapshots
    .filter((snapshot) => snapshot.userId === userId)
    .sort((left, right) => String(left.date).localeCompare(String(right.date)))
    .slice(-90)
    .map((snapshot) => ({
      date: snapshot.date,
      capturedAt: snapshot.capturedAt,
      wealth: snapshot.wealth,
      source: snapshot.source === "spywarera" ? "spywarera" : "local",
    }));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendMailWithSendmail({ from, to, subject, text, html }, { spawnImpl = spawn, candidates } = {}) {
  const sendmailPath = await findSendmailBinary({ candidates });
  const envelopeFrom = extractEmailAddress(from);

  if (!sendmailPath) {
    throw new Error("Sendmail binary is not available.");
  }

  const boundary = `warera-trener-${Date.now()}`;
  const payload = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeMimeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    text,
    "",
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    html,
    "",
    `--${boundary}--`,
    "",
  ].join("\n");

  await new Promise((resolve, reject) => {
    const args = ["-t", "-i"];

    if (envelopeFrom) {
      args.push("-f", envelopeFrom);
    }

    const child = spawnImpl(sendmailPath, args);

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(stderr || `sendmail exited with code ${code}`));
    });

    child.stdin.end(payload);
  });
}

function encodeMimeHeader(value) {
  const safeValue = sanitizeHeaderText(value, 240);
  if ([...safeValue].every((char) => {
    const code = char.charCodeAt(0);
    return code >= 32 && code <= 126;
  })) {
    return safeValue;
  }

  return `=?UTF-8?B?${Buffer.from(safeValue, "utf8").toString("base64")}?=`;
}

export async function findSendmailBinary({ candidates = ["/usr/sbin/sendmail", "/usr/lib/sendmail", "sendmail"], exists = existsSync } = {}) {

  for (const candidate of candidates) {
    if (!candidate.includes("/")) {
      return candidate;
    }

    if (exists(candidate)) {
      return candidate;
    }
  }

  return null;
}

function extractEmailAddress(value) {
  const match = value.match(/<([^>]+)>/);
  return match?.[1] || value;
}
