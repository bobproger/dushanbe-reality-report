import {defineConfig} from 'vite';
// Enable standard static copying/serving in fresh clones. Frozen development
// candidate used an equivalent external hardlink-copy step to conserve disk.
// The phone app holds only the compact city; the web build also keeps the former 1:1 square (old.html).
export default defineConfig({publicDir:'public',build:{emptyOutDir:true,rollupOptions:{input:process.env.DUSTI_APP?{main:'index.html'}:{main:'index.html',old:'old.html'}}},worker:{format:'es'}});
