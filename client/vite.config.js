import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from "url"; // <-- Add this import

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Use this new method to define the alias
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // --- Add this whole 'server' block ---
  server: {
    host: true, // Allow access from network
    hmr: {
      host: 'localhost',
    },
    watch: {
      usePolling: true,
    },
    // This allows any ngrok-free.app address to connect
    allowedHosts: ['.ngrok-free.app']
  }
  // ------------------------------------
})