import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

const config = process.argv[2] && resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = p => readFileSync(p, "utf8").replaceAll("\r\n", "\n");
const groups = {
  "cliprelay-setup": [],
  "cliprelay-video-api": ["seedance-2.5", "kling-4.0", "wan-3.0"],
  "cliprelay-image-api": ["seedream-5.5", "nano-banana-pro"]
};
const ids = Object.values(groups).flat();
const patterns = [
  /\b(?:sk[-_]|cr[-_]|gh[pousr]_|github_pat_|AKIA|AIza)[\w-]{12,}/i,
  /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/,
  /\bBearer\s+[a-z0-9._~+/-]{12,}/i,
  /(?:api[_-]?key|token|password|secret)["']?\s*[:=]\s*["'](?!\$\{)[^"'\n]{8,}["']/i,
  /CLIPRELAY_API_KEY\s*=\s*[\w-]{8,}/,
  /\beyJ[\w-]+\.[\w-]+\.[\w-]+/
];
const files = [];
function scan(dir) {
  for (const entry of readdirSync(dir || ".", {withFileTypes:true})) {
    const p = dir + entry.name;
    if (p === ".git") continue;
    if (entry.isDirectory()) scan(p + "/");
    else {
      assert(entry.isFile(), "Unsupported file type");
      const data = read(p);
      assert(!patterns.some(re => re.test(data) || re.test(p)), "Possible credential detected");
      files.push(p);
    }
  }
}
scan("");
const retail = JSON.parse(read("retail.json"));
assert.deepEqual(Object.keys(retail).sort(), [...ids].sort());
const paths = Object.keys(groups).map(n => "skills/" + n + "/SKILL.md");
assert.deepEqual(files.filter(p => /(^|\/)SKILL\.md$/i.test(p)).sort(), paths.sort());

function validate(name, doc) {
  // A strict YAML subset: exactly two keys and a printable quoted description.
  const match = /^---\nname: ([a-z0-9-]+)\ndescription: "([^"\\\n]+)"\n---\n\n# \S/.exec(doc);
  assert(match && match[1] === name && /^[ -~]{1,1024}$/.test(match[2])
    && match[2].trim(), "Invalid frontmatter: " + name);
  assert(doc.includes("CLIPRELAY_API_KEY"));
  const allowed = groups[name];
  for (const m of doc.matchAll(/\b(?:seedance|kling|wan|seedream|nano-banana)-[\w.-]+/gi))
    assert(allowed.includes(m[0]), "Unknown model in " + name);
  for (const m of doc.matchAll(/\bmodel["']?\s*[:=]\s*["']([^"']+)["']/g))
    assert(allowed.includes(m[1]), "Unknown literal model in " + name);
  if (allowed.length) {
    const rates = JSON.parse(doc.match(/const rates = ([^;]+);/)[1]);
    assert.deepEqual(rates, Object.fromEntries(allowed.map(id => [id, retail[id]])));
    for (const tiers of Object.values(rates)) {
      assert(Object.keys(tiers).length);
      for (const [tier, usd] of Object.entries(tiers))
        assert(/^(480p|720p|1080p|1k|2k|4k)$/.test(tier) && Number.isFinite(usd) && usd > 0);
    }
  }
}
for (const name of Object.keys(groups)) {
  const doc = read("skills/" + name + "/SKILL.md");
  validate(name, doc);
  assert.throws(() => validate(name, doc.replace("description:", "name:")));
  assert.throws(() => validate(name, doc + '\nmodel: "invalid-id"'));
}
assert(patterns.some(re => re.test("sk-" + "x".repeat(32))));
if (config) {
  // Never echo private configuration, even on parse or comparison failures.
  try {
    const {models} = JSON.parse(read(config));
    for (const id of ids) {
      assert(models[id].enabled === true);
      assert.equal(models[id].type, groups["cliprelay-video-api"].includes(id) ? "video" : "image");
      assert.deepEqual(models[id].retail, retail[id]);
    }
    assert.equal(models["seedream-5.5"].perRefImageUsd, 0.004);
  } catch {
    throw new Error("Source configuration unavailable or catalog mismatch");
  }
  console.log("PASS: enabled models and retail rates match source");
}
console.log("PASS: 3 skills, 5 snapshot models, credential scan and negative checks");
