import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps the same build working on Vercel, Netlify and
// GitHub Pages project URLs (e.g. /Bahnasy-Optics-/) without changes.
export default defineConfig({
  plugins: [react()],
  base: './',
});
