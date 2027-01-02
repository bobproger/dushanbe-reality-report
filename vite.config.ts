import {defineConfig} from 'vite';
// Enable standard static copying/serving in fresh clones. Frozen development
// candidate used an equivalent external hardlink-copy step to conserve disk.
export default defineConfig({publicDir:'public',build:{emptyOutDir:true,rollupOptions:{input:{main:'index.html',old:'old.html'}}},worker:{format:'es'}});
