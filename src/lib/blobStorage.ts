import { put, del } from "@vercel/blob";

/**
 * Uploads an image to Vercel Blob storage. Local disk (public/uploads/...) doesn't
 * persist on Vercel's read-only serverless filesystem, so stored images live here
 * instead; the returned URL is stored directly in the database and used as-is by
 * consumers (background-image <url()>, <img src>).
 */
export async function uploadImage(
  folder: "backgrounds" | "avatars" | "members",
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const blob = await put(`${folder}/${filename}`, buffer, {
    access: "public",
    contentType,
    addRandomSuffix: false,
  });
  return blob.url;
}

export async function deleteImage(url: string): Promise<void> {
  await del(url).catch(() => undefined);
}
