/* Wallet document anchor for the pinned 0.7 deployment (SPEC section 11): record or look up a file's SHA-256. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ODPV07Document = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const CHAIN_ID = 137;
  const ANCHOR = "0x6bc2fc372e38f03f9e2aaa53206bcd49b78a9cde";
  const REGISTRY = "0x3281492981dcd492cc2f7c17398134e1d3b5ca1f";
  const RUNTIME_HASH = "0x0067288b1d59ecbc580708d430872e16ed6d0166241cf09a59bf8ed5b8b3d974";
  const DEPLOYMENT_BLOCK = 94434912;
  const HASH = /^0x[0-9a-f]{64}$/i;
  const ZERO = /^0x0{64}$/;

  /** SHA-256 of the exact bytes; the file never leaves the browser. */
  async function hashBytes(bytes, subtle) {
    const digest = new Uint8Array(await subtle.digest("SHA-256", bytes));
    return "0x" + Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
  }
  /** Optional link, at most 512 UTF-8 bytes (SPEC section 11); only http(s) is offered to the person checking. */
  function normalizeUri(uri) {
    const value = String(uri || "").trim();
    if (!value) return "";
    if (new TextEncoder().encode(value).length > 512) throw new Error("URI too long");
    let parsed;
    try { parsed = new URL(value); } catch (_) { throw new Error("Invalid URI"); }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Invalid URI");
    return value;
  }
  function prepare({ hash, uri, abi, ethers }) {
    if (!HASH.test(hash || "") || ZERO.test(hash) || !Array.isArray(abi) || !ethers || !ethers.utils) throw new Error("Invalid document anchor");
    const data = new ethers.utils.Interface(abi).encodeFunctionData("attestExternalDocument", [hash.toLowerCase(), normalizeUri(uri)]);
    return Object.freeze({ chainId: CHAIN_ID, to: ANCHOR, data });
  }
  async function finalizedBlock(provider) {
    const raw = await provider.send("eth_getBlockByNumber", ["finalized", false]);
    const number = Number(raw && raw.number);
    if (!raw || !/^0x[0-9a-f]+$/i.test(raw.number || "") || !Number.isSafeInteger(number)) throw new Error("Finalized block unavailable");
    return number;
  }
  /** Read-only client; refuses any contract whose runtime code or registry link differs from the approved deployment. */
  async function open(provider, abi, ethers) {
    if (!provider || !Array.isArray(abi) || !ethers) throw new Error("Invalid anchor configuration");
    if (Number((await provider.getNetwork()).chainId) !== CHAIN_ID) throw new Error("Wrong network");
    const block = await finalizedBlock(provider);
    const code = await provider.getCode(ANCHOR, block);
    if (!code || code === "0x" || ethers.utils.keccak256(code).toLowerCase() !== RUNTIME_HASH) throw new Error("Anchor code does not match the approved deployment");
    const contract = new ethers.Contract(ANCHOR, abi, provider);
    if (String(await contract.odpRegistry({ blockTag: block })).toLowerCase() !== REGISTRY) throw new Error("Anchor is not linked to the approved registry");
    const iface = new ethers.utils.Interface(abi);
    async function get(wallet, hash, blockTag) {
      if (!ethers.utils.isAddress(wallet) || !HASH.test(hash || "")) throw new Error("Invalid lookup");
      const r = await contract.getExternalDocumentAttestation(wallet, hash.toLowerCase(), { blockTag: blockTag ?? await finalizedBlock(provider) });
      return r.attested ? { attested: true, wallet: ethers.utils.getAddress(wallet), creatorId: r.creatorId, timestamp: Number(r.timestamp), uri: r.documentUri } : { attested: false };
    }
    return {
      get,
      /** Every wallet that recorded this hash. The log only names candidates; each is confirmed from contract state. */
      async find(hash) {
        if (!HASH.test(hash || "")) throw new Error("Invalid lookup");
        const block = await finalizedBlock(provider);
        const logs = await provider.getLogs({ address: ANCHOR, topics: [iface.getEventTopic("ExternalDocumentAttested"), null, null, hash.toLowerCase()], fromBlock: DEPLOYMENT_BLOCK, toBlock: block });
        if (logs.length > 256) throw new Error("Too many results");
        const wallets = [...new Set(logs.map(log => ethers.utils.getAddress(iface.parseLog(log).args.attestor)))];
        return (await Promise.all(wallets.map(w => get(w, hash, block)))).filter(r => r.attested);
      }
    };
  }
  /** The old attempt may have carried a different URI, so compare the function and document hash only. */
  function anchorsHash(input, hash, abi, ethers) {
    try {
      const iface = new ethers.utils.Interface(abi), call = iface.parseTransaction({ data: input });
      return call.name === "attestExternalDocument" && String(call.args[0]).toLowerCase() === hash.toLowerCase();
    } catch (_) { return false; }
  }
  /** True only if the journalled transaction anchors this document, from this wallet, and failed in a finalized block. */
  async function failedFinalized(ethereum, raw, wallet, hash, abi, ethers) {
    let journal;
    try { journal = JSON.parse(raw); } catch (_) { return false; }
    if (!journal || journal.state !== "submitted" || !HASH.test(journal.txHash || "")) return false;
    try {
      const [tx, receipt, finalized] = await Promise.all([
        ethereum.request({ method: "eth_getTransactionByHash", params: [journal.txHash] }),
        ethereum.request({ method: "eth_getTransactionReceipt", params: [journal.txHash] }),
        ethereum.request({ method: "eth_getBlockByNumber", params: ["finalized", false] })
      ]);
      const same = a => String(a || "").toLowerCase();
      return !!(tx && receipt && finalized && same(tx.hash) === journal.txHash && same(tx.from) === wallet.toLowerCase() && same(tx.to) === ANCHOR &&
        anchorsHash(tx.input, hash, abi, ethers) && same(receipt.transactionHash) === journal.txHash && receipt.status === "0x0" &&
        /^0x[0-9a-f]+$/i.test(receipt.blockNumber || "") && Number(receipt.blockNumber) <= Number(finalized.number));
    } catch (_) { return false; }
  }
  /** The lock and persistent journal prevent a second prompt after an uncertain hand-off. EOA wallets only. */
  async function record({ hash, uri, wallet, ethereum, reader, anchor, storage, locks, abi, ethers }) {
    if (!ethers || !ethers.utils.isAddress(wallet) || !ethereum || !reader || !anchor || !storage || !locks || typeof locks.request !== "function") throw new Error("Anchor prerequisites unavailable");
    const normalized = wallet.toLowerCase(), key = "odp-v07-document:" + ANCHOR + ":" + normalized + ":" + String(hash).toLowerCase();
    return locks.request(key, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("Anchor operation already in progress");
      const plan = prepare({ hash, uri, abi, ethers });
      let existing;
      try { existing = storage.getItem(key); } catch (_) { throw new Error("Anchor journal unavailable"); }
      if (!(await reader.readProfileByWallet(wallet)).profile) return { state: "noProfile" };
      const current = await anchor.get(wallet, hash);
      if (current.attested) return { state: "recorded", attestation: current };
      if (existing !== null) {
        // Only a finalized, matching, failed receipt frees the journal; unknown or pending stays blocked.
        if (!(await failedFinalized(ethereum, existing, wallet, hash, abi, ethers))) return { state: "unresolved" };
        try { storage.removeItem(key); } catch (_) { throw new Error("Anchor journal unavailable"); }
        return { state: "failed" };
      }
      async function checkWallet() {
        const [chain, accounts] = await Promise.all([ethereum.request({ method: "eth_chainId" }), ethereum.request({ method: "eth_accounts" })]);
        if (Number(chain) !== CHAIN_ID || !Array.isArray(accounts) || accounts.length !== 1 || String(accounts[0]).toLowerCase() !== normalized) throw new Error("Wallet account or network changed");
      }
      await checkWallet();
      const code = await ethereum.request({ method: "eth_getCode", params: [wallet, "latest"] });
      if (typeof code !== "string" || code.toLowerCase() !== "0x") throw new Error("Only an externally owned account can record a document here");
      const tx = { from: wallet, to: plan.to, data: plan.data, value: "0x0" };
      await ethereum.request({ method: "eth_estimateGas", params: [tx] });
      await checkWallet();
      const journal = JSON.stringify({ version: 1, wallet: normalized, anchor: ANCHOR, hash: hash.toLowerCase(), state: "before-wallet" });
      try {
        storage.setItem(key, journal);
        if (storage.getItem(key) !== journal) throw new Error("write");
      } catch (_) { throw new Error("Anchor journal unavailable"); }
      let txHash;
      try { txHash = await ethereum.request({ method: "eth_sendTransaction", params: [tx] }); }
      catch (error) {
        if (error && error.code === 4001) { try { storage.removeItem(key); } catch (_) {} return { state: "rejected" }; }
        return { state: "unresolved" };
      }
      if (!HASH.test(txHash || "")) return { state: "unresolved" };
      try { storage.setItem(key, JSON.stringify({ version: 1, wallet: normalized, anchor: ANCHOR, hash: hash.toLowerCase(), state: "submitted", txHash: txHash.toLowerCase() })); } catch (_) {}
      return { state: "submitted", hash: txHash };
    });
  }
  return Object.freeze({ ANCHOR, hashBytes, normalizeUri, prepare, open, record });
});
