import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import { loadScriptEnv } from "./env-loader";
import { SEED_PRODUCTS, type SeedProduct } from "./products-data";

loadScriptEnv();

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;
const FOLDER = process.env.CLOUDINARY_FOLDER || "califnco/products";

const WIKIMEDIA_USER_AGENT =
  process.env.WIKIMEDIA_USER_AGENT ||
  "CalifncoCatalogUploader/1.0 (https://github.com/califnco-app; contact: admin@califnco.com)";

const LOCAL_IMAGES_DIR = path.resolve(__dirname, "product-images");
const SOURCES_JSON_PATH = path.resolve(__dirname, "image-sources.json");
const MANIFEST_PATH = path.resolve(__dirname, "cloudinary-manifest.json");
const VERIFICATION_MD_PATH = path.resolve(__dirname, "image-verification-list.md");

/** Short fallback search terms per category (work far better than 8-word queries) */
const CATEGORY_SEARCH_FALLBACKS: Record<SeedProduct["category"], string[]> = {
  purifiers: ["reverse osmosis water purifier", "water purifier", "water filter system"],
  dispensers: ["water dispenser", "water cooler"],
  pumps: ["booster pump", "diaphragm water pump", "water pump"],
  filters: ["water filter cartridge", "water filter", "carbon filter"],
  spares: ["solenoid valve", "plumbing ball valve", "kitchen faucet"],
};

/**
 * Curated Wikimedia Commons category pools (used automatically if full-text
 * CirrusSearch returns `cirrussearch-too-busy-error` or zero results).
 */
const CATEGORY_COMMONS_POOLS: Record<SeedProduct["category"], string[]> = {
  purifiers: ["Reverse_osmosis", "Water_purification"],
  dispensers: ["Water_dispensers", "Water_coolers", "Drinking_fountains"],
  pumps: ["Booster_pumps", "Diaphragm_pumps", "Centrifugal_pumps", "Water_pumps"],
  filters: ["Water_filters", "Carbon_filters", "Ultrafiltration"],
  spares: ["Solenoid_valves", "Check_valves", "Ball_valves", "Taps", "Valves"],
};

const SKIP_TITLE_PATTERNS = [
  /diagram/i,
  /schema/i,
  /chart/i,
  /logo/i,
  /icon/i,
  /nara\s*-/i,
  /\b19[0-8]\d\b/,
  /essay/i,
  /jeep/i,
  /oil tanker/i,
  /rebreather/i,
  /dinosaur/i,
  /george w\. bush/i,
  /quarry/i,
  /drawing/i,
  /patent/i,
  /blueprint/i,
];

interface ImageSourceEntry {
  url: string;
  license?: string;
  attribution?: string;
  queryUsed?: string;
}

interface ManifestEntry {
  id: string;
  sku: string;
  name: string;
  category: string;
  cloudinaryUrl: string;
  publicId: string;
  sourceType: "local" | "source-url" | "pexels" | "unsplash" | "wikimedia";
  sourceDetail: string;
  license: string;
}

interface WikimediaPage {
  title?: string;
  imageinfo?: {
    thumburl?: string;
    url?: string;
    mime?: string;
    width?: number;
    height?: number;
    extmetadata?: { LicenseShortName?: { value?: string } };
  }[];
}

interface WikimediaApiResponse {
  error?: { code?: string; info?: string };
  warnings?: Record<string, unknown>;
  query?: { pages?: Record<string, WikimediaPage> };
}

