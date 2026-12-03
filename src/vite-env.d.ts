/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the hosted backend once it exists. */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
