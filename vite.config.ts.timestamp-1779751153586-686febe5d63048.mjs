// vite.config.ts
import { defineConfig } from "file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/vite/dist/node/index.js";
import react from "file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/@vitejs/plugin-react/dist/index.js";
import path from "path";
var __vite_injected_original_dirname = "/Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker";
var vite_config_default = defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src")
    }
  },
  css: {
    // Inline PostCSS to avoid Node.js 24 ESM config-loading bug (ETIMEDOUT crash)
    postcss: {
      plugins: [
        (await import("file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/tailwindcss/lib/index.js")).default,
        (await import("file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/autoprefixer/lib/autoprefixer.js")).default
      ]
    }
  },
  server: {
    port: 5173
  },
  optimizeDeps: {
    // Exclude lucide-react — its 1400-icon barrel causes 30s pre-bundle on first run
    exclude: ["lucide-react"]
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "supabase": ["@supabase/supabase-js"],
          "charts": ["recharts"],
          "motion": ["framer-motion"],
          "dnd": ["@hello-pangea/dnd"],
          "dates": ["date-fns"]
        }
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvYXJ0c2lvbWJhcmFub3ZpY2gvRGVza3RvcC9EZXNrdG9wL2NzUHJvamVjdHMvY29vbFN0dWZmL0NsYXVkZS9MaWZlVHJhY2tlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL2FydHNpb21iYXJhbm92aWNoL0Rlc2t0b3AvRGVza3RvcC9jc1Byb2plY3RzL2Nvb2xTdHVmZi9DbGF1ZGUvTGlmZVRyYWNrZXIvdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL2FydHNpb21iYXJhbm92aWNoL0Rlc2t0b3AvRGVza3RvcC9jc1Byb2plY3RzL2Nvb2xTdHVmZi9DbGF1ZGUvTGlmZVRyYWNrZXIvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJ1xuaW1wb3J0IHJlYWN0IGZyb20gJ0B2aXRlanMvcGx1Z2luLXJlYWN0J1xuaW1wb3J0IHBhdGggZnJvbSAncGF0aCdcblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcbiAgcGx1Z2luczogW3JlYWN0KCldLFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgICdAJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJy4vc3JjJyksXG4gICAgfSxcbiAgfSxcbiAgY3NzOiB7XG4gICAgLy8gSW5saW5lIFBvc3RDU1MgdG8gYXZvaWQgTm9kZS5qcyAyNCBFU00gY29uZmlnLWxvYWRpbmcgYnVnIChFVElNRURPVVQgY3Jhc2gpXG4gICAgcG9zdGNzczoge1xuICAgICAgcGx1Z2luczogW1xuICAgICAgICAoYXdhaXQgaW1wb3J0KCd0YWlsd2luZGNzcycpKS5kZWZhdWx0LFxuICAgICAgICAoYXdhaXQgaW1wb3J0KCdhdXRvcHJlZml4ZXInKSkuZGVmYXVsdCxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAgc2VydmVyOiB7XG4gICAgcG9ydDogNTE3MyxcbiAgfSxcbiAgb3B0aW1pemVEZXBzOiB7XG4gICAgLy8gRXhjbHVkZSBsdWNpZGUtcmVhY3QgXHUyMDE0IGl0cyAxNDAwLWljb24gYmFycmVsIGNhdXNlcyAzMHMgcHJlLWJ1bmRsZSBvbiBmaXJzdCBydW5cbiAgICBleGNsdWRlOiBbJ2x1Y2lkZS1yZWFjdCddLFxuICB9LFxuICBidWlsZDoge1xuICAgIHJvbGx1cE9wdGlvbnM6IHtcbiAgICAgIG91dHB1dDoge1xuICAgICAgICBtYW51YWxDaHVua3M6IHtcbiAgICAgICAgICAncmVhY3QtdmVuZG9yJzogWydyZWFjdCcsICdyZWFjdC1kb20nLCAncmVhY3Qtcm91dGVyLWRvbSddLFxuICAgICAgICAgICdzdXBhYmFzZSc6IFsnQHN1cGFiYXNlL3N1cGFiYXNlLWpzJ10sXG4gICAgICAgICAgJ2NoYXJ0cyc6IFsncmVjaGFydHMnXSxcbiAgICAgICAgICAnbW90aW9uJzogWydmcmFtZXItbW90aW9uJ10sXG4gICAgICAgICAgJ2RuZCc6IFsnQGhlbGxvLXBhbmdlYS9kbmQnXSxcbiAgICAgICAgICAnZGF0ZXMnOiBbJ2RhdGUtZm5zJ10sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG59KVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFrYSxTQUFTLG9CQUFvQjtBQUMvYixPQUFPLFdBQVc7QUFDbEIsT0FBTyxVQUFVO0FBRmpCLElBQU0sbUNBQW1DO0FBSXpDLElBQU8sc0JBQVEsYUFBYTtBQUFBLEVBQzFCLFNBQVMsQ0FBQyxNQUFNLENBQUM7QUFBQSxFQUNqQixTQUFTO0FBQUEsSUFDUCxPQUFPO0FBQUEsTUFDTCxLQUFLLEtBQUssUUFBUSxrQ0FBVyxPQUFPO0FBQUEsSUFDdEM7QUFBQSxFQUNGO0FBQUEsRUFDQSxLQUFLO0FBQUE7QUFBQSxJQUVILFNBQVM7QUFBQSxNQUNQLFNBQVM7QUFBQSxTQUNOLE1BQU0sT0FBTywrSEFBYSxHQUFHO0FBQUEsU0FDN0IsTUFBTSxPQUFPLHVJQUFjLEdBQUc7QUFBQSxNQUNqQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFDQSxRQUFRO0FBQUEsSUFDTixNQUFNO0FBQUEsRUFDUjtBQUFBLEVBQ0EsY0FBYztBQUFBO0FBQUEsSUFFWixTQUFTLENBQUMsY0FBYztBQUFBLEVBQzFCO0FBQUEsRUFDQSxPQUFPO0FBQUEsSUFDTCxlQUFlO0FBQUEsTUFDYixRQUFRO0FBQUEsUUFDTixjQUFjO0FBQUEsVUFDWixnQkFBZ0IsQ0FBQyxTQUFTLGFBQWEsa0JBQWtCO0FBQUEsVUFDekQsWUFBWSxDQUFDLHVCQUF1QjtBQUFBLFVBQ3BDLFVBQVUsQ0FBQyxVQUFVO0FBQUEsVUFDckIsVUFBVSxDQUFDLGVBQWU7QUFBQSxVQUMxQixPQUFPLENBQUMsbUJBQW1CO0FBQUEsVUFDM0IsU0FBUyxDQUFDLFVBQVU7QUFBQSxRQUN0QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGLENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