let cirrusSearchUnavailable = false;
const categoryPoolCache = new Map<string, ImageSourceEntry[]>();
const usedWikimediaTitles = new Set<string>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findLocalImage(sku: string, id: string): string | null {
  if (!fs.existsSync(LOCAL_IMAGES_DIR)) return null;
  const exts = [".jpg", ".jpeg", ".png", ".webp"];
  for (const base of [sku, id]) {
    for (const ext of exts) {
      const candidate = path.join(LOCAL_IMAGES_DIR, `${base}${ext}`);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function loadCustomSources(): Record<string, ImageSourceEntry> {
  if (!fs.existsSync(SOURCES_JSON_PATH)) return {};
  return JSON.parse(fs.readFileSync(SOURCES_JSON_PATH, "utf8")) as Record<
    string,
    ImageSourceEntry
  >;
}

function loadExistingManifest(): Record<string, ManifestEntry> {
  if (!fs.existsSync(MANIFEST_PATH)) return {};
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as Record<
    string,
    ManifestEntry
  >;
}

async function fetchJsonWithRetry(
  url: string,
  headers: Record<string, string>,
  label: string
): Promise<{ ok: boolean; status: number; statusText: string; data: unknown; raw?: string }> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { headers });
      const raw = await res.text();
      if (res.status === 429 || res.status >= 500) {
        console.warn(`[${label}] HTTP ${res.status} ${res.statusText} (attempt ${attempt}/2)`);
        if (attempt < 2) {
          await sleep(1200 * attempt);
          continue;
        }
      }
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          statusText: res.statusText,
          data: null,
          raw: raw.slice(0, 240),
        };
      }
      try {
        return {
          ok: true,
          status: res.status,
          statusText: res.statusText,
          data: JSON.parse(raw),
        };
      } catch {
        return {
          ok: false,
          status: res.status,
          statusText: "Invalid JSON",
          data: null,
          raw: raw.slice(0, 240),
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[${label}] Network error (attempt ${attempt}/2): ${msg}`);
      if (attempt < 2) {
        await sleep(800);
        continue;
      }
      return { ok: false, status: 0, statusText: msg, data: null };
    }
  }
  return { ok: false, status: 0, statusText: "Exhausted retries", data: null };
}

function extractValidWikimediaEntries(
  pages: Record<string, WikimediaPage> | undefined,
  queryLabel: string
): ImageSourceEntry[] {
  const results: ImageSourceEntry[] = [];
  for (const page of Object.values(pages || {})) {
    const title = page.title || "";
    if (!title || SKIP_TITLE_PATTERNS.some((re) => re.test(title))) continue;
    const info = page.imageinfo?.[0];
    if (!info) continue;
    if (!info.mime || !/^image\/(jpeg|png|webp)$/.test(info.mime)) continue;
    const url = info.thumburl || info.url;
    if (!url) continue;
    results.push({
      url,
      license: info.extmetadata?.LicenseShortName?.value || "Wikimedia Commons",
      attribution: title,
      queryUsed: queryLabel,
    });
  }
  return results;
}

async function searchWikimediaOnce(query: string): Promise<ImageSourceEntry | null> {
  const endpoint =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search" +
    `&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&gsrnamespace=6&gsrlimit=10` +
    "&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000";

  const resp = await fetchJsonWithRetry(
    endpoint,
    { "User-Agent": WIKIMEDIA_USER_AGENT },
    "wikimedia:search"
  );

  if (!resp.ok) {
    console.error(
      `[wikimedia:search] Failed for "${query}" — HTTP ${resp.status} ${resp.statusText}${resp.raw ? ` | ${resp.raw}` : ""}`
    );
    return null;
  }

  const data = resp.data as WikimediaApiResponse;
  if (data.error) {
    console.error(
      `[wikimedia:search] API error for "${query}" — ${data.error.code || "unknown"}: ${data.error.info || ""}`
    );
    if (data.error.code === "cirrussearch-too-busy-error") {
      cirrusSearchUnavailable = true;
      console.warn(
        "[wikimedia:search] CirrusSearch is currently throttled; switching to Wikimedia categorymembers fallback."
      );
    }
    return null;
  }

  const entries = extractValidWikimediaEntries(data.query?.pages, `search:${query}`);
  const fresh = entries.find((e) => !usedWikimediaTitles.has(e.attribution || ""));
  const picked = fresh || entries[0] || null;
  if (picked?.attribution) usedWikimediaTitles.add(picked.attribution);
  return picked;
}

async function getCategoryPool(category: SeedProduct["category"]): Promise<ImageSourceEntry[]> {
  const cached = categoryPoolCache.get(category);
  if (cached) return cached;

  const collected: ImageSourceEntry[] = [];
  const seen = new Set<string>();
  const commonsCategories = CATEGORY_COMMONS_POOLS[category];

  for (const catName of commonsCategories) {
    const endpoint =
      "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers" +
      `&gcmtitle=${encodeURIComponent(`Category:${catName}`)}&gcmtype=file&gcmlimit=40` +
      "&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1000";

    const resp = await fetchJsonWithRetry(
      endpoint,
      { "User-Agent": WIKIMEDIA_USER_AGENT },
      "wikimedia:category"
    );

    if (!resp.ok) {
      console.error(
        `[wikimedia:category] Failed for Category:${catName} — HTTP ${resp.status} ${resp.statusText}${resp.raw ? ` | ${resp.raw}` : ""}`
      );
      continue;
    }

    const data = resp.data as WikimediaApiResponse;
    if (data.error) {
      console.error(
        `[wikimedia:category] API error for Category:${catName} — ${data.error.code || "unknown"}: ${data.error.info || ""}`
      );
      continue;
    }

    const entries = extractValidWikimediaEntries(data.query?.pages, `category:${catName}`);
    for (const entry of entries) {
      const key = entry.attribution || entry.url;
      if (!seen.has(key)) {
        seen.add(key);
        collected.push(entry);
      }
    }
    await sleep(150);
  }

  categoryPoolCache.set(category, collected);
  return collected;
}

function buildShortKeywords(prod: SeedProduct): string[] {
  const terms = new Set<string>();
  const cleanName = prod.name
    .toLowerCase()
    .replace(/califnco|ro\+uv\+uf\+tds|ro\+uv\+copper|ro\+uv\+zinc\+copper/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !["with", "from", "plus", "mini", "home", "unit", "pack", "roll"].includes(w));
  cleanName.forEach((w) => terms.add(w));
  return Array.from(terms);
}

async function fetchWikimediaUrl(prod: SeedProduct): Promise<ImageSourceEntry | null> {
  // 1) Try full-text search (concise category terms if long query misses)
  if (!cirrusSearchUnavailable) {
    const queries = [prod.imageSearchQuery, ...CATEGORY_SEARCH_FALLBACKS[prod.category]];
    for (const q of queries) {
      const found = await searchWikimediaOnce(q);
      if (found) return found;
      if (cirrusSearchUnavailable) break;
      await sleep(150);
    }
  }

  // 2) Fallback: curated Wikimedia Commons category pool (bypasses CirrusSearch)
  const pool = await getCategoryPool(prod.category);
  if (pool.length === 0) {
    console.warn(`[wikimedia] Empty category pool for "${prod.category}".`);
    return null;
  }

  const keywords = buildShortKeywords(prod);
  const score = (entry: ImageSourceEntry): number => {
    const t = (entry.attribution || "").toLowerCase();
    let s = 0;
    for (const kw of keywords) {
      if (t.includes(kw)) s += 2;
    }
    if (!usedWikimediaTitles.has(entry.attribution || "")) s += 100;
    return s;
  };

  const ranked = [...pool].sort((a, b) => score(b) - score(a));
  const picked = ranked[0] || null;
  if (picked?.attribution) usedWikimediaTitles.add(picked.attribution);
  return picked;
}

async function fetchPexelsUrl(query: string): Promise<ImageSourceEntry | null> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) {
    console.error("[pexels] Missing PEXELS_API_KEY in admin/.env.");
    return null;
  }
  const resp = await fetchJsonWithRetry(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&orientation=square`,
    { Authorization: key },
    "pexels"
  );
  if (!resp.ok) {
    console.error(`[pexels] HTTP ${resp.status} ${resp.statusText} for "${query}"`);
    return null;
  }
  const data = resp.data as {
    photos?: { src?: { large?: string }; photographer?: string; url?: string }[];
  };
  const photo = data.photos?.[0];
  if (!photo?.src?.large) return null;
  return {
    url: photo.src.large,
    license: "Pexels License (free to use)",
    attribution: `${photo.photographer || "Pexels contributor"} (${photo.url || ""})`,
  };
}

