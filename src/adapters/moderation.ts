const BLOCKED = /\b(mod_block|kill yourself|kys)\b/i;
const ARTIST = /\b(sound like|sounds like|in the style of)\b/i;

/** Mock moderator. A real OpenAI call is not made. `mod_block` is the test switch. */
export function moderateText(text: string): { allowed: boolean; reason?: string } {
  if (BLOCKED.test(text)) return { allowed: false, reason: "Let's keep the note kind." };
  if (ARTIST.test(text)) return { allowed: false, reason: "We can't imitate a real artist. Describe a feeling instead." };
  return { allowed: true };
}

const IMAGE_MAGIC: Array<{ mime: string; bytes: number[] }> = [
  { mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] },
];

export function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  for (const magic of IMAGE_MAGIC) {
    const matches = magic.bytes.every((value, index) => bytes[index] === value);
    if (!matches) continue;
    if (magic.mime === "image/webp") {
      const webp = String.fromCharCode(bytes[8] ?? 0, bytes[9] ?? 0, bytes[10] ?? 0, bytes[11] ?? 0) === "WEBP";
      if (!webp) continue;
    }
    return magic.mime;
  }
  return null;
}
