/* Passport list and hosting-location editor for the pinned 0.7 deployment (SPEC section 13, Hosting). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ODPV07Passports = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const CHAIN_ID = 137;
  const REGISTRY = "0x3281492981dcd492cc2f7c17398134e1d3b5ca1f";
  const REGISTRY_HASH = "0x9da6429fcf47e638377081bab80189877574ef33a6d1468dd4ac466bbc5ea7ec";
  const HOSTING = "0x7cfb16693ffd0e26fc6380fd7503b360ba02fcc3";
  const HOSTING_HASH = "0x5ddf7544a8a61d7105da871eb5aac35a999629af421142f5ed8581ceb842941a";
  const PASSPORT = /^ODP-[0-9]{4}-(?:0[1-9]|1[0-2])-[0-9]{9}$/;
  const PROFILE = /^[CBPM]-(?:[0-9]{3}-){3}[0-9]{3}$/;
  const TX = /^0x[0-9a-f]{64}$/i;
  const PAGE = 25, MAX_BYTES = 512; // SPEC: page reads capped at 100; each location at most 512 bytes

  /** Several addresses of the same bytes may share one field, separated by single spaces (SPEC, Hosting). */
  function checkLocation(value) {
    if (typeof value !== "string") return "type";
    if (value === "") return "";
    if (new TextEncoder().encode(value).length > MAX_BYTES) return "tooLong";
    for (const part of value.split(" ")) {
      if (!/^(?:https:\/\/|ipfs:\/\/|ar:\/\/)[\x21-\x7e]+$/.test(part)) return "badUrl";
      if (part.startsWith("https://")) {
        let url; try { url = new URL(part); } catch (_) { return "badUrl"; }
        if (url.username || url.password) return "badUrl";
      }
    }
    return "";
  }
  /** The exact host of every https address, shown before anyone follows a link (CA-14.3). */
  function hosts(value) {
    return [...new Set(String(value).split(" ").filter(p => p.startsWith("https://")).map(p => { try { return new URL(p).host; } catch (_) { return ""; } }).filter(Boolean))];
  }
  async function finalizedBlock(provider) {
    const raw = await provider.send("eth_getBlockByNumber", ["finalized", false]);
    const number = Number(raw && raw.number);
    if (!raw || !/^0x[0-9a-f]+$/i.test(raw.number || "") || !Number.isSafeInteger(number)) throw new Error("Finalized block unavailable");
    return number;
  }
  /** Registry and hosting code are checked against the approved deployment before anything is read. */
  async function open(provider, registryAbi, hostingAbi, ethers) {
    if (!provider || !Array.isArray(registryAbi) || !Array.isArray(hostingAbi) || !ethers) throw new Error("Invalid passports configuration");
    if (Number((await provider.getNetwork()).chainId) !== CHAIN_ID) throw new Error("Wrong network");
    const first = await finalizedBlock(provider);
    for (const [address, hash] of [[REGISTRY, REGISTRY_HASH], [HOSTING, HOSTING_HASH]]) {
      const code = await provider.getCode(address, first);
      if (!code || code === "0x" || ethers.utils.keccak256(code).toLowerCase() !== hash) throw new Error("Contract code does not match the approved deployment");
    }
    const registry = new ethers.Contract(REGISTRY, registryAbi, provider), hosting = new ethers.Contract(HOSTING, hostingAbi, provider);
    if (String(await hosting.odpRegistry({ blockTag: first })).toLowerCase() !== REGISTRY) throw new Error("Hosting is not linked to the approved registry");
    // The registry reverts with EC(2) for an unregistered profile; any other failure is a real read error.
    const missing = error => {
      for (let e = error, i = 0; e && i < 4; e = e.error, i++) {
        if (typeof e.data !== "string" || !/^0x[0-9a-f]+$/i.test(e.data)) continue;
        try { const parsed = new ethers.utils.Interface(registryAbi).parseError(e.data); return parsed.name === "EC" && Number(parsed.args[0]) === 2; } catch (_) { return false; }
      }
      return false;
    };
    return {
      /** Passports of a profile ID or a wallet, one finalized block per page. */
      async list(owner, offset = 0) {
        if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("Invalid offset");
        const blockTag = await finalizedBlock(provider), options = { blockTag };
        let wallet = owner, profileId = "";
        if (PROFILE.test(owner || "")) {
          let record;
          try { record = await registry.getCreator(owner, options); } catch (error) { if (!missing(error)) throw error; record = null; }
          if (!record || record.creatorId !== owner || !ethers.utils.isAddress(record.wallet)) return { registered: false, blockNumber: blockTag };
          wallet = record.wallet; profileId = owner;
        } else if (!ethers.utils.isAddress(owner || "")) throw new Error("Invalid owner");
        const page = await registry.getPassportsByCreatorPaged(wallet, offset, PAGE, options), total = Number(page.total);
        if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(page.result) || page.result.length > PAGE || page.result.some(id => !PASSPORT.test(id))) throw new Error("Invalid passport list");
        return { registered: true, wallet: wallet.toLowerCase(), profileId, passports: [...page.result], total, offset, blockNumber: blockTag };
      },
      /** Current locations plus who may change them, read at one finalized block. */
      async locations(passportId, tag = "finalized") {
        if (!PASSPORT.test(passportId || "") || (tag !== "finalized" && tag !== "latest")) throw new Error("Invalid passport ID");
        // "latest" is only for the last check before a send: an update mined but not yet finalized must not be overwritten.
        let blockTag;
        if (tag === "latest") { const head = await provider.getBlock("latest"); blockTag = head && head.number; if (!Number.isSafeInteger(blockTag)) throw new Error("Latest block unavailable"); }
        else blockTag = await finalizedBlock(provider);
        const options = { blockTag };
        if (!(await registry.passportExists(passportId, options))) return { exists: false, blockNumber: blockTag };
        const header = await registry.getPassportHeader(passportId, options);
        if (header.passportId !== passportId || !ethers.utils.isAddress(header.creator)) throw new Error("Passport record mismatch");
        const [places, delegation, block] = await Promise.all([hosting.getLocations(passportId, options), hosting.getPublishingDelegation(header.creator, options), provider.getBlock(blockTag)]);
        if (typeof places.dataUrl !== "string" || typeof places.imageUrl !== "string" || !block || !Number.isSafeInteger(block.timestamp)) throw new Error("Invalid location record");
        return { exists: true, passportId, issuer: header.creator.toLowerCase(), dataUrl: places.dataUrl, imageUrl: places.imageUrl, updatedAt: Number(places.updatedAt),
          agent: String(delegation.agent).toLowerCase(), agentExpiresAt: Number(delegation.expiresAt), blockTime: block.timestamp, blockNumber: blockTag };
      }
    };
  }
  /** Who may edit: the issuer, or its publishing agent while now < expiresAt. */
  function canEdit(info, wallet) {
    const me = String(wallet).toLowerCase();
    return info.exists && (me === info.issuer || (me === info.agent && info.agent !== "0x" + "0".repeat(40) && info.blockTime < info.agentExpiresAt));
  }
  function prepare({ passportId, dataUrl, imageUrl, abi, ethers }) {
    if (!PASSPORT.test(passportId || "") || checkLocation(dataUrl) !== "" || checkLocation(imageUrl) !== "" || !Array.isArray(abi) || !ethers || !ethers.utils) throw new Error("Invalid locations");
    return Object.freeze({ chainId: CHAIN_ID, to: HOSTING, data: new ethers.utils.Interface(abi).encodeFunctionData("updateLocations", [passportId, dataUrl, imageUrl]) });
  }
  const journalKey = (wallet, passportId) => "odp-v07-hosting:" + HOSTING + ":" + wallet.toLowerCase() + ":" + passportId;
  /** True when the journalled transaction has a finalized receipt, whatever its outcome: the next check reads the chain afresh. */
  async function settled(ethereum, raw) {
    let journal;
    try { journal = JSON.parse(raw); } catch (_) { return false; }
    // A "before-wallet" entry stays blocked: the wallet may have broadcast even though no hash came back. Only forget() releases it.
    if (!journal || journal.state !== "submitted" || !TX.test(journal.txHash || "")) return false;
    try {
      const [receipt, finalized] = await Promise.all([
        ethereum.request({ method: "eth_getTransactionReceipt", params: [journal.txHash] }),
        ethereum.request({ method: "eth_getBlockByNumber", params: ["finalized", false] })
      ]);
      return !!(receipt && finalized && String(receipt.transactionHash).toLowerCase() === journal.txHash && /^0x[0-9a-f]+$/i.test(receipt.blockNumber || "") && Number(receipt.blockNumber) <= Number(finalized.number));
    } catch (_) { return false; }
  }
  /** Explicit recovery under the send() lock: only the exact entry the user was shown is dropped. */
  function forget({ passportId, wallet, storage, locks, entry }) {
    if (!PASSPORT.test(passportId || "") || !/^0x[0-9a-f]{40}$/i.test(wallet || "") || !storage || !locks || typeof locks.request !== "function" || typeof entry !== "string") throw new Error("Invalid locations action");
    const key = journalKey(wallet, passportId);
    return locks.request(key, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("Locations operation already in progress");
      try {
        if (storage.getItem(key) !== entry) return { state: "stale" };
        storage.removeItem(key);
      } catch (_) { throw new Error("Locations journal unavailable"); }
      return { state: "forgotten" };
    });
  }
  /** Lock and persistent journal prevent a second prompt after an uncertain hand-off. EOA wallets only. */
  async function send({ passportId, dataUrl, imageUrl, base, wallet, ethereum, client, storage, locks, abi, ethers, isCancelled, now = Date.now() }) {
    if (!ethers || !ethers.utils.isAddress(wallet) || !ethereum || !client || !storage || !locks || typeof locks.request !== "function") throw new Error("Locations prerequisites unavailable");
    if (!base || typeof base.dataUrl !== "string" || typeof base.imageUrl !== "string") throw new Error("Locations prerequisites unavailable");
    const normalized = wallet.toLowerCase(), key = journalKey(wallet, passportId);
    return locks.request(key, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("Locations operation already in progress");
      const plan = prepare({ passportId, dataUrl, imageUrl, abi, ethers });
      let existing;
      try { existing = storage.getItem(key); } catch (_) { throw new Error("Locations journal unavailable"); }
      if (existing !== null) {
        if (!(await settled(ethereum, existing))) return { state: "unresolved", entry: existing };
        try { storage.removeItem(key); } catch (_) { throw new Error("Locations journal unavailable"); }
      }
      const info = await client.locations(passportId);
      if (!info.exists) return { state: "noSuchPassport" };
      if (!canEdit(info, wallet)) return { state: "notAllowed" };
      // updateLocations replaces both fields: refuse if either differs from the pair the user reviewed, so nobody else's update is overwritten.
      if (info.dataUrl !== base.dataUrl || info.imageUrl !== base.imageUrl) return { state: "changedOnChain" };
      if (info.dataUrl === dataUrl && info.imageUrl === imageUrl) return { state: "unchanged" };
      async function checkWallet() {
        const [chain, accounts] = await Promise.all([ethereum.request({ method: "eth_chainId" }), ethereum.request({ method: "eth_accounts" })]);
        if (Number(chain) !== CHAIN_ID || !Array.isArray(accounts) || accounts.length !== 1 || String(accounts[0]).toLowerCase() !== normalized) throw new Error("Wallet account or network changed");
      }
      await checkWallet();
      const code = await ethereum.request({ method: "eth_getCode", params: [wallet, "latest"] });
      if (typeof code !== "string" || code.toLowerCase() !== "0x") throw new Error("Only an externally owned account can send this here");
      const tx = { from: wallet, to: plan.to, data: plan.data, value: "0x0" };
      await ethereum.request({ method: "eth_estimateGas", params: [tx] });
      const latest = await client.locations(passportId, "latest");
      await checkWallet();
      if (isCancelled?.()) return { state: "cancelled" };
      if (!latest.exists || latest.dataUrl !== base.dataUrl || latest.imageUrl !== base.imageUrl) return { state: "changedOnChain" };
      const journal = JSON.stringify({ version: 1, wallet: normalized, hosting: HOSTING, passportId, state: "before-wallet", at: now });
      try {
        storage.setItem(key, journal);
        if (storage.getItem(key) !== journal) throw new Error("write");
      } catch (_) { throw new Error("Locations journal unavailable"); }
      let txHash;
      try { txHash = await ethereum.request({ method: "eth_sendTransaction", params: [tx] }); }
      catch (error) {
        if (error && error.code === 4001) { try { storage.removeItem(key); } catch (_) {} return { state: "rejected" }; }
        return { state: "unresolved", entry: journal };
      }
      if (!TX.test(txHash || "")) return { state: "unresolved", entry: journal };
      try { storage.setItem(key, JSON.stringify({ ...JSON.parse(journal), state: "submitted", txHash: txHash.toLowerCase() })); } catch (_) {}
      return { state: "submitted", hash: txHash };
    });
  }
  return Object.freeze({ HOSTING, PASSPORT, PROFILE, PAGE, checkLocation, hosts, open, canEdit, prepare, send, forget });
});
