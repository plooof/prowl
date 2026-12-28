/**
 * Base45 (RFC 9285). QR codes have a special mode for these 45 characters that
 * makes Base45 about 3% bigger than raw bytes. Base64 has to use byte mode,
 * which makes it 33% bigger.
 */
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'

export function encodeBase45(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 2) {
    const pair = i + 1 < bytes.length
    const n = pair ? bytes[i] * 256 + bytes[i + 1] : bytes[i]
    text += alphabet[n % 45] + alphabet[Math.floor(n / 45) % 45]
    if (pair) text += alphabet[Math.floor(n / 2025)]
  }
  return text
}

export function decodeBase45(text: string): Uint8Array {
  if (text.length % 3 === 1) throw new Error('Base45 text has a bad length')
  const bytes: number[] = []
  for (let i = 0; i < text.length; i += 3) {
    const chunk = Array.from(text.slice(i, i + 3), (char) => alphabet.indexOf(char))
    if (chunk.includes(-1)) throw new Error('Base45 text has a bad character')
    const n = chunk[0] + chunk[1] * 45 + (chunk[2] ?? 0) * 2025
    if (n > (chunk.length === 3 ? 0xffff : 0xff)) throw new Error('Base45 value is too large')
    if (chunk.length === 3) bytes.push(n >> 8)
    bytes.push(n & 0xff)
  }
  return Uint8Array.from(bytes)
}
