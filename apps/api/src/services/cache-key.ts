import { PROMPT_VERSION } from "@rimbunid/shared";

/**
 * Kunci cache memakai model, versi prompt, dan isi gambar. Dengan begitu
 * perubahan model/prompt otomatis tidak memakai hasil analisis lama.
 */
export function buildCacheKey(model: string, imageHash: string, promptVersion: string = PROMPT_VERSION): string {
  return `${model}\u0000${promptVersion}\u0000${imageHash}`;
}