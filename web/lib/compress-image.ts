/**
 * Prepare large images for upload: resize long edge and re-encode as JPEG when needed.
 * Target size aligns with the Express body limit (25 MB).
 */

const DEFAULT_MAX_BYTES = 22 * 1024 * 1024;
const DEFAULT_MAX_EDGE = 1920;
const DEFAULT_QUALITY = 0.82;
const DEFAULT_MIN_QUALITY = 0.45;
const JPEG_MIME = "image/jpeg";

/** Stay under typical nginx `client_max_body_size` (often 1 MB) including multipart overhead. */
export const CHAT_IMAGE_MAX_BYTES = 700 * 1024;
export const CHAT_IMAGE_MAX_EDGE = 1280;
export const CHAT_IMAGE_SOURCE_MAX_BYTES = 25 * 1024 * 1024;

export type CompressImageOptions = {
  quality?: number;
  minQuality?: number;
};

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function validateChatImageSource(file: File): string | null {
  if (!file.type.startsWith("image/")) {
    return "Please choose an image file (JPEG, PNG, or WebP).";
  }
  if (file.size > CHAT_IMAGE_SOURCE_MAX_BYTES) {
    return `This photo is too large (${formatFileSize(file.size)}). Choose an image under ${formatFileSize(CHAT_IMAGE_SOURCE_MAX_BYTES)}.`;
  }
  return null;
}

export async function compressChatImageFile(file: File): Promise<File> {
  return compressImageFile(
    file,
    CHAT_IMAGE_MAX_BYTES,
    CHAT_IMAGE_MAX_EDGE,
    { quality: 0.78, minQuality: 0.35 },
  );
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), JPEG_MIME, quality);
  });
}

export async function compressImageFile(
  file: File,
  maxBytes: number = DEFAULT_MAX_BYTES,
  maxEdge: number = DEFAULT_MAX_EDGE,
  options: CompressImageOptions = {},
): Promise<File> {
  const startQuality = options.quality ?? DEFAULT_QUALITY;
  const minQuality = options.minQuality ?? DEFAULT_MIN_QUALITY;

  if (!file.type.startsWith("image/")) {
    return file;
  }

  if (file.size <= maxBytes && file.type === JPEG_MIME) {
    try {
      const img = await loadImage(file);
      const longest = Math.max(img.width, img.height);
      if (longest <= maxEdge) {
        return file;
      }
    } catch {
      return file;
    }
  }

  try {
    const img = await loadImage(file);
    const longest = Math.max(img.width, img.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.drawImage(img, 0, 0, w, h);

    let quality = startQuality;
    let blob = await canvasToBlob(canvas, quality);
    if (!blob) {
      return file;
    }

    while (blob.size > maxBytes && quality > minQuality) {
      quality -= 0.08;
      const next = await canvasToBlob(canvas, quality);
      if (!next) break;
      blob = next;
    }

    if (blob.size > maxBytes) {
      throw new Error(
        `Could not reduce "${file.name}" enough for upload. Try a smaller or simpler photo.`,
      );
    }

    if (blob.size >= file.size && file.size <= maxBytes) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, {
      type: JPEG_MIME,
      lastModified: Date.now(),
    });
  } catch (e) {
    if (file.size <= maxBytes) {
      return file;
    }
    if (e instanceof Error) {
      throw e;
    }
    throw new Error(
      `Could not prepare "${file.name}" for upload. Try a smaller JPEG or PNG.`,
    );
  }
}

export async function compressImageFiles(files: File[]): Promise<File[]> {
  return Promise.all(files.map((file) => compressImageFile(file)));
}
