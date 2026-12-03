/**
 * Sanitasi HTML ringan untuk mencegah injeksi skrip (XSS) pada konten soal
 * tanpa merusak format teks maupun gambar (<img> dengan src http/https atau data:image/*).
 */
export function sanitizeQuestionHtml(html: string | undefined | null): string {
  if (!html || typeof html !== "string") return "";

  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<(object|embed|style|link|meta|base)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(object|embed|style|link|meta|base)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/data\s*:\s*text\/html/gi, "");
}
