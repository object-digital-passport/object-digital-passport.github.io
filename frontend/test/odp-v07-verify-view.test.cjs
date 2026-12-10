const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const view = require("../js/odp-v07-verify-view.js");
const root = path.join(__dirname, "../..");
const vec = name => JSON.parse(fs.readFileSync(path.join(root, "backend/test/vectors/passport-canonical", name + ".passport.json"), "utf8"));

test("file hashes match the digital original of the normative digital vector, exactly", () => {
  const p = vec("digital"), hex = p.digital.fileHash.slice(7);
  assert.equal(view.matchFileHash(p, hex), "file");
  assert.equal(view.matchFileHash(p, "0x" + hex.toUpperCase()), "file");
  const flipped = (hex[0] === "0" ? "1" : "0") + hex.slice(1);
  assert.equal(view.matchFileHash(p, flipped), null);
  assert.equal(view.matchFileHash(p, ""), null);
});

test("photo and preview hashes of the physical-preview vector are told apart", () => {
  const p = vec("physical-preview"), [primary, preview] = p.anchors.filter(a => a.type === "photo");
  assert.equal(view.matchFileHash(p, primary.hash.slice(7)), "photo");
  assert.equal(view.matchFileHash(p, preview.hash.slice(7)), "preview");
});

test("an additional photo is not reported as the primary photo", () => {
  const p = structuredClone(vec("physical-preview")), extra = "sha256:" + "ab".repeat(32);
  p.anchors.splice(1, 0, { type: "photo", hash: extra });
  assert.equal(view.matchFileHash(p, extra.slice(7)), "extra");
  assert.equal(view.matchFileHash(p, p.anchors[0].hash.slice(7)), "photo");
});

test("a shared hash reports the primary photo even when an additional photo is listed first", () => {
  const p = structuredClone(vec("physical-preview")), primary = p.anchors[0];
  p.anchors.unshift({ type: "photo", hash: primary.hash });
  assert.equal(view.matchFileHash(p, primary.hash.slice(7)), "photo");
});

test("anchors the page cannot check are reported, hash-bound files are not", () => {
  assert.deepEqual(view.uncheckedAnchors(vec("physical-preview")), ["dimensions", "materials", "distinguishing_features", "marks", "nfc"]);
  assert.deepEqual(view.uncheckedAnchors(vec("digital")), ["perceptual_hash", "c2pa"]);
});

test("only raster images are previewable", () => {
  assert.equal(view.imageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0])), "image/png");
  assert.equal(view.imageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(view.imageType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(view.imageType(new Uint8Array(0)), null);
});

test("only the registry's EC(12) revert is not-found; empty or other reverts stay errors", () => {
  const ec12 = "0x9d62d4fc" + "0".repeat(62) + "0c";
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", errorName: "EC", errorArgs: [12] }), "notFound");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", data: ec12 }), "notFound");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", error: { data: ec12 } }), "notFound");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", errorName: "EC", errorArgs: [18] }), "error");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", data: "0x" }), "error");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION" }), "error");
  assert.equal(view.lookupFailure({ code: "NETWORK_ERROR" }), "error");
  assert.equal(view.lookupFailure(new Error("timeout")), "error");
});

test("a missing profile (EC(2)) is not-found only when asked for code 2", () => {
  const ec2 = "0x9d62d4fc" + "0".repeat(63) + "2";
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", errorName: "EC", errorArgs: [2] }, 2), "notFound");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", data: ec2 }, 2), "notFound");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", data: ec2 }), "error");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", errorName: "EC", errorArgs: [12] }, 2), "error");
  assert.equal(view.lookupFailure({ code: "CALL_EXCEPTION", data: "0x" }, 2), "error");
});
