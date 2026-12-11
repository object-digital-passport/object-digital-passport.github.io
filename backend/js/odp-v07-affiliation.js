/* Display-only affiliation between B/P/M profiles on the pinned 0.7 deployment (SPEC section 4). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ODPV07Affiliation = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const CHAIN_ID = 137;
  const RELATIONS = "0x9f27bcc97edd3a8700991a6827a14bd9e53201f7";
  const REGISTRY = "0x3281492981dcd492cc2f7c17398134e1d3b5ca1f";
  const RUNTIME_HASH = "0xf53b1edce37f0cf5b711ff221cf63b24155c802977fcb5603feab7de8ad259c9";
  const ID = /^[BPM]-(?:[0-9]{3}-){3}[0-9]{3}$/;
  const TX = /^0x[0-9a-f]{64}$/i;
  const PAGE = 50, MAX_CHILDREN = 100; // SPEC: at most 100 active children per parent
  const ACTIONS = {
    propose: { method: "proposeAffiliation", arg: "parentId" },
    cancel: { method: "cancelAffiliationRequest", arg: "parentId" },
    confirm: { method: "confirmAffiliation", arg: "childId" },
    detach: { method: "detachAffiliation", arg: "childId" },
    leave: { method: "leaveAffiliation", arg: null }
  };

  async function finalizedBlock(provider) {
    const raw = await provider.send("eth_getBlockByNumber", ["finalized", false]);
    const number = Number(raw && raw.number);
    if (!raw || !/^0x[0-9a-f]+$/i.test(raw.number || "") || !Number.isSafeInteger(number)) throw new Error("Finalized block unavailable");
    return number;
  }
  /** Read-only client; refuses a contract whose runtime code or registry link differs from the approved deployment. */
  async function open(provider, abi, ethers, registryAbi) {
    if (!provider || !Array.isArray(abi) || !Array.isArray(registryAbi) || !ethers) throw new Error("Invalid relations configuration");
    if (Number((await provider.getNetwork()).chainId) !== CHAIN_ID) throw new Error("Wrong network");
    const first = await finalizedBlock(provider), code = await provider.getCode(RELATIONS, first);
    if (!code || code === "0x" || ethers.utils.keccak256(code).toLowerCase() !== RUNTIME_HASH) throw new Error("Relations code does not match the approved deployment");
    const contract = new ethers.Contract(RELATIONS, abi, provider);
    if (String(await contract.odpRegistry({ blockTag: first })).toLowerCase() !== REGISTRY) throw new Error("Relations are not linked to the approved registry");
    const registry = new ethers.Contract(REGISTRY, registryAbi, provider);
    // The registry reverts with EC(2) for a well-formed ID that is not registered; any other failure is a real read error.
    const missing = error => {
      for (let e = error, i = 0; e && i < 4; e = e.error, i++) {
        if (typeof e.data !== "string" || !/^0x[0-9a-f]+$/i.test(e.data)) continue;
        try { const parsed = new ethers.utils.Interface(registryAbi).parseError(e.data); return parsed.name === "EC" && Number(parsed.args[0]) === 2; } catch (_) { return false; }
      }
      return false;
    };
    const need = id => { if (!ID.test(id || "")) throw new Error("Invalid profile ID"); return id; };
    const validOrEmpty = id => { if (id !== "" && !ID.test(id)) throw new Error("Invalid relation record"); return id; };
    return {
      /** Everything is read at one finalized block so parent, history and children agree. */
      async audit(id) {
        need(id);
        const blockTag = await finalizedBlock(provider), options = { blockTag };
        // An unregistered ID returns the same empty relation defaults as a profile with no links, so say so first.
        let creator;
        try { creator = await registry.getCreator(id, options); } catch (error) { if (!missing(error)) throw error; creator = { creatorId: "" }; }
        if (creator.creatorId !== id) return { id, registered: false, blockNumber: blockTag };
        const [parent, trail] = await Promise.all([contract.getAffiliatedParent(id, options), contract.getAffiliationAudit(id, options)]);
        const children = []; let total = 0;
        for (let offset = 0; offset === 0 || (offset < total && offset < MAX_CHILDREN); offset += PAGE) {
          const page = await contract.getAffiliatedChildrenPaged(id, offset, PAGE, options);
          total = Number(page.total);
          if (!Number.isSafeInteger(total) || total < 0 || total > MAX_CHILDREN) throw new Error("Invalid relation record");
          children.push(...page.result.map(need));
        }
        if (children.length !== total || String(trail.activeParent) !== String(parent)) throw new Error("Relation records disagree");
        return { id, registered: true, parent: validOrEmpty(parent), joinedAt: Number(trail.joinedAt), detachedAt: Number(trail.detachedAt), lastDetachedFromParent: validOrEmpty(trail.lastDetachedFromParent), children, blockNumber: blockTag };
      },
      async pending(parentId, childId) {
        need(parentId); need(childId);
        return !!(await contract.isAffiliationPending(parentId, childId, { blockTag: await finalizedBlock(provider) }));
      },
      async parentOf(childId) { return validOrEmpty(await contract.getAffiliatedParent(need(childId), { blockTag: await finalizedBlock(provider) })); }
    };
  }
  function prepare({ action, target, abi, ethers }) {
    const spec = ACTIONS[action];
    if (!spec || !Array.isArray(abi) || !ethers || !ethers.utils || (spec.arg ? !ID.test(target || "") : target)) throw new Error("Invalid affiliation action");
    const data = new ethers.utils.Interface(abi).encodeFunctionData(spec.method, spec.arg ? [target] : []);
    return Object.freeze({ chainId: CHAIN_ID, to: RELATIONS, data });
  }
  /** Chain-state preconditions, checked before the wallet is asked. The contract still has the last word. */
  async function check({ action, target, wallet, reader, relations }) {
    if (!ACTIONS[action]) throw new Error("Invalid affiliation action");
    const own = (await reader.readProfileByWallet(wallet)).profile;
    const me = own && own.creatorId;
    if (!me || !ID.test(me)) return { state: "notInstitution" };
    if (ACTIONS[action].arg && target === me) return { state: "selfLink" };
    if (action === "propose") {
      try { if (!(await reader.readProfileById(target)).profile) return { state: "noSuchProfile" }; }
      catch (error) { if (/mismatch|CALL_EXCEPTION|revert/i.test(String(error && (error.code || error.message)))) return { state: "noSuchProfile" }; throw error; }
      if (await relations.parentOf(me)) return { state: "alreadyAffiliated" };
      if (await relations.pending(target, me)) return { state: "alreadyPending" };
    } else if (action === "cancel") {
      if (!(await relations.pending(target, me))) return { state: "notPending" };
    } else if (action === "confirm") {
      if (!(await relations.pending(me, target))) return { state: "notPending" };
    } else if (action === "detach") {
      if ((await relations.parentOf(target)) !== me) return { state: "notYourChild" };
    } else if (!(await relations.parentOf(me))) return { state: "noParent" };
    return { state: "ok", me };
  }
  /** True when the journalled transaction has a finalized receipt, whatever its outcome: the next check reads the chain afresh. */
  async function settled(ethereum, raw) {
    let journal;
    try { journal = JSON.parse(raw); } catch (_) { return false; }
    if (!journal) return false;
    // A "before-wallet" entry stays blocked: the wallet may have broadcast even though no hash came back. Only forget() releases it.
    if (journal.state !== "submitted" || !TX.test(journal.txHash || "")) return false;
    try {
      const [receipt, finalized] = await Promise.all([
        ethereum.request({ method: "eth_getTransactionReceipt", params: [journal.txHash] }),
        ethereum.request({ method: "eth_getBlockByNumber", params: ["finalized", false] })
      ]);
      return !!(receipt && finalized && String(receipt.transactionHash).toLowerCase() === journal.txHash && /^0x[0-9a-f]+$/i.test(receipt.blockNumber || "") && Number(receipt.blockNumber) <= Number(finalized.number));
    } catch (_) { return false; }
  }
  const journalKey = (wallet, action, target) => "odp-v07-affiliation:" + RELATIONS + ":" + wallet.toLowerCase() + ":" + action + ":" + (target || "");
  /** Explicit recovery: the user has checked wallet history and pending transactions. Under the send() lock, only the exact entry the user was shown is dropped; a newer entry from another tab stays. */
  function forget({ action, target, wallet, storage, locks, entry }) {
    if (!ACTIONS[action] || !/^0x[0-9a-f]{40}$/i.test(wallet || "") || !storage || !locks || typeof locks.request !== "function" || typeof entry !== "string") throw new Error("Invalid affiliation action");
    const key = journalKey(wallet, action, target);
    return locks.request(key, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("Affiliation operation already in progress");
      try {
        if (storage.getItem(key) !== entry) return { state: "stale" };
        storage.removeItem(key);
      } catch (_) { throw new Error("Affiliation journal unavailable"); }
      return { state: "forgotten" };
    });
  }
  /** The lock and persistent journal prevent a second prompt after an uncertain hand-off. EOA wallets only. */
  async function send({ action, target, wallet, ethereum, reader, relations, storage, locks, abi, ethers, now = Date.now() }) {
    if (!ethers || !ethers.utils.isAddress(wallet) || !ethereum || !reader || !relations || !storage || !locks || typeof locks.request !== "function") throw new Error("Affiliation prerequisites unavailable");
    const normalized = wallet.toLowerCase(), key = journalKey(wallet, action, target);
    return locks.request(key, { ifAvailable: true }, async lock => {
      if (!lock) throw new Error("Affiliation operation already in progress");
      const plan = prepare({ action, target, abi, ethers });
      let existing;
      try { existing = storage.getItem(key); } catch (_) { throw new Error("Affiliation journal unavailable"); }
      if (existing !== null) {
        if (!(await settled(ethereum, existing))) return { state: "unresolved", entry: existing };
        try { storage.removeItem(key); } catch (_) { throw new Error("Affiliation journal unavailable"); }
      }
      const verdict = await check({ action, target, wallet, reader, relations });
      if (verdict.state !== "ok") return verdict;
      async function checkWallet() {
        const [chain, accounts] = await Promise.all([ethereum.request({ method: "eth_chainId" }), ethereum.request({ method: "eth_accounts" })]);
        if (Number(chain) !== CHAIN_ID || !Array.isArray(accounts) || accounts.length !== 1 || String(accounts[0]).toLowerCase() !== normalized) throw new Error("Wallet account or network changed");
      }
      await checkWallet();
      const code = await ethereum.request({ method: "eth_getCode", params: [wallet, "latest"] });
      if (typeof code !== "string" || code.toLowerCase() !== "0x") throw new Error("Only an externally owned account can send this here");
      const tx = { from: wallet, to: plan.to, data: plan.data, value: "0x0" };
      await ethereum.request({ method: "eth_estimateGas", params: [tx] });
      await checkWallet();
      const journal = JSON.stringify({ version: 1, wallet: normalized, relations: RELATIONS, action, target: target || "", state: "before-wallet", at: now });
      try {
        storage.setItem(key, journal);
        if (storage.getItem(key) !== journal) throw new Error("write");
      } catch (_) { throw new Error("Affiliation journal unavailable"); }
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
  return Object.freeze({ RELATIONS, RUNTIME_HASH, ID, open, prepare, check, send, forget });
});
