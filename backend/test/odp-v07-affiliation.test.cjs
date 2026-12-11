const { test } = require('node:test');
const assert = require('node:assert/strict');
const ethers = require('ethers');
const abi = require('../config/odp-0.7/ODPRegistryRelations.json');
const A = require('../js/odp-v07-affiliation.js');
const wallet = '0x' + '1'.repeat(40), ME = 'B-111-111-111-111', OTHER = 'P-222-222-222-222';
const abiRegistry = require('../config/odp-0.7/ObjectDigitalPassport.json');
const iface = new ethers.utils.Interface(abi);

test('encodes each action for the pinned relations contract and rejects bad targets', () => {
  const expected = { propose: ['proposeAffiliation', [OTHER]], cancel: ['cancelAffiliationRequest', [OTHER]], confirm: ['confirmAffiliation', [OTHER]], detach: ['detachAffiliation', [OTHER]], leave: ['leaveAffiliation', []] };
  for (const [action, [name, args]] of Object.entries(expected)) {
    const plan = A.prepare({ action, target: action === 'leave' ? undefined : OTHER, abi, ethers });
    assert.equal(plan.to, A.RELATIONS);
    const decoded = iface.parseTransaction({ data: plan.data });
    assert.equal(decoded.name, name); assert.deepEqual([...decoded.args], args);
  }
  for (const bad of [{ action: 'propose', target: 'C-111-111-111-111' }, { action: 'propose' }, { action: 'leave', target: OTHER }, { action: 'burn', target: OTHER }]) assert.throws(() => A.prepare({ ...bad, abi, ethers }), /Invalid/);
});

function setup({ profile = ME, parent = '', pending = false, targetExists = true, childParent = '', code = '0x', sendError } = {}) {
  const mem = new Map(), sent = [], receipts = {};
  const storage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const ethereum = { request: async ({ method, params }) => {
    if (method === 'eth_chainId') return '0x89';
    if (method === 'eth_accounts') return [wallet];
    if (method === 'eth_getCode') return code;
    if (method === 'eth_estimateGas') return '0x1';
    if (method === 'eth_getBlockByNumber') return { number: '0x20' };
    if (method === 'eth_getTransactionReceipt') return receipts[params[0]] ?? null;
    if (method === 'eth_sendTransaction') { if (sendError) throw sendError; sent.push(params[0]); return '0x' + 'c'.repeat(64); }
  } };
  return { sent, storage, ethereum, wallet, abi, ethers, receipts, locks: { request: async (_k, _o, fn) => fn({}) },
    reader: { readProfileByWallet: async () => ({ profile: profile ? { creatorId: profile } : null }),
      readProfileById: async () => { if (!targetExists) throw new Error('Profile record mismatch'); return { profile: { creatorId: OTHER } }; } },
    relations: { parentOf: async id => id === ME ? parent : childParent, pending: async () => pending } };
}
test('propose sends once, then stays blocked until the transaction is finalized', async () => {
  const a = setup(), r = await A.send({ ...a, action: 'propose', target: OTHER });
  assert.equal(r.state, 'submitted'); assert.equal(a.sent.length, 1);
  assert.equal(iface.parseTransaction({ data: a.sent[0].data }).name, 'proposeAffiliation');
  assert.equal((await A.send({ ...a, action: 'propose', target: OTHER })).state, 'unresolved'); assert.equal(a.sent.length, 1);
  a.receipts['0x' + 'c'.repeat(64)] = { transactionHash: '0x' + 'c'.repeat(64), blockNumber: '0x10' };
  a.relations.pending = async () => true; // the proposal is on chain now
  assert.equal((await A.send({ ...a, action: 'propose', target: OTHER })).state, 'alreadyPending'); assert.equal(a.sent.length, 1);
});
test('a journal without a transaction hash stays blocked until the user forgets it', async () => {
  const a = setup({ parent: 'P-222-222-222-222' }), t0 = 1_000_000;
  const key = 'odp-v07-affiliation:' + A.RELATIONS + ':' + wallet + ':leave:';
  a.storage.setItem(key, JSON.stringify({ state: 'before-wallet', at: t0 }));
  assert.equal((await A.send({ ...a, action: 'leave', now: t0 + 86_400_000 })).state, 'unresolved');
  assert.equal(a.sent.length, 0);
  const shown = (await A.send({ ...a, action: 'leave', now: t0 })).entry;
  assert.equal((await A.forget({ action: 'leave', wallet, storage: a.storage, locks: a.locks, entry: shown })).state, 'forgotten');
  assert.equal((await A.send({ ...a, action: 'leave', now: t0 + 86_400_000 })).state, 'submitted');
  assert.equal(a.sent.length, 1);
  // a stale tab must not delete the newer entry (which holds a pending transaction hash)
  assert.equal((await A.forget({ action: 'leave', wallet, storage: a.storage, locks: a.locks, entry: shown })).state, 'stale');
  assert.notEqual(a.storage.getItem(key), null);
  assert.equal((await A.send({ ...a, action: 'leave', now: t0 + 86_400_001 })).state, 'unresolved');
  assert.equal(a.sent.length, 1);
  // and recovery is refused while another operation holds the lock
  await assert.rejects(A.forget({ action: 'leave', wallet, storage: a.storage, locks: { request: async (_k, _o, fn) => fn(null) }, entry: shown }), /in progress/);
});
test('preconditions stop before the wallet', async () => {
  const cases = [
    [{ profile: null }, 'propose', OTHER, 'notInstitution'], [{ profile: 'C-111-111-111-111' }, 'propose', OTHER, 'notInstitution'],
    [{}, 'propose', ME, 'selfLink'], [{ targetExists: false }, 'propose', OTHER, 'noSuchProfile'], [{ parent: 'P-333-333-333-333' }, 'propose', OTHER, 'alreadyAffiliated'],
    [{ pending: true }, 'propose', OTHER, 'alreadyPending'], [{}, 'cancel', OTHER, 'notPending'], [{}, 'confirm', OTHER, 'notPending'],
    [{ childParent: 'P-333-333-333-333' }, 'detach', OTHER, 'notYourChild'], [{}, 'leave', undefined, 'noParent']
  ];
  for (const [over, action, target, state] of cases) { const a = setup(over); assert.equal((await A.send({ ...a, action, target })).state, state, state); assert.equal(a.sent.length, 0); }
});
test('confirm and detach pass their checks; contract wallets and rejections are handled', async () => {
  assert.equal((await A.send({ ...setup({ pending: true }), action: 'confirm', target: OTHER })).state, 'submitted');
  assert.equal((await A.send({ ...setup({ childParent: ME }), action: 'detach', target: OTHER })).state, 'submitted');
  await assert.rejects(A.send({ ...setup({ pending: true, code: '0x60' }), action: 'confirm', target: OTHER }), /externally owned/);
  const a = setup({ pending: true, sendError: { code: 4001 } });
  assert.equal((await A.send({ ...a, action: 'confirm', target: OTHER })).state, 'rejected');
  assert.equal((await A.send({ ...a, sendError: undefined, ethereum: setup({ pending: true }).ethereum, action: 'confirm', target: OTHER })).state, 'submitted');
});

