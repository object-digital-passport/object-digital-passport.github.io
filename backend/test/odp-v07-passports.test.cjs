const { test } = require('node:test');
const assert = require('node:assert/strict');
const ethers = require('ethers');
const hostingAbi = require('../config/odp-0.7/ODPHosting.json');
const registryAbi = require('../config/odp-0.7/ObjectDigitalPassport.json');
const P = require('../js/odp-v07-passports.js');
const ID = 'ODP-2026-09-000000001', ME = 'B-111-111-111-111';
const issuer = '0x' + '1'.repeat(40), agent = '0x' + '2'.repeat(40), stranger = '0x' + '3'.repeat(40), zero = '0x' + '0'.repeat(40);
const hash = 'a'.repeat(64);

test('location fields accept only spaced https, ipfs and ar addresses within 512 bytes', () => {
  for (const ok of ['', 'https://example.org/p.json', 'ipfs://bafy ar://abc https://example.org/x?y=1']) assert.equal(P.checkLocation(ok), '', ok);
  for (const bad of ['http://example.org', 'javascript:alert(1)', 'https://u:p@example.org/', 'https://example.org/a  ipfs://b', ' https://example.org', 'https://example.org\n', 'ftp://x', 'https://exa mple.org', 'https://é.org']) assert.equal(P.checkLocation(bad), 'badUrl', JSON.stringify(bad));
  assert.equal(P.checkLocation('https://example.org/' + 'a'.repeat(492)), '');
  assert.equal(P.checkLocation('https://example.org/' + 'a'.repeat(493)), 'tooLong');
  assert.deepEqual(P.hosts('https://a.example/x ipfs://b https://a.example/y https://b.example'), ['a.example', 'b.example']);
});
test('prepare encodes updateLocations for the pinned hosting contract', () => {
  const plan = P.prepare({ passportId: ID, dataUrl: 'https://example.org/p.json', imageUrl: '', abi: hostingAbi, ethers });
  assert.equal(plan.to, P.HOSTING);
  const d = new ethers.utils.Interface(hostingAbi).parseTransaction({ data: plan.data });
  assert.deepEqual([d.name, ...d.args], ['updateLocations', ID, 'https://example.org/p.json', '']);
  for (const bad of [{ passportId: 'nope' }, { dataUrl: 'http://x.org' }, { imageUrl: 'x'.repeat(513) }]) assert.throws(() => P.prepare({ passportId: ID, dataUrl: '', imageUrl: '', abi: hostingAbi, ethers, ...bad }), /Invalid/);
});

const REG_HASH = '0x9da6429fcf47e638377081bab80189877574ef33a6d1468dd4ac466bbc5ea7ec', HOST_HASH = '0x5ddf7544a8a61d7105da871eb5aac35a999629af421142f5ed8581ceb842941a';
function chain({ passports = [], profile = ME, missing = false, exists = true, delegation = { agent: zero, expiresAt: 0 }, places = { dataUrl: '', imageUrl: '', updatedAt: 0 }, hashes = [REG_HASH, HOST_HASH] } = {}) {
  const calls = [];
  const provider = { getNetwork: async () => ({ chainId: 137 }), getCode: async a => a.toLowerCase() === '0x3281492981dcd492cc2f7c17398134e1d3b5ca1f' ? 'reg' : 'host', send: async () => ({ number: '0x20' }), getBlock: async () => ({ timestamp: 1000, number: 33 }) };
  class Contract {
    constructor(address) { this.address = address.toLowerCase(); }
    odpRegistry = async () => '0x3281492981dCD492cc2f7c17398134e1D3b5cA1f';
    getCreator = async id => {
      calls.push(['getCreator', id]);
      if (missing) { const e = new Error('call revert exception'); e.data = new ethers.utils.Interface(registryAbi).encodeErrorResult('EC', [2]); throw e; }
      return { creatorId: id, wallet: issuer };
    };
    getPassportsByCreatorPaged = async (w, offset, limit) => { calls.push(['page', w, offset, limit]); return { result: passports.slice(offset, offset + limit), total: passports.length }; };
    passportExists = async () => exists;
    getPassportHeader = async id => ({ passportId: id, creator: issuer });
    getLocations = async (_id, options) => { calls.push(['locations', options.blockTag]); return places; };
    getPublishingDelegation = async () => delegation;
  }
  const fakeEthers = { utils: { keccak256: code => code === 'reg' ? hashes[0] : hashes[1], Interface: ethers.utils.Interface, isAddress: ethers.utils.isAddress }, Contract };
  return { provider, fakeEthers, calls };
}
const openWith = c => P.open(c.provider, registryAbi, hostingAbi, c.fakeEthers);

