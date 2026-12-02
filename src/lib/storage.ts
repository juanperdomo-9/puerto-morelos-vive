import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "business-photos";

export const isStorageConfigured = () => !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient | null = null;
let bucketReady = false;

// Service-role client: server only, never exposed to the browser
function storage() {
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client.storage;
}

/** Creates the public photos bucket the first time it is needed */
async function ensureBucket() {
  if (bucketReady) return;
  const { error } = await storage().getBucket(BUCKET);
  if (error) {
    const created = await storage().createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ["image/webp", "image/jpeg", "image/png"],
    });
    if (created.error && !/already exists/i.test(created.error.message)) throw created.error;
  }
  bucketReady = true;
}

/** Uploads one photo and returns its public URL */
export async function uploadBusinessPhoto(businessId: string, file: File): Promise<string> {
  await ensureBucket();
  const ext = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
  const path = `${businessId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await storage().from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  return storage().from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Best-effort removal of photos that are no longer used */
export async function removeBusinessPhotos(urls: string[]) {
  if (!urls.length || !isStorageConfigured()) return;
  const marker = `/object/public/${BUCKET}/`;
  const paths = urls.map((u) => u.split(marker)[1]).filter(Boolean);
  if (paths.length) await storage().from(BUCKET).remove(paths);
}
