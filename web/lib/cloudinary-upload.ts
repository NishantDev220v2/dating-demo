import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest, ApiError } from "@/lib/api/client";
import { compressImageFile } from "@/lib/compress-image";

/** Target size for profile photos (direct Cloudinary upload, no Vercel proxy). */
const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const PROFILE_IMAGE_MAX_EDGE = 1920;

export type CloudinaryUploadPurpose = "gallery" | "avatar";

export type CloudinaryPictureRef = {
  url: string;
  publicId: string;
  type: string;
};

type CloudinarySignPayload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
};

type CloudinaryUploadResponse = {
  secure_url?: string;
  public_id?: string;
  resource_type?: string;
  error?: { message?: string };
};

async function fetchCloudinaryUploadSignature(
  purpose: CloudinaryUploadPurpose,
): Promise<CloudinarySignPayload> {
  const res = await apiRequest<CloudinarySignPayload>(
    ENDPOINTS.PROFILE_CLOUDINARY_SIGN,
    {
      method: "POST",
      body: JSON.stringify({ purpose }),
      auth: true,
    },
  );

  const data = res.data;
  if (
    !data?.cloudName ||
    !data.apiKey ||
    !data.signature ||
    !data.folder ||
    !data.timestamp
  ) {
    throw new ApiError("Could not prepare image upload.", 500);
  }

  return data;
}

/** Compress locally, upload to Cloudinary with a server-signed request, return DB-ready metadata. */
export async function uploadImageToCloudinary(
  file: File,
  purpose: CloudinaryUploadPurpose = "gallery",
): Promise<CloudinaryPictureRef> {
  const prepared = await compressImageFile(
    file,
    PROFILE_IMAGE_MAX_BYTES,
    PROFILE_IMAGE_MAX_EDGE,
  );

  const sign = await fetchCloudinaryUploadSignature(purpose);

  const formData = new FormData();
  formData.append("file", prepared);
  formData.append("api_key", sign.apiKey);
  formData.append("timestamp", String(sign.timestamp));
  formData.append("signature", sign.signature);
  formData.append("folder", sign.folder);

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );
  } catch {
    throw new ApiError(
      "Could not reach the image host. Check your connection and try again.",
      0,
    );
  }

  let payload: CloudinaryUploadResponse | null = null;
  try {
    payload = (await response.json()) as CloudinaryUploadResponse;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.secure_url || !payload.public_id) {
    const message =
      payload?.error?.message ??
      "Image upload failed. Try a smaller photo or a different format.";
    throw new ApiError(message, response.status || 500);
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id,
    type: payload.resource_type || "image",
  };
}
