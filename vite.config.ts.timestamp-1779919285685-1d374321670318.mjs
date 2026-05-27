// vite.config.ts
import { defineConfig } from "file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/vite/dist/node/index.js";
import react from "file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/node_modules/@vitejs/plugin-react/dist/index.js";
import path from "path";
import { createRequire } from "module";
var __vite_injected_original_dirname = "/Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker";
var __vite_injected_original_import_meta_url = "file:///Users/artsiombaranovich/Desktop/Desktop/csProjects/coolStuff/Claude/LifeTracker/vite.config.ts";
var require2 = createRequire(__vite_injected_original_import_meta_url);
var vite_config_default = defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        require2("tailwindcss"),
        require2("autoprefixer")
      ]
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src")
    }
  },
  server: {
    port: 5173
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvYXJ0c2lvbWJhcmFub3ZpY2gvRGVza3RvcC9EZXNrdG9wL2NzUHJvamVjdHMvY29vbFN0dWZmL0NsYXVkZS9MaWZlVHJhY2tlclwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL2FydHNpb21iYXJhbm92aWNoL0Rlc2t0b3AvRGVza3RvcC9jc1Byb2plY3RzL2Nvb2xTdHVmZi9DbGF1ZGUvTGlmZVRyYWNrZXIvdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL2FydHNpb21iYXJhbm92aWNoL0Rlc2t0b3AvRGVza3RvcC9jc1Byb2plY3RzL2Nvb2xTdHVmZi9DbGF1ZGUvTGlmZVRyYWNrZXIvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJ1xuaW1wb3J0IHJlYWN0IGZyb20gJ0B2aXRlanMvcGx1Z2luLXJlYWN0J1xuaW1wb3J0IHBhdGggZnJvbSAncGF0aCdcbmltcG9ydCB7IGNyZWF0ZVJlcXVpcmUgfSBmcm9tICdtb2R1bGUnXG5cbi8vIFVzZSBjcmVhdGVSZXF1aXJlIHRvIGxvYWQgQ0pTIFBvc3RDU1MgcGx1Z2lucyB3aXRob3V0IGFzeW5jIGhhY2tzLlxuLy8gVGhpcyBieXBhc3NlcyBwb3N0Y3NzLmNvbmZpZy5qcyBlbnRpcmVseSAoVml0ZSBpZ25vcmVzIGV4dGVybmFsIGNvbmZpZ1xuLy8gd2hlbiBjc3MucG9zdGNzcyBpcyBzZXQgaW5saW5lKS5cbmNvbnN0IHJlcXVpcmUgPSBjcmVhdGVSZXF1aXJlKGltcG9ydC5tZXRhLnVybClcblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcbiAgcGx1Z2luczogW3JlYWN0KCldLFxuICBjc3M6IHtcbiAgICBwb3N0Y3NzOiB7XG4gICAgICBwbHVnaW5zOiBbXG4gICAgICAgIHJlcXVpcmUoJ3RhaWx3aW5kY3NzJyksXG4gICAgICAgIHJlcXVpcmUoJ2F1dG9wcmVmaXhlcicpLFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgICdAJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJy4vc3JjJyksXG4gICAgfSxcbiAgfSxcbiAgc2VydmVyOiB7XG4gICAgcG9ydDogNTE3MyxcbiAgfSxcbiAgYnVpbGQ6IHtcbiAgICByb2xsdXBPcHRpb25zOiB7XG4gICAgICBvdXRwdXQ6IHtcbiAgICAgICAgbWFudWFsQ2h1bmtzOiB7XG4gICAgICAgICAgJ3JlYWN0LXZlbmRvcic6IFsncmVhY3QnLCAncmVhY3QtZG9tJywgJ3JlYWN0LXJvdXRlci1kb20nXSxcbiAgICAgICAgICAnc3VwYWJhc2UnOiBbJ0BzdXBhYmFzZS9zdXBhYmFzZS1qcyddLFxuICAgICAgICAgICdjaGFydHMnOiBbJ3JlY2hhcnRzJ10sXG4gICAgICAgICAgJ21vdGlvbic6IFsnZnJhbWVyLW1vdGlvbiddLFxuICAgICAgICAgICdkbmQnOiBbJ0BoZWxsby1wYW5nZWEvZG5kJ10sXG4gICAgICAgICAgJ2RhdGVzJzogWydkYXRlLWZucyddLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxufSlcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBa2EsU0FBUyxvQkFBb0I7QUFDL2IsT0FBTyxXQUFXO0FBQ2xCLE9BQU8sVUFBVTtBQUNqQixTQUFTLHFCQUFxQjtBQUg5QixJQUFNLG1DQUFtQztBQUErTixJQUFNLDJDQUEyQztBQVF6VCxJQUFNQSxXQUFVLGNBQWMsd0NBQWU7QUFFN0MsSUFBTyxzQkFBUSxhQUFhO0FBQUEsRUFDMUIsU0FBUyxDQUFDLE1BQU0sQ0FBQztBQUFBLEVBQ2pCLEtBQUs7QUFBQSxJQUNILFNBQVM7QUFBQSxNQUNQLFNBQVM7QUFBQSxRQUNQQSxTQUFRLGFBQWE7QUFBQSxRQUNyQkEsU0FBUSxjQUFjO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsS0FBSyxLQUFLLFFBQVEsa0NBQVcsT0FBTztBQUFBLElBQ3RDO0FBQUEsRUFDRjtBQUFBLEVBQ0EsUUFBUTtBQUFBLElBQ04sTUFBTTtBQUFBLEVBQ1I7QUFBQSxFQUNBLE9BQU87QUFBQSxJQUNMLGVBQWU7QUFBQSxNQUNiLFFBQVE7QUFBQSxRQUNOLGNBQWM7QUFBQSxVQUNaLGdCQUFnQixDQUFDLFNBQVMsYUFBYSxrQkFBa0I7QUFBQSxVQUN6RCxZQUFZLENBQUMsdUJBQXVCO0FBQUEsVUFDcEMsVUFBVSxDQUFDLFVBQVU7QUFBQSxVQUNyQixVQUFVLENBQUMsZUFBZTtBQUFBLFVBQzFCLE9BQU8sQ0FBQyxtQkFBbUI7QUFBQSxVQUMzQixTQUFTLENBQUMsVUFBVTtBQUFBLFFBQ3RCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFsicmVxdWlyZSJdCn0K
