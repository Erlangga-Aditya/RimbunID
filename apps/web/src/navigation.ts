import type { PreparedImage } from "@/domain/image";

/** Bentuk state navigasi antar halaman (di-serialisasi oleh React Router). */
export interface PreviewState {
  image: PreparedImage;
}
