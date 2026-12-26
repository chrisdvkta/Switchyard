type FileSignature = { mimeType: string; matches: (file: Buffer) => boolean };

const startsWith = (bytes: number[]) => (file: Buffer) =>
  file.subarray(0, bytes.length).equals(Buffer.from(bytes));

const textAt = (file: Buffer, offset: number, text: string) =>
  file.toString("latin1", offset, offset + text.length) === text;

const signatures: FileSignature[] = [
  { mimeType: "image/jpeg", matches: startsWith([0xff, 0xd8, 0xff]) },
  {
    mimeType: "image/png",
    matches: startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  { mimeType: "image/gif", matches: (file) => textAt(file, 0, "GIF8") },
  {
    mimeType: "image/webp",
    matches: (file) => textAt(file, 0, "RIFF") && textAt(file, 8, "WEBP"),
  },
  { mimeType: "application/pdf", matches: (file) => textAt(file, 0, "%PDF-") },
];

export const allowedFileTypes = "JPEG, PNG, GIF, WebP and PDF";

/**
 * Detects an allowed type from the content. The Content-Type of an upload is
 * chosen by the client and proves nothing.
 */
export function detectFileType(file: Buffer): string | null {
  return signatures.find(({ matches }) => matches(file))?.mimeType ?? null;
}