async function fetchUnsplashUrl(query: string): Promise<ImageSourceEntry | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    console.error("[unsplash] Missing UNSPLASH_ACCESS_KEY in admin/.env.");
    return null;
  }
  const resp = await fetchJsonWithRetry(
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1`,
    { Authorization: `Client-ID ${key}` },
    "unsplash"
  );
  if (!resp.ok) {
    console.error(`[unsplash] HTTP ${resp.status} ${resp.statusText} for "${query}"`);
    return null;
  }
  const data = resp.data as {
    results?: {
      urls?: { regular?: string };
      user?: { name?: string };
      links?: { html?: string };
    }[];
  };
  const photo = data.results?.[0];
  if (!photo?.urls?.regular) return null;
  return {
    url: photo.urls.regular,
    license: "Unsplash License (free to use)",
    attribution: `${photo.user?.name || "Unsplash contributor"} (${photo.links?.html || ""})`,
  };
}

function writeVerificationMarkdown(manifest: Record<string, ManifestEntry>): void {
  const lines: string[] = [
    "# Product Image Verification List",
    "",
    "Review each uploaded Cloudinary image against the product name and expected subject.",
    "To replace any image, drop a matching file at `admin/scripts/product-images/<SKU>.jpg`",
    "(or set its URL in `admin/scripts/image-sources.json`) and re-run:",
    "",
    "```bash",
    "npm run upload:images -- --sku=CAL-PUR-001",
    "npm run seed:products",
    "```",
    "",
    "| SKU | Product Name | Category | Expected Subject | Source File / License | Cloudinary URL | Status |",
    "|---|---|---|---|---|---|---|",
  ];

  for (const prod of SEED_PRODUCTS) {
    const entry = manifest[prod.id];
    const urlCell = entry ? `[View](${entry.cloudinaryUrl})` : "Pending upload";
    const licenseCell = entry
      ? `${entry.sourceType}: \`${entry.sourceDetail}\` (${entry.license})`
      : `Query: \`${prod.imageSearchQuery}\``;
    const status = entry ? "Uploaded" : "Needs image";
    lines.push(
      `| \`${prod.sku}\` | ${prod.name} | ${prod.category} | ${prod.imageSubject} | ${licenseCell} | ${urlCell} | ${status} |`
    );
  }

  fs.writeFileSync(VERIFICATION_MD_PATH, lines.join("\n") + "\n", "utf8");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");

  if (!dryRun && (!CLOUD_NAME || !API_KEY || !API_SECRET)) {
    console.error(
      "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in admin/.env (or .env.local)."
    );
    process.exit(1);
  }

  if (CLOUD_NAME && API_KEY && API_SECRET) {
    cloudinary.config({
      cloud_name: CLOUD_NAME,
      api_key: API_KEY,
      api_secret: API_SECRET,
      secure: true,
    });
  }

  const skuArg = args.find((a) => a.startsWith("--sku="))?.split("=")[1];
  const skuSet = skuArg
    ? new Set(
        skuArg
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : null;
  const limitArg = Number(args.find((a) => a.startsWith("--limit="))?.split("=")[1] || "0");

  const fetchMode = args.includes("--fetch-wikimedia")
    ? "wikimedia"
    : args.includes("--fetch-pexels")
      ? "pexels"
      : args.includes("--fetch-unsplash")
        ? "unsplash"
        : null;
  const force = args.includes("--force") || Boolean(skuSet);

  const customSources = loadCustomSources();
  const manifest = loadExistingManifest();

  // Track already-used Wikimedia titles from previous runs so re-runs stay unique
  for (const entry of Object.values(manifest)) {
    if (entry.sourceType === "wikimedia" && entry.sourceDetail) {
      usedWikimediaTitles.add(entry.sourceDetail);
    }
  }

  let targets = skuSet
    ? SEED_PRODUCTS.filter((p) => skuSet.has(p.sku) || skuSet.has(p.id))
    : SEED_PRODUCTS;

  if (limitArg > 0) {
    targets = targets.slice(0, limitArg);
  }

  if (targets.length === 0) {
    console.error(`No product found matching --sku=${skuArg}`);
    process.exit(1);
  }

  let uploaded = 0;
  let skipped = 0;
  let missing = 0;

  for (const prod of targets) {
    if (!force && manifest[prod.id]?.cloudinaryUrl) {
      skipped++;
      continue;
    }

    const localPath = findLocalImage(prod.sku, prod.id);
    const custom = customSources[prod.id] || customSources[prod.sku];

    let targetInput: string | null = null;
    let sourceType: ManifestEntry["sourceType"] = "local";
    let sourceDetail = "";
    let license = "Verified local free-to-use asset";

    if (localPath) {
      targetInput = localPath;
      sourceType = "local";
      sourceDetail = path.basename(localPath);
    } else if (custom?.url) {
      targetInput = custom.url;
      sourceType = "source-url";
      sourceDetail = custom.attribution || custom.url;
      license = custom.license || "Custom free-to-use URL";
    } else if (fetchMode === "pexels") {
      const found =
        (await fetchPexelsUrl(prod.imageSearchQuery)) ||
        (await fetchPexelsUrl(CATEGORY_SEARCH_FALLBACKS[prod.category][0]!));
      if (found) {
        targetInput = found.url;
        sourceType = "pexels";
        sourceDetail = found.attribution || found.url;
        license = found.license || "Pexels License";
      }
    } else if (fetchMode === "unsplash") {
      const found =
        (await fetchUnsplashUrl(prod.imageSearchQuery)) ||
        (await fetchUnsplashUrl(CATEGORY_SEARCH_FALLBACKS[prod.category][0]!));
      if (found) {
        targetInput = found.url;
        sourceType = "unsplash";
        sourceDetail = found.attribution || found.url;
        license = found.license || "Unsplash License";
      }
    } else if (fetchMode === "wikimedia") {
      const found = await fetchWikimediaUrl(prod);
      if (found) {
        targetInput = found.url;
        sourceType = "wikimedia";
        sourceDetail = found.attribution || found.url;
        license = found.license || "Wikimedia Commons";
      }
    }

    if (!targetInput) {
      console.warn(
        `[missing] ${prod.sku} — ${prod.name} (place image in product-images/${prod.sku}.jpg or pass --fetch-pexels / --fetch-unsplash / --fetch-wikimedia)`
      );
      missing++;
      continue;
    }

    if (dryRun) {
      console.log(
        `[dry-run] ${prod.sku} -> (${sourceType}) ${sourceDetail} | ${targetInput}`
      );
      uploaded++;
      continue;
    }

    try {
      let result: { secure_url: string; public_id: string };
      const uploadOptions = {
        folder: FOLDER,
        public_id: prod.sku.toLowerCase(),
        overwrite: true,
        resource_type: "image" as const,
        transformation: [
          { width: 900, height: 900, crop: "limit" },
          { quality: "auto", fetch_format: "auto" },
        ],
      };

      if (targetInput.startsWith("http://") || targetInput.startsWith("https://")) {
        const imgRes = await fetch(targetInput, {
          headers: { "User-Agent": WIKIMEDIA_USER_AGENT },
        });
        if (!imgRes.ok) {
          throw new Error(`HTTP ${imgRes.status} ${imgRes.statusText} downloading ${targetInput}`);
        }
        const buf = Buffer.from(await imgRes.arrayBuffer());
        result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, res) => {
            if (err || !res) return reject(err || new Error("Empty Cloudinary response"));
            resolve(res);
          });
          stream.end(buf);
        });
        await sleep(300);
      } else {
        result = await cloudinary.uploader.upload(targetInput, uploadOptions);
      }

      manifest[prod.id] = {
        id: prod.id,
        sku: prod.sku,
        name: prod.name,
        category: prod.category,
        cloudinaryUrl: result.secure_url,
        publicId: result.public_id,
        sourceType,
        sourceDetail,
        license,
      };
      uploaded++;
      console.log(`[ok] ${prod.sku} (${sourceType}: ${sourceDetail}) -> ${result.secure_url}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : JSON.stringify(err);
      console.error(`[error] Failed uploading ${prod.sku} from ${targetInput}: ${msg}`);
      missing++;
    }
  }

  if (!dryRun) {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
    writeVerificationMarkdown(manifest);
  }

  console.log(
    `\nSummary: uploaded=${uploaded}, skipped=${skipped}, missing=${missing}, total=${targets.length}`
  );
  if (!dryRun) {
    console.log(`Manifest: ${MANIFEST_PATH}`);
    console.log(`Verification checklist: ${VERIFICATION_MD_PATH}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
