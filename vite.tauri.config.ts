import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{outDir:'tauri-dist',rollupOptions:{input:'tauri.html'},emptyOutDir:true}});