test('list pages a profile or wallet and rejects bad input or records', async () => {
  const ids = Array.from({ length: 30 }, (_, i) => 'ODP-2026-09-' + String(i + 1).padStart(9, '0'));
  const c = chain({ passports: ids }), client = await openWith(c);
  const first = await client.list(ME);
  assert.equal(first.passports.length, 25); assert.equal(first.total, 30); assert.equal(first.profileId, ME); assert.equal(first.wallet, issuer);
  assert.equal((await client.list(issuer, 25)).passports.length, 5);
  assert.equal(c.calls.filter(x => x[0] === 'getCreator').length, 1); // a wallet needs no profile lookup
  for (const bad of ['', 'nonsense', ME + 'x']) await assert.rejects(client.list(bad), /Invalid owner/);
  await assert.rejects(client.list(ME, -1), /Invalid offset/);
  await assert.rejects((await openWith(chain({ passports: ['<img src=x>'] }))).list(ME), /Invalid passport list/);
});
test('an unregistered profile is reported as such, not as an empty list', async () => {
  assert.equal((await (await openWith(chain({ missing: true }))).list(ME)).registered, false);
});
test('open refuses a wrong network or a contract that is not the approved one', async () => {
  const wrong = chain(); wrong.provider.getNetwork = async () => ({ chainId: 1 });
  await assert.rejects(openWith(wrong), /Wrong network/);
  await assert.rejects(openWith(chain({ hashes: [REG_HASH, '0x' + '0'.repeat(64)] })), /does not match/);
  await assert.rejects(openWith(chain({ hashes: ['0x' + '0'.repeat(64), HOST_HASH] })), /does not match/);
});
test('locations tell who may edit: the issuer, or an unexpired publishing agent', async () => {
  const live = await (await openWith(chain({ exists: true, delegation: { agent, expiresAt: 2000 }, places: { dataUrl: 'ipfs://x', imageUrl: '', updatedAt: 5 } }))).locations(ID);
  assert.equal(live.issuer, issuer); assert.equal(live.dataUrl, 'ipfs://x');
  assert.equal(P.canEdit(live, issuer), true); assert.equal(P.canEdit(live, agent), true); assert.equal(P.canEdit(live, stranger), false);
  assert.equal(P.canEdit({ ...live, blockTime: 2000 }, agent), false); // expiry is exclusive
  assert.equal(P.canEdit({ ...live, agent: zero, blockTime: 0 }, zero), false);
  assert.equal((await (await openWith(chain({ exists: false }))).locations(ID)).exists, false);
  await assert.rejects((await openWith(chain())).locations('nope'), /Invalid passport ID/);
});

