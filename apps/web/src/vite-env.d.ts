/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL API bila berbeda origin (mis. API di host terpisah). Kosong = same-origin. */
  readonly VITE_API_BASE?: string;
}
