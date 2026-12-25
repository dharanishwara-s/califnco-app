import fs from "fs";
import path from "path";
import { FieldValue } from "firebase-admin/firestore";
import { loadScriptEnv } from "./env-loader";
import { getAdminDb } from "../src/lib/firebase-admin";
import { SEED_PRODUCTS } from "./products-data";

loadScriptEnv();

const MANIFEST_PATH = path.resolve(__dirname, "cloudinary-manifest.json");

interface ManifestEntry {
  cloudinaryUrl: string;
}

async function main(): Promise<void> {
  const allowMissing = process.argv.includes("--allow-missing-images");

  if (!fs.existsSync(MANIFEST_PATH) && !allowMissing) {
    console.error(
      "Missing scripts/cloudinary-manifest.json. Run `npm run upload:images` first so every product has a Cloudinary image URL."
    );
    process.exit(1);
  }

  const manifest: Record<string, ManifestEntry> = fs.existsSync(MANIFEST_PATH)
    ? (JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as Record<string, ManifestEntry>)
    : {};

  const missingImages = SEED_PRODUCTS.filter((p) => !manifest[p.id]?.cloudinaryUrl);
  if (missingImages.length > 0 && !allowMissing) {
    console.error(
      `${missingImages.length} products are missing Cloudinary URLs. First missing: ${missingImages[0]!.sku}. Fix uploads or re-run with --allow-missing-images.`
    );
    process.exit(1);
  }

  const db = getAdminDb();
  const batchSize = 20;

  for (let i = 0; i < SEED_PRODUCTS.length; i += batchSize) {
    const chunk = SEED_PRODUCTS.slice(i, i + batchSize);
    const batch = db.batch();

    for (const prod of chunk) {
      const imageUrl = manifest[prod.id]?.cloudinaryUrl || "";
      const productRef = db.collection("products").doc(prod.id);
      const pricingRef = db.collection("dealerPricing").doc(prod.id);

      batch.set(
        productRef,
        {
          sku: prod.sku,
          name: prod.name,
          slug: prod.slug,
          category: prod.category,
          brand: prod.brand,
          shortDescription: prod.shortDescription,
          description: prod.description,
          retailPrice: prod.retailPrice,
          mrp: prod.mrp,
          imageUrl,
          galleryUrls: imageUrl ? [imageUrl] : [],
          specs: prod.specs,
          stock: prod.stock,
          inStock: prod.stock > 0,
          rating: prod.rating,
          reviewCount: prod.reviewCount,
          featured: prod.featured,
          isActive: true,
          updatedAt: FieldValue.serverTimestamp(),
          createdAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      batch.set(
        pricingRef,
        {
          productId: prod.id,
          wholesalePrice: prod.wholesalePrice,
          minOrderQty: prod.minOrderQty,
          bulkTiers: prod.bulkTiers,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    await batch.commit();
    console.log(`Seeded products ${i + 1}..${Math.min(i + batchSize, SEED_PRODUCTS.length)}`);
  }

  console.log(`\nDone! Seeded ${SEED_PRODUCTS.length} products + dealerPricing docs.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
