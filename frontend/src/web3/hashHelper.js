/**
 * hashHelper.js
 * Menghitung hash SHA-256 langsung di browser (Web Crypto API)
 * tanpa mengirim file dokumen ke server pihak ketiga.
 */

function bufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Menghasilkan hash SHA-256 (64 karakter hex) dari objek File yang diunggah user.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function hashFileSHA256(file) {
  if (!file) {
    throw new Error("File dokumen belum dipilih.");
  }
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  return bufferToHex(hashBuffer);
}

/**
 * Fallback: menghasilkan hash SHA-256 dari string teks (misal nomor dokumen/catatan).
 * @param {string} text
 * @returns {Promise<string>}
 */
export async function hashTextSHA256(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return bufferToHex(hashBuffer);
}