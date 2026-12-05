// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  fonts: [{
    provider: fontProviders.local(),
    name: "Literata",
    cssVariable: "--font-literata",
    options: {
      variants: [{
        src: ['./src/assets/fonts/Literata.ttf'],
        weight: 'normal',
        style: 'normal'
      },
      {
        src: ['./src/assets/fonts/Literata-Italic.ttf'],
        weight: 'normal',
        style: 'italic'
      }],
    }
  }]
});
