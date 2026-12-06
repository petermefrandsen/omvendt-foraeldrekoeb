import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// GitHub Pages serverer siden under /omvendt-foraeldrekoeb/
export default defineConfig({
  base: '/omvendt-foraeldrekoeb/',
  plugins: [svelte()],
})
