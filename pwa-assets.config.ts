import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

/** Generates the PWA icons in public/ from public/icon.svg: `npm run icons` */
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // Android "maskable" and Apple icons get the app's deep background around the logo
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#1b1240' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#1b1240' } },
  },
  images: ['public/icon.svg'],
})