function fakeChain(data) {
  const provider = { getNetwork: async () => ({ chainId: 137 }), getCode: async () => '0x60', send: async () => ({ number: '0x20' }) };
  class Contract {
    odpRegistry = async () => '0x3281492981dCD492cc2f7c17398134e1D3b5cA1f';
    getAffiliatedParent = async () => data.parent;
    getAffiliationAudit = async () => ({ activeParent: data.parent, joinedAt: 5, detachedAt: 0, lastDetachedFromParent: '' });
    getAffiliatedChildrenPaged = async (_id, offset) => ({ result: data.children.slice(offset, offset + 50), total: data.children.length });
    isAffiliationPending = async () => data.pending;
    getCreator = async id => {
      if (data.unregistered) { const e = new Error('call revert exception'); e.code = 'CALL_EXCEPTION'; e.data = new ethers.utils.Interface(abiRegistry).encodeErrorResult('EC', [data.unregistered === 'other' ? 3 : 2]); throw e; }
      return { creatorId: id };
    };
  }
  return { provider, fakeEthers: { utils: { keccak256: () => A.RUNTIME_HASH, Interface: ethers.utils.Interface }, Contract } };
}
test('audit reads parent, history and children from one finalized block', async () => {
  const kids = Array.from({ length: 60 }, (_, i) => 'M-' + String(100 + i) + '-000-000-000');
  const { provider, fakeEthers } = fakeChain({ parent: OTHER, children: kids, pending: true });
  const client = await A.open(provider, abi, fakeEthers, abiRegistry), r = await client.audit(ME);
  assert.equal(r.parent, OTHER); assert.equal(r.children.length, 60); assert.equal(r.joinedAt, 5); assert.equal(r.blockNumber, 32);
  assert.equal(await client.pending(OTHER, ME), true);
  assert.equal(r.registered, true);
  await assert.rejects(client.audit('C-111-111-111-111'), /Invalid/);
  const bad = await A.open(provider, abi, { ...fakeEthers, utils: { keccak256: () => '0x' + '0'.repeat(64) } }, abiRegistry).catch(e => e);
  assert.match(String(bad), /does not match/);
});
test('audit rejects malformed or oversized records', async () => {
  const { provider, fakeEthers } = fakeChain({ parent: 'nonsense', children: [], pending: false });
  await assert.rejects((await A.open(provider, abi, fakeEthers, abiRegistry)).audit(ME), /Invalid relation record/);
  const big = fakeChain({ parent: '', children: Array.from({ length: 101 }, (_, i) => 'M-' + String(100 + i) + '-000-000-000'), pending: false });
  await assert.rejects((await A.open(big.provider, abi, big.fakeEthers, abiRegistry)).audit(ME), /Invalid relation record/);
});
test('audit reports an unregistered ID instead of an empty affiliation', async () => {
  const { provider, fakeEthers } = fakeChain({ parent: '', children: [], pending: false, unregistered: true });
  const r = await (await A.open(provider, abi, fakeEthers, abiRegistry)).audit(ME);
  assert.deepEqual(r, { id: ME, registered: false, blockNumber: 32 });
});
test('audit keeps other registry reverts as read errors', async () => {
  const { provider, fakeEthers } = fakeChain({ parent: '', children: [], pending: false, unregistered: 'other' });
  await assert.rejects((await A.open(provider, abi, fakeEthers, abiRegistry)).audit(ME), /call revert/);
});
