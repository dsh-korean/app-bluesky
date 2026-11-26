/**
 * TID (Timestamp Identifier) for atproto record keys.
 *
 * A stable rkey turns a retried `putRecord` into an upsert of the same record
 * instead of a duplicate post.
 *
 * Layout (64-bit): top bit 0 | 53-bit microseconds since epoch | 10-bit clock id.
 * Encoded as 13 base32-sortable characters.
 */

const S32_CHARS = '234567abcdefghijklmnopqrstuvwxyz'
const TID_PATTERN = /^[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/
const CLOCK_ID_MASK = 0x3ff

let lastMicros = 0n
let clockId = null

function getClockId() {
  if (clockId !== null) return clockId
  try {
    const bytes = new Uint16Array(1)
    crypto.getRandomValues(bytes)
    clockId = bytes[0] & CLOCK_ID_MASK
  } catch {
    clockId = Math.floor(Math.random() * 1024) & CLOCK_ID_MASK
  }
  return clockId
}

/** Encode a 64-bit BigInt as a 13-character base32-sortable TID. */
function encodeTid(value) {
  let out = ''
  let remaining = value
  for (let i = 0; i < 13; i++) {
    out = S32_CHARS[Number(remaining & 31n)] + out
    remaining >>= 5n
  }
  return out
}

/** Generate a monotonically increasing TID for `now` (milliseconds). */
export function nextTid(now = Date.now()) {
  const milliseconds = Number.isFinite(Number(now)) ? Math.max(0, Math.floor(Number(now))) : Date.now()
  let micros = BigInt(milliseconds) * 1000n
  if (micros <= lastMicros) micros = lastMicros + 1n
  lastMicros = micros
  return encodeTid((micros << 10n) | BigInt(getClockId()))
}

/** Check whether a string is a syntactically valid TID. */
export function isValidTid(value) {
  return TID_PATTERN.test(String(value ?? ''))
}

/** Reset generator state. Test-only helper. */
export function resetTidStateForTest() {
  lastMicros = 0n
  clockId = null
}
