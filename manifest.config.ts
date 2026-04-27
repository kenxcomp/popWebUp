import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "popWebUp",
  version: "0.1.0",
  description:
    "Shift+Click any link to preview it as a Little Arc style overlay in the current tab.",
  icons: {
    "16": "public/icons/icon-16.png",
    "48": "public/icons/icon-48.png",
    "128": "public/icons/icon-128.png"
  },
  action: {
    default_title: "popWebUp settings",
    default_icon: {
      "16": "public/icons/icon-16.png",
      "48": "public/icons/icon-48.png",
      "128": "public/icons/icon-128.png"
    }
  },
  options_page: "src/options/options.html",
  background: {
    service_worker: "src/entry/background.ts",
    type: "module"
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/entry/content.ts"],
      run_at: "document_idle",
      all_frames: false
    }
  ],
  permissions: ["storage", "declarativeNetRequest", "tabs"],
  host_permissions: ["<all_urls>"]
});
