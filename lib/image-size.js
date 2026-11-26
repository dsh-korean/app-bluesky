/**
 * Read image dimensions from the file header. Gallery embeds require an
 * aspectRatio for every item, and a correct ratio keeps the grid from guessing.
 * Returns null when the format is unknown or the header is incomplete.
 */
export function imageSize(bytes) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes ?? [])
  if (buffer.length < 10) return null
  if (isPng(buffer)) return pngSize(buffer)
  if (isGif(buffer)) return gifSize(buffer)
  if (isJpeg(buffer)) return jpegSize(buffer)
  if (isWebp(buffer)) return webpSize(buffer)
  return null
}

function isPng(buffer) {
  return buffer.length >= 24 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a &&
    buffer.toString('ascii', 12, 16) === 'IHDR'
}

function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

function isGif(buffer) {
  return buffer.toString('ascii', 0, 3) === 'GIF'
}

function gifSize(buffer) {
  return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) }
}

function isJpeg(buffer) {
  return buffer[0] === 0xff && buffer[1] === 0xd8
}

function jpegSize(buffer) {
  let offset = 2
  while (offset + 3 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }
    let marker = buffer[offset + 1]
    offset += 2
    while (marker === 0xff && offset < buffer.length) {
      marker = buffer[offset]
      offset += 1
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (offset + 1 >= buffer.length) return null
    const length = buffer.readUInt16BE(offset)
    if (length < 2 || offset + length > buffer.length) return null
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isStartOfFrame) {
      if (offset + 7 > buffer.length) return null
      return {
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5)
      }
    }
    offset += length
  }
  return null
}

function isWebp(buffer) {
  return buffer.length >= 30 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
}

function webpSize(buffer) {
  const chunk = buffer.toString('ascii', 12, 16)
  if (chunk === 'VP8X' && buffer.length >= 30) {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3)
    }
  }
  if (chunk === 'VP8 ' && buffer.length >= 30 && buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff
    }
  }
  if (chunk === 'VP8L' && buffer.length >= 25 && buffer[20] === 0x2f) {
    const bits = buffer.readUInt32LE(21)
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1
    }
  }
  return null
}
