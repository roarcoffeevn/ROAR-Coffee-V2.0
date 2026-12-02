/**
 * Client-side image optimization helper for CMS Media Library & Product Image Picker.
 * Automatically resizes oversized camera/desktop photos (max 1280px) and compresses
 * to WebP/JPEG so uploads stay fast and fit safely in both Express servers and browser storage.
 */
export async function readAndOptimizeImageFile(
  file: File,
  options?: { maxDim?: number; quality?: number }
): Promise<{ dataUrl: string; sizeBytes: number; mimeType: string }> {
  const maxDim = options?.maxDim ?? 1280;
  const quality = options?.quality ?? 0.82;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.readAsDataURL(file);
  });

  // Preserve animated GIFs or already-small PNG/WebP/JPEG (< 220KB) as-is
  if (file.type === 'image/gif' || file.size <= 220 * 1024) {
    return {
      dataUrl: rawDataUrl,
      sizeBytes: file.size,
      mimeType: file.type || 'image/jpeg',
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể giải mã hình ảnh'));
      el.src = rawDataUrl;
    });

    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * ratio));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { dataUrl: rawDataUrl, sizeBytes: file.size, mimeType: file.type || 'image/jpeg' };
    }

    const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
    if (!keepAlpha) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const targetMime = keepAlpha ? 'image/webp' : 'image/jpeg';
    let compressed = canvas.toDataURL(targetMime, quality);
    if (!compressed.startsWith(`data:${targetMime}`)) {
      compressed = canvas.toDataURL('image/jpeg', quality);
    }

    const base64Part = compressed.split(',')[1] || '';
    const approxBytes = Math.round((base64Part.length * 3) / 4);
    const outMime = compressed.slice(5, compressed.indexOf(';')) || targetMime;

    if (approxBytes < file.size) {
      return { dataUrl: compressed, sizeBytes: approxBytes, mimeType: outMime };
    }
  } catch {
    // Fallback to raw dataUrl if canvas fails
  }

  return {
    dataUrl: rawDataUrl,
    sizeBytes: file.size,
    mimeType: file.type || 'image/jpeg',
  };
}