function setup({ latest, who = issuer, current = { dataUrl: '', imageUrl: '' }, sendError, code = '0x', exists = true } = {}) {
  const mem = new Map(), sent = [], receipts = {};
  const storage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const ethereum = { request: async ({ method, params }) => {
    if (method === 'eth_chainId') return '0x89';
    if (method === 'eth_accounts') return [who];
    if (method === 'eth_getCode') return code;
    if (method === 'eth_estimateGas') return '0x1';
    if (method === 'eth_getBlockByNumber') return { number: '0x20' };
    if (method === 'eth_getTransactionReceipt') return receipts[params[0]] ?? null;
    if (method === 'eth_sendTransaction') { if (sendError) throw sendError; sent.push(params[0]); return '0x' + 'c'.repeat(64); }
  } };
  const client = { locations: async (_id, tag) => ({ exists, issuer, ...(tag === 'latest' && latest ? latest : current), agent: zero, agentExpiresAt: 0, blockTime: 1 }) };
  return { sent, storage, ethereum, client, receipts, wallet: who, abi: hostingAbi, ethers, passportId: ID, dataUrl: 'https://example.org/p.json', imageUrl: '', base: { dataUrl: current.dataUrl, imageUrl: current.imageUrl }, locks: { request: async (_k, _o, fn) => fn({}) } };
}
test('send stops before the wallet for a missing passport, a stranger or no change', async () => {
  assert.equal((await P.send(setup({ exists: false }))).state, 'noSuchPassport');
  assert.equal((await P.send(setup({ who: stranger }))).state, 'notAllowed');
  assert.equal((await P.send(setup({ current: { dataUrl: 'https://example.org/p.json', imageUrl: '' } }))).state, 'unchanged');
  await assert.rejects(P.send(setup({ code: '0x60' })), /externally owned/);
  await assert.rejects(P.send({ ...setup(), dataUrl: 'http://x.org' }), /Invalid/);
  for (const a of [setup({ exists: false }), setup({ who: stranger })]) assert.equal(a.sent.length, 0);
});
test('send refuses when either link changed on chain since the reviewed pair', async () => {
  const a = setup({ current: { dataUrl: '', imageUrl: 'ar://agent-update' } });
  assert.equal((await P.send({ ...a, base: { dataUrl: '', imageUrl: '' } })).state, 'changedOnChain');
  assert.equal((await P.send({ ...a, base: { dataUrl: 'https://old.example/p.json', imageUrl: 'ar://agent-update' } })).state, 'changedOnChain');
  assert.equal(a.sent.length, 0);
  assert.equal((await P.send({ ...a, base: { dataUrl: '', imageUrl: 'ar://agent-update' } })).state, 'submitted');
  await assert.rejects(P.send({ ...setup(), base: undefined }), /prerequisites/);
});
test('send compares against the latest mined links, not only the finalized ones', async () => {
  const a = setup({ latest: { dataUrl: '', imageUrl: 'ar://mined-not-finalized' } }); // finalized still shows the old pair
  assert.equal((await P.send(a)).state, 'changedOnChain'); assert.equal(a.sent.length, 0);
  assert.equal(a.storage.getItem('odp-v07-hosting:' + P.HOSTING + ':' + issuer + ':' + ID), null); // nothing journalled
  const c = chain(), client = await openWith(c);
  await client.locations(ID); await client.locations(ID, 'latest');
  assert.deepEqual(c.calls.filter(x => x[0] === 'locations'), [['locations', 32], ['locations', 33]]);
  await assert.rejects(client.locations(ID, 'pending'), /Invalid/);
});
test('send submits once, then stays blocked until finalized; a rejection frees it', async () => {
  const a = setup(), r = await P.send(a);
  assert.equal(r.state, 'submitted'); assert.equal(a.sent.length, 1);
  assert.equal(new ethers.utils.Interface(hostingAbi).parseTransaction({ data: a.sent[0].data }).name, 'updateLocations');
  assert.equal((await P.send(a)).state, 'unresolved'); assert.equal(a.sent.length, 1);
  a.receipts['0x' + 'c'.repeat(64)] = { transactionHash: '0x' + 'c'.repeat(64), blockNumber: '0x10' };
  assert.equal((await P.send(a)).state, 'submitted'); assert.equal(a.sent.length, 2); // finalized: the chain is read afresh
  const rej = setup({ sendError: { code: 4001 } });
  assert.equal((await P.send(rej)).state, 'rejected');
  assert.equal((await P.send({ ...rej, ethereum: setup().ethereum })).state, 'submitted');
});
test('an unknown hand-off stays blocked until the user forgets exactly that entry', async () => {
  const a = setup({ sendError: new Error('relay lost') });
  const first = await P.send(a); assert.equal(first.state, 'unresolved');
  const retry = { ...a, ethereum: setup().ethereum };
  assert.equal((await P.send({ ...retry, now: Date.now() + 86_400_000 })).state, 'unresolved');
  assert.equal((await P.forget({ passportId: ID, wallet: issuer, storage: a.storage, locks: a.locks, entry: first.entry })).state, 'forgotten');
  assert.equal((await P.send(retry)).state, 'submitted');
  assert.equal((await P.forget({ passportId: ID, wallet: issuer, storage: a.storage, locks: a.locks, entry: first.entry })).state, 'stale');
  await assert.rejects(P.forget({ passportId: ID, wallet: issuer, storage: a.storage, locks: { request: async (_k, _o, fn) => fn(null) }, entry: first.entry }), /in progress/);
});
