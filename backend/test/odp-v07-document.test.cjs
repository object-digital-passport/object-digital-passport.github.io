const { test } = require('node:test');
const assert = require('node:assert/strict');
const ethers = require('ethers');
const abi = require('../config/odp-0.7/ODPWalletDocumentAnchor.json');
const D = require('../js/odp-v07-document.js');
const hash = '0x' + 'ab'.repeat(32), wallet = '0x' + '1'.repeat(40);

test('SHA-256 of the exact bytes', async () => {
  assert.equal(await D.hashBytes(new TextEncoder().encode('abc'), crypto.subtle), '0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
test('URI: optional, http(s) only, at most 512 bytes', () => {
  assert.equal(D.normalizeUri('  '), '');
  assert.equal(D.normalizeUri('https://example.test/a.pdf'), 'https://example.test/a.pdf');
  for (const bad of ['javascript:alert(1)', 'not a uri', 'https://e.test/' + 'a'.repeat(512), 'https://e.test/' + 'я'.repeat(260)]) assert.throws(() => D.normalizeUri(bad), /URI/);
});
test('encodes attestExternalDocument for the pinned anchor and rejects a zero hash', () => {
  const plan = D.prepare({ hash, uri: 'https://example.test', abi, ethers });
  assert.equal(plan.to, D.ANCHOR);
  const decoded = new ethers.utils.Interface(abi).decodeFunctionData('attestExternalDocument', plan.data);
  assert.equal(decoded[0], hash); assert.equal(decoded[1], 'https://example.test');
  assert.throws(() => D.prepare({ hash: '0x' + '0'.repeat(64), abi, ethers }), /Invalid/);
});
function setup({ attested = false, profile = true, code = '0x', sendError } = {}) {
  const mem = new Map(), sent = [];
  const storage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const ethereum = { request: async ({ method, params }) => {
    if (method === 'eth_chainId') return '0x89';
    if (method === 'eth_accounts') return [wallet];
    if (method === 'eth_getCode') return code;
    if (method === 'eth_estimateGas') return '0x1';
    if (method === 'eth_sendTransaction') { if (sendError) throw sendError; sent.push(params[0]); return '0x' + 'c'.repeat(64); }
  } };
  return { sent, storage, ethereum, wallet, hash, abi, ethers, locks: { request: async (_k, _o, fn) => fn({}) },
    reader: { readProfileByWallet: async () => ({ profile: profile ? { creatorId: 'C-1' } : null }) },
    anchor: { get: async () => attested ? { attested: true } : { attested: false } } };
}
test('records once: sends, then refuses a second prompt while unresolved', async () => {
  const a = setup(), r = await D.record(a);
  assert.equal(r.state, 'submitted'); assert.equal(a.sent.length, 1);
  assert.equal((await D.record(a)).state, 'unresolved'); assert.equal(a.sent.length, 1);
});
test('record stops before the wallet for missing profile, existing record and contract wallets', async () => {
  assert.equal((await D.record(setup({ profile: false }))).state, 'noProfile');
  assert.equal((await D.record(setup({ attested: true }))).state, 'recorded');
  await assert.rejects(D.record(setup({ code: '0x60' })), /externally owned/);
});
test('wallet rejection clears the journal so the user can retry', async () => {
  const a = setup({ sendError: { code: 4001 } });
  assert.equal((await D.record(a)).state, 'rejected');
  assert.equal(a.storage.getItem('odp-v07-document:' + D.ANCHOR + ':' + wallet + ':' + hash), null);
});

function failedFixture(over = {}) {
  const a = setup(), plan = D.prepare({ hash, uri: '', abi, ethers }), txHash = '0x' + 'c'.repeat(64);
  const key = 'odp-v07-document:' + D.ANCHOR + ':' + wallet + ':' + hash;
  a.storage.setItem(key, JSON.stringify({ version: 1, wallet, anchor: D.ANCHOR, hash, state: 'submitted', txHash }));
  const base = request => async ({ method, params }) => {
    if (method === 'eth_getTransactionByHash') return { hash: txHash, from: wallet, to: D.ANCHOR, input: plan.data, ...over.tx };
    if (method === 'eth_getTransactionReceipt') return over.receipt === null ? null : { transactionHash: txHash, status: '0x0', blockNumber: '0x10', ...over.receipt };
    if (method === 'eth_getBlockByNumber') return { number: over.finalized || '0x20' };
    return request({ method, params });
  };
  a.ethereum = { request: base(a.ethereum.request) };
  return a;
}
test('a finalized failed transaction frees the journal; the next confirmation can send again', async () => {
  const a = failedFixture();
  assert.equal((await D.record(a)).state, 'failed'); assert.equal(a.sent.length, 0);
  assert.equal((await D.record(a)).state, 'submitted'); assert.equal(a.sent.length, 1);
});
test('a failed attempt with another URI still frees the journal for the newly reviewed URI', async () => {
  const old = D.prepare({ hash, uri: 'https://old.example/a.pdf', abi, ethers }), a = failedFixture({ tx: { input: old.data } });
  assert.equal((await D.record({ ...a, uri: '' })).state, 'failed');
  const other = failedFixture({ tx: { input: D.prepare({ hash: '0x' + 'ee'.repeat(32), abi, ethers }).data } });
  assert.equal((await D.record(other)).state, 'unresolved');
});
test('unknown, pending, unfinalized, successful or mismatched transactions stay blocked', async () => {
  for (const over of [{ receipt: null }, { finalized: '0x5' }, { receipt: { status: '0x1' } }, { tx: { to: '0x' + '2'.repeat(40) } }, { tx: { input: '0x00' } }, { tx: { from: '0x' + '3'.repeat(40) } }]) {
    const a = failedFixture(over);
    assert.equal((await D.record(a)).state, 'unresolved'); assert.equal(a.sent.length, 0);
  }
});
