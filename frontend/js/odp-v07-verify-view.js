/* Pure helpers for verify-07: no DOM, so they run under node --test against the normative vectors. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ODPV07VerifyView = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /** Hashes a passport declares for original files: primary/preview photos and the digital original. */
  function declaredFiles(passport) {
    const out = [];
    const photos = (passport.anchors || []).filter(a => a.type === "photo" && !(a.data && a.data.role === "preview"));
    // Same choice as preparePassport(): the explicit primary, else the first photo.
    const primary = photos.find(a => a.data && a.data.role === "primary") || photos[0];
    for (const a of passport.anchors || []) {
      if (a.type === "photo") out.push({ kind: a.data && a.data.role === "preview" ? "preview" : a === primary ? "photo" : "extra", hash: a.hash });
      if (a.type === "file_hash") out.push({ kind: "file", hash: a.hash });
    }
    if (passport.digital && passport.digital.fileHash && !out.some(f => f.kind === "file" && f.hash === passport.digital.fileHash)) out.push({ kind: "file", hash: passport.digital.fileHash });
    return out;
  }
  /** A file matches only by exact SHA-256; the answer names which declared original it is. */
  function matchFileHash(passport, sha256Hex) {
    const want = "sha256:" + String(sha256Hex).replace(/^0x/, "").toLowerCase();
    // Anchors may share a hash; report the strongest binding (registry image/file) first.
    const kinds = declaredFiles(passport).filter(f => f.hash === want).map(f => f.kind);
    return ["photo", "file", "preview", "extra"].find(k => kinds.includes(k)) || null;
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
  const ecData = code => "0x9d62d4fc" + code.toString(16).padStart(64, "0"); // ABI-encoded EC(code)
  /** Only the registry's own revert (EC(12) passport, EC(2) profile) is "not found"; undecodable or empty reverts stay errors. */
  function lookupFailure(err, code = 12) {
    if (!err || err.code !== "CALL_EXCEPTION") return "error";
    if (err.errorName === "EC") return err.errorArgs && Number(err.errorArgs[0]) === code ? "notFound" : "error";
    const data = [err.data, err.error && err.error.data, err.error && err.error.error && err.error.error.data].find(d => typeof d === "string");
    return data && data.toLowerCase() === ecData(code) ? "notFound" : "error";
  }
  function passportDocument(record) {
    const { header, classification, media, release } = record;
    return {
      id: "did:odp:passport:" + header.passportId,
      odpPassport: {
        passportId: header.passportId,
        profileId: header.creatorId,
        title: header.title,
        authorName: header.authorName,
        objectType: header.objectType,
        dataHash: media.dataHash,
        anchorsHash: media.anchorsHash,
        revoked: classification.revoked,
        registeredAt: String(classification.timestamp),
        printFinalizedAt: String(release.printFinalizedAt),
        snapshot: {
          chainId: String(record.chainId),
          registry: record.registry,
          blockNumber: String(record.blockNumber),
          blockHash: record.blockHash,
        },
      },
    };
  }
  return Object.freeze({ declaredFiles, matchFileHash, uncheckedAnchors, imageType, lookupFailure, passportDocument });
});
