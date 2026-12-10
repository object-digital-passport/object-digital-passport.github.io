/* Pure helpers for verify-07: no DOM, so they run under node --test against the normative vectors. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ODPV07VerifyView = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /** Hashes a passport declares for original files: primary/preview photos and the digital original. */
  function declaredFiles(passport) {
    const out = [];
    for (const a of passport.anchors || []) {
      if (a.type === "photo") out.push({ kind: a.data && a.data.role === "preview" ? "preview" : "photo", hash: a.hash });
      if (a.type === "file_hash") out.push({ kind: "file", hash: a.hash });
    }
    if (passport.digital && passport.digital.fileHash && !out.some(f => f.kind === "file" && f.hash === passport.digital.fileHash)) out.push({ kind: "file", hash: passport.digital.fileHash });
    return out;
  }
  /** A file matches only by exact SHA-256; the answer names which declared original it is. */
  function matchFileHash(passport, sha256Hex) {
    const want = "sha256:" + String(sha256Hex).replace(/^0x/, "").toLowerCase();
    const hit = declaredFiles(passport).find(f => f.hash === want);
    return hit ? hit.kind : null;
  }
  /** Anchor types this page records but cannot check (NFC, C2PA, ...). Hash-bound files are checked elsewhere. */
  function uncheckedAnchors(passport) {
    const checked = ["photo", "file_hash", "unit_key_set"];
    return [...new Set((passport.anchors || []).map(a => a.type).filter(t => !checked.includes(t)))];
  }
  /** Raster formats only: an SVG or unknown bytes are never given to <img>. */
  function imageType(bytes) {
    const b = bytes;
    if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
    if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
    return null;
  }
  /** A reverted read means the registry has no such record; anything else is a connection problem. */
  function lookupFailure(err) {
    return err && err.code === "CALL_EXCEPTION" ? "notFound" : "error";
  }
  return Object.freeze({ declaredFiles, matchFileHash, uncheckedAnchors, imageType, lookupFailure });
});
