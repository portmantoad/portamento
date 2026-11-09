// dist/portamento.css: src/index.css with its @imports inlined, one file for
// pages without a bundler (no request waterfall). Not minified: a minifier
// would rewrite the modern syntax the checks run against; gzip takes the
// comments down to a few hundred bytes.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const index = readFileSync("src/index.css", "utf8");
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const parts = [`/* portamento ${version} */`];
for (const line of index.split("\n")) {
  const m = /^@import\s+"\.\/([\w-]+\.css)";/.exec(line.trim());
  if (m) parts.push(readFileSync(`src/${m[1]}`, "utf8").trim());
  else if (line.trim()) throw new Error(`bundle-css: unexpected line in src/index.css: ${line}`);
}
mkdirSync("dist", { recursive: true });
writeFileSync("dist/portamento.css", parts.join("\n\n") + "\n");
