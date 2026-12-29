#!/usr/bin/env node
/**
 * Prepare the two self-contained OpenCare static sites for GitHub Pages.
 * This transforms only the deployment artifact; source manifests remain unchanged
 * for the Dr. T application host.
 */
import fs from "node:fs";
import path from "node:path";

const [repoRootArg, outputRootArg, baseUrlArg] = process.argv.slice(2);
if (!repoRootArg || !outputRootArg || !baseUrlArg) {
  throw new Error("Usage: node prepare-opencare-pages.mjs <repo-root> <output-root> <pages-base-url>");
}
const repoRoot = path.resolve(repoRootArg);
const outputRoot = path.resolve(outputRootArg);
const baseUrl = new URL(baseUrlArg);
if (baseUrl.protocol !== "https:") throw new Error("GitHub Pages base URL must use HTTPS.");

const sites = ["opencare", "opencare-partner"];
fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(outputRoot, { recursive: true });
for (const site of sites) {
  const source = path.join(repoRoot, "public", site);
  const destination = path.join(outputRoot, site);
  if (!fs.existsSync(path.join(source, "agent-manifest.json"))) throw new Error(`Missing required manifest for ${site}`);
  fs.cpSync(source, destination, { recursive: true });
}

const oldOrigin = "https://ais-pre-4s4jvpipr3mh3mz6x2hpfp-393352619239.asia-southeast1.run.app";
const openCareIndex = path.join(outputRoot, "opencare", "index.html");
let html = fs.readFileSync(openCareIndex, "utf8");
html = html.replace('href="/?tab=opencare"', `href="${oldOrigin}/?tab=opencare"`);
html = html.replace('href="/opencare-partner/"', 'href="../opencare-partner/"');
fs.writeFileSync(openCareIndex, html);

const partnerIndex = path.join(outputRoot, "opencare-partner", "index.html");
let partnerHtml = fs.readFileSync(partnerIndex, "utf8");
partnerHtml = partnerHtml.replace('href="/opencare/"', 'href="../opencare/"');
fs.writeFileSync(partnerIndex, partnerHtml);

const origin = baseUrl.origin;
const manifestPath = path.join(outputRoot, "opencare", "agent-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
manifest.allowed_peers = [origin];
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

const networkPath = path.join(outputRoot, "opencare", "opencare.network.json");
let network = fs.readFileSync(networkPath, "utf8");
const oldPartner = `${oldOrigin}/opencare-partner/partner_directory`;
const basePath = baseUrl.href.endsWith("/") ? baseUrl.href.slice(0, -1) : baseUrl.href;
const newPartner = `${basePath}/opencare-partner/partner_directory`;
if (!network.includes(oldPartner)) throw new Error("Expected configured partner URL was not found; refusing to publish stale peer links.");
network = network.replaceAll(oldPartner, newPartner);
fs.writeFileSync(networkPath, network);

fs.writeFileSync(path.join(outputRoot, ".nojekyll"), "");
for (const site of sites) {
  const root = path.join(outputRoot, site);
  for (const required of ["index.html", "agent-manifest.json", ".well-known/nsdeploy.json"]) {
    if (!fs.existsSync(path.join(root, required))) throw new Error(`Published ${site} is missing ${required}`);
  }
}
console.log(`Prepared OpenCare static sites for ${baseUrl.href}`);
