import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "dune-pop/index.html",
        "fishery/index.html",
        "ducknami/index.html",
      ],
    },
  },
});
