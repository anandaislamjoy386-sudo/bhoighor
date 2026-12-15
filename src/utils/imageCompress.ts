export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export interface CompressOptions {
  maxWidth: number;
  maxHeight: number;
  maxChars: number;
  preserveTransparency?: boolean;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ইমেজ ফাইলটি পড়া যায়নি। অনুগ্রহ করে JPG, PNG বা WebP ইমেজ দিন।'));
    };
    img.src = objectUrl;
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Part = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64Part.length * 3) / 4);
}

export async function compressImageToBase64(
  file: File,
  options: CompressOptions
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('শুধুমাত্র ইমেজ ফাইল (JPG, PNG, WebP) আপলোড করা যাবে।');
  }

  const img = await loadImageFromFile(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error('ইমেজের সাইজ সঠিক নয়।');
  }

  let scale = Math.min(1, options.maxWidth / srcWidth, options.maxHeight / srcHeight);
  let targetW = Math.max(1, Math.round(srcWidth * scale));
  let targetH = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ব্রাউজার ইমেজ কম্প্রেশন সাপোর্ট করছে না।');
  }

  const preferredMime = options.preserveTransparency ? 'image/webp' : 'image/webp';
  const fallbackMime = options.preserveTransparency ? 'image/png' : 'image/jpeg';

  const drawAndEncode = (w: number, h: number, quality: number): string => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    if (!options.preserveTransparency) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    const webp = canvas.toDataURL(preferredMime, quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL(fallbackMime, quality);
  };

  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42, 0.34];
  let bestDataUrl = '';
  let finalW = targetW;
  let finalH = targetH;

  for (let pass = 0; pass < 4; pass++) {
    const passW = Math.max(160, Math.round(targetW * Math.pow(0.8, pass)));
    const passH = Math.max(160, Math.round(targetH * Math.pow(0.8, pass)));

    for (const q of qualities) {
      const candidate = drawAndEncode(passW, passH, q);
      bestDataUrl = candidate;
      finalW = passW;
      finalH = passH;
      if (candidate.length <= options.maxChars) {
        return {
          dataUrl: candidate,
          originalBytes: file.size,
          compressedBytes: estimateBase64Bytes(candidate),
          width: finalW,
          height: finalH,
        };
      }
    }
  }

  // Final aggressive JPEG fallback so any huge image still fits comfortably
  canvas.width = Math.max(180, Math.round(targetW * 0.45));
  canvas.height = Math.max(180, Math.round(targetH * 0.45));
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  bestDataUrl = canvas.toDataURL('image/jpeg', 0.35);

  return {
    dataUrl: bestDataUrl,
    originalBytes: file.size,
    compressedBytes: estimateBase64Bytes(bestDataUrl),
    width: canvas.width,
    height: canvas.height,
  };
}
