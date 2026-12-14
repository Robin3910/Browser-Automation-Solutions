/**
 * 封面图压缩：把任意 http(s) 图片转成小尺寸 JPEG data URL，供多模态 API 使用。
 * 纯浏览器 API，可在页面上下文（扩展 content script / Playwright page.evaluate）中直接运行。
 * 任何失败都返回 null，调用方降级为纯文本判断，不中断任务。
 */

const MAX_EDGE = 768;
const JPEG_QUALITY = 0.72;

export async function imageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    // 限制原图大小，避免巨大图片卡住（>12MB 直接放弃）
    if (blob.size > 12 * 1024 * 1024) return null;

    const bitmap = await createImageBitmap(blob);
    try {
      const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(bitmap, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      return dataUrl.length > 2 * 1024 * 1024 ? null : dataUrl;
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}

/** 从已加载的 <img> 元素直接取图（同源或 CORS 允许时可用，避免二次请求） */
export async function imageElementToDataUrl(img: HTMLImageElement): Promise<string | null> {
  if (img.complete && img.naturalWidth > 0) {
    // 先尝试直接 canvas 绘制（跨域图片会抛 SecurityError，会被 catch 后走 fetch 路径）
    try {
      const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      if (dataUrl.length > 2 * 1024 * 1024) return null;
      return dataUrl;
    } catch {
      // fall through to fetch
    }
  }
  const url = img.currentSrc || img.src;
  return url ? imageUrlToDataUrl(url) : null;
}
