import { build } from "esbuild";
import { mkdir, copyFile, writeFile } from "node:fs/promises";
const cfg = JSON.parse(process.env.FIREBASE_WEB_CONFIG || "{}");
for (const k of ["apiKey", "appId", "projectId", "authDomain"])
  if (!cfg[k]) throw new Error("Set FIREBASE_WEB_CONFIG. Missing " + k);
const web = Object.fromEntries(
  ["apiKey", "appId", "projectId", "authDomain"].map((k) => [k, cfg[k]]),
);
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/pdf.js"],
  bundle: true,
  minify: true,
  outfile: "dist/pdf.js",
});
await writeFile("src/config.json", JSON.stringify(web));
await build({
  entryPoints: ["src/cloud.js"],
  bundle: true,
  minify: true,
  outfile: "dist/cloud.js",
});
for (const f of ["index.html", "stockroom.svg", "inventory.js", "style.css"])
  await copyFile("src/" + f, "dist/" + f);
