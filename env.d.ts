/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API address when the app is hosted separately from the API; leave unset when the API serves the app. */
  readonly VITE_API_BASE?: string
}
