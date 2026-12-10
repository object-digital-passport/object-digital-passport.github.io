const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const gen = JSON.parse(fs.readFileSync(path.join(__dirname, "../config/odp-0.7/generation.json"), "utf8"));
const readerSource = fs.readFileSync(path.join(__dirname, "../js/odp-v07-reader.js"), "utf8");
const directory = path.resolve(process.env.ODP_SPEC_CHAIN_DIR || path.join(__dirname, "../../../specifications/chain"), "generations.json");

test("the reader's constants are the pinned generation, not derived from an ID", () => {
  const constant = name => new RegExp("const " + name + " = \"?([^\";]+)\"?;").exec(readerSource)[1];
  assert.equal(constant("CHAIN_ID"), gen.chainId);
  assert.equal(constant("REGISTRY"), gen.registry);
  assert.equal(constant("RUNTIME_HASH"), gen.registryRuntimeCodeHash);
  assert.equal(constant("GENERATION"), gen.generationId);
  const editions = gen.satellites.find(s => s.role === "edition-units");
  assert.equal(constant("EDITIONS"), editions.address);
  assert.equal(constant("EDITIONS_HASH"), editions.runtimeCodeHash);
});

test("the pinned generation equals the one approved generation in the specification directory", { skip: !fs.existsSync(directory) && "specifications checkout not available" }, () => {
  const dir = JSON.parse(fs.readFileSync(directory, "utf8"));
  assert.equal(dir.approvedGenerations.length, 1);
  const { approvedAt, approvedBy, releaseHash, deploymentManifest, ...approved } = dir.approvedGenerations[0];
  for (const key of ["format", "odpVersion", "generationId", "chainId", "registry", "abiGeneration", "registryRuntimeCodeHash", "registryDeploymentBlock", "build", "satellites"]) {
    assert.deepEqual(gen[key], approved[key], key);
  }
});
