import { execFileSync } from "node:child_process";
import { fileURLToPath, URL } from "node:url";
import { VitePWA } from "@unplugin-pwa/vite";
import Vue from "@vitejs/plugin-vue";
import namedPort from "named-port";
import { defineConfig } from "vite";
import VueRouter from "vue-router/vite";
import type { TreeNode } from "vue-router/unplugin";
import pkg from "./package.json" with { type: "json" };
import PWA_OPTIONS from "./src/constants/pwa-options.ts";

const commitDate = execFileSync("git", ["log", "-1", "--no-merges", "--format=%cI"], { encoding: "utf8" }).trim();

function getRouteName(node: TreeNode): string {
  if (!node.parent) return "";
  const parentName = getRouteName(node.parent);
  let name = node.value.rawSegment;
  name = name[0].toUpperCase() + name.slice(1);
  if (!parentName) return name;
  return parentName;
}

// https://vitejs.dev/config
export default defineConfig({
  plugins: [
    VueRouter({
      dts: "./src/types/lib/typed-router.ts",
      caseSensitive: true, // remove in vue-router@6,
      getRouteName
    }),
    Vue(),
    VitePWA(PWA_OPTIONS)
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  define: {
    "import.meta.env.VITE_GIT_COMMIT_DATE": JSON.stringify(commitDate)
  },
  server: {
    port: namedPort(pkg.name, { min: 7000, max: 10000 })
  }
});
