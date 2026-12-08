// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  fonts: [{
    provider: fontProviders.local(),
    name: "Literata",
    cssVariable: "--font-literata",
    fallbacks: ["serif"],
    display: "optional",
    options: {
      variants: [{
        src: ['./src/assets/fonts/Literata.woff2'],
        weight: 'normal',
        style: 'normal'
      },
      {
        src: ['./src/assets/fonts/Literata-Italic.woff2'],
        weight: 'normal',
        style: 'italic'
      }],
    }
  }]
});
