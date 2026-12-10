// 写真の縮小・圧縮。元の写真は保存しない（decisions/0002）。
export const PHOTO_MAX_EDGE = 1600
export const PHOTO_QUALITY = 0.8
export const THUMB_MAX_EDGE = 320
export const THUMB_QUALITY = 0.7

/** 長辺が maxEdge 以下になる大きさを求める（拡大はしない） */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) throw new Error(`画像の大きさが不正です: ${width}x${height}`)
  const longEdge = Math.max(width, height)
  if (longEdge <= maxEdge) return { width: Math.round(width), height: Math.round(height) }
  const scale = maxEdge / longEdge
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export interface ResizedImage {
  width: number
  height: number
  type: string
  data: ArrayBuffer
  thumbData: ArrayBuffer
}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void }

async function decode(file: Blob): Promise<Decoded> {
  // まず createImageBitmap（向きは写真の情報どおりに回す）。だめなら <img> で読む（Safari の HEIC 対策）。
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.decoding = 'async'
      img.src = url
      await img.decode()
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) }
    } catch (e) {
      URL.revokeObjectURL(url)
      throw new Error(`この写真はこのブラウザで読めませんでした（種類: ${file.type || '不明'}）: ${String(e)}`)
    }
  }
}

async function draw(img: Decoded, maxEdge: number, quality: number): Promise<{ width: number; height: number; data: ArrayBuffer }> {
  const size = fitWithin(img.width, img.height, maxEdge)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas が使えません')
    ctx.drawImage(img.source, 0, 0, size.width, size.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob) throw new Error('JPEG に変換できませんでした')
    return { ...size, data: await blob.arrayBuffer() }
  } finally {
    // iPhone は canvas のメモリ上限が小さいので、すぐ手放す
    canvas.width = 0
    canvas.height = 0
  }
}

export async function resizePhoto(file: Blob): Promise<ResizedImage> {
  const img = await decode(file)
  try {
    const main = await draw(img, PHOTO_MAX_EDGE, PHOTO_QUALITY)
    const thumb = await draw(img, THUMB_MAX_EDGE, THUMB_QUALITY)
    return { width: main.width, height: main.height, type: 'image/jpeg', data: main.data, thumbData: thumb.data }
  } finally {
    img.close()
  }
}
