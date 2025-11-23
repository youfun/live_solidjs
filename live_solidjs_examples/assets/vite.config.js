
import path from "path";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

import solid from "vite-plugin-solid";
import liveSolidjsPlugin from "../../assets/js/live_solidjs/vite-plugin.js";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  const isDev = command !== "build";

  return {
    base: isDev ? undefined : "/assets",
    publicDir: "static",
    plugins: [
      solid(),
      liveSolidjsPlugin(),
      tailwindcss(),
    ],
    ssr: {
      // we need it, because in SSR build we want no external
      // and in dev, we want external for fast updates
      noExternal: isDev ? ["live_solidjs"] : true,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
        "live_solidjs": path.resolve(__dirname, "../../assets/js/live_solidjs"),
        "@libs": path.resolve(__dirname, "./solidjs-components/lib"),  

      },
      dedupe: ['solid-js']
    },
    optimizeDeps: {
      // these packages are loaded as file:../deps/<name> imports
      // so they're not optimized for development by vite by default
      // we want to enable it for better DX
      // 目前用link导入的npm包，等js库稳定后要改为      include: ["live_solidjs", "phoenix", "phoenix_html", "phoenix_live_view"],
      // 而且package要安装依赖。参考react example项目
      // more https://vitejs.dev/guide/dep-pre-bundling#monorepos-and-linked-dependencies
      include: [ "phoenix", "phoenix_html", "phoenix_live_view"],
      esbuildOptions: {
        loader: {
          '.js': 'jsx',
        },
      },
    },
    build: {
      commonjsOptions: { transformMixedEsModules: true },
      target: "es2020",
      outDir: "../priv/static/assets", // emit assets to priv/static/assets
      emptyOutDir: true,
      sourcemap: isDev, // enable source map in dev build
      // manifest: false, // do not generate manifest.json
      rollupOptions: {
        input: {
          app: path.resolve(__dirname, "./js/app.js"),
        },
        output: {
          // remove hashes to match phoenix way of handling asssets
          entryFileNames: "[name].js",
          chunkFileNames: "[name].js",
          assetFileNames: "[name][extname]",
        },
      },
    },
  };
});
