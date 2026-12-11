(function (initializeWorkflow) {
  'use strict';
  const copy = {
    en: { title:'Document hash', home:'Home', verify:'Verify', profile:'Profile',
      checkTitle:'Check a document', checkIntro:'Choose a file to see which wallets recorded its SHA-256. The file stays in your browser. No wallet is needed.', file:'File', checkBtn:'Check hash',
      recordTitle:'Record a document hash', recordIntro:'A registered profile can record the SHA-256 of a file once. This proves that this wallet recorded the hash at that time; it is not a qualified electronic signature. The record is public and permanent.',
      connect:'Connect with WalletConnect', disconnect:'Disconnect wallet', walletHelp:'Choose your wallet in WalletConnect and approve the connection.',
      uri:'Link to the document (optional)', uriNote:'Public. At most 512 bytes, http or https. Do not link private files.', review:'Review', confirmTitle:'Confirm the record', agree:'I understand that this public record cannot be removed.', send:'Confirm in wallet', back:'Back',
      hashing:'Computing SHA-256…', checking:'Reading the registry…', hashLabel:'SHA-256: ', none:'No wallet has recorded this hash in the approved registry.', found:'Recorded by: ', at:'at', link:'Link',
      checkError:'Could not read the registry. Try again later.', connecting:'Checking wallet and registry…', ready:'Wallet connected: ', connectError:'Could not connect. Open WalletConnect again and select one account on Polygon.', changed:'Wallet changed. Reconnect to continue.', disconnected:'Wallet disconnected.',
      badUri:'The link must be an http or https address of at most 512 bytes.', noProfile:'This wallet has no registered profile. Register one first.', recorded:'This wallet already recorded this hash.', submitted:'Request submitted. Check the hash again after confirmation. Transaction: ',
      failed:'The previous transaction failed on chain. You can review and confirm again.', unresolved:'The outcome is unknown or still pending. Check the hash later; no second request was sent.', rejected:'Request rejected in the wallet.', error:'Could not complete this step. Check the wallet, network and file.', locksUnavailable:'This browser cannot safely perform this action. Open the HTTPS site in an updated browser and try again.' },
    ru: { title:'Хеш документа', home:'Главная', verify:'Проверить', profile:'Профиль',
      checkTitle:'Проверить документ', checkIntro:'Выберите файл, чтобы увидеть, какие кошельки записали его SHA-256. Файл остаётся в вашем браузере. Кошелёк не нужен.', file:'Файл', checkBtn:'Проверить хеш',
      recordTitle:'Записать хеш документа', recordIntro:'Зарегистрированный профиль может один раз записать SHA-256 файла. Это доказывает, что кошелёк записал хеш в этот момент; это не квалифицированная электронная подпись. Запись публична и постоянна.',
      connect:'Подключить через WalletConnect', disconnect:'Отключить кошелёк', walletHelp:'Выберите кошелёк в WalletConnect и подтвердите подключение.',
      uri:'Ссылка на документ (необязательно)', uriNote:'Публично. До 512 байт, http или https. Не указывайте ссылки на закрытые файлы.', review:'Проверить запись', confirmTitle:'Подтвердить запись', agree:'Я понимаю, что эту публичную запись нельзя удалить.', send:'Подтвердить в кошельке', back:'Назад',
      hashing:'Считаем SHA-256…', checking:'Читаем реестр…', hashLabel:'SHA-256: ', none:'Ни один кошелёк не записал этот хеш в утверждённом реестре.', found:'Записал: ', at:'в', link:'Ссылка',
      checkError:'Не удалось прочитать реестр. Попробуйте позже.', connecting:'Проверяем кошелёк и реестр…', ready:'Кошелёк подключён: ', connectError:'Не удалось подключиться. Откройте WalletConnect снова и выберите один аккаунт в сети Polygon.', changed:'Кошелёк изменился. Подключите его снова.', disconnected:'Кошелёк отключён.',
      badUri:'Ссылка должна быть адресом http или https до 512 байт.', noProfile:'У этого кошелька нет зарегистрированного профиля. Сначала зарегистрируйте профиль.', recorded:'Этот кошелёк уже записал этот хеш.', submitted:'Запрос отправлен. Проверьте хеш после подтверждения. Транзакция: ',
      failed:'Предыдущая транзакция не прошла в сети. Можно проверить запись и подтвердить снова.', unresolved:'Результат неизвестен или запрос ещё обрабатывается. Проверьте хеш позже; повторный запрос не отправлен.', rejected:'Запрос отклонён в кошельке.', error:'Не удалось выполнить действие. Проверьте кошелёк, сеть и файл.', locksUnavailable:'Этот браузер не может безопасно выполнить действие. Откройте сайт по HTTPS в обновлённом браузере и попробуйте снова.' }
  };
  window.ODPLocale?.mountPage('document-07', copy, initializeWorkflow);
})(function (i18n) {
  'use strict';
  const { translate: t, getLocale } = i18n;
  const $ = id => document.getElementById(id);
  let busy = false, current = null, statusKey = '', statusValue = '', reviewed = null, fileHash = null;
  const abiPromise = fetch('backend/config/odp-0.7/ODPWalletDocumentAnchor.json').then(r => { if (!r.ok) throw new Error('abi'); return r.json(); });
  const render = () => {
    $('status').textContent = (statusKey ? t(statusKey) : '') + statusValue;
    $('connect').hidden = !!current; $('connect').disabled = busy; $('disconnect').hidden = !current; $('disconnect').disabled = busy; $('walletHelp').hidden = !!current;
    $('record').querySelectorAll('button').forEach(b => { b.disabled = busy; });
  };
  const status = (key, value = '') => { statusKey = key; statusValue = value; render(); };
  const sha = async file => ODPV07Document.hashBytes(new Uint8Array(await file.arrayBuffer()), crypto.subtle);
  $('language').addEventListener('odp:localechange', render);

  async function readClient(provider) {
    return ODPV07Document.open(provider, await abiPromise, ethers);
  }
  let checkToken = 0;
  // A new selection invalidates any lookup still in flight and clears the shown result.
  $('checkFile').addEventListener('input', () => { checkToken++; $('checkResult').replaceChildren(); });
  $('check').addEventListener('submit', async event => {
    event.preventDefault();
    const out = $('checkResult'), file = $('checkFile').files[0];
    if (!file) return;
    const token = ++checkToken, stale = () => token !== checkToken;
    out.textContent = t('hashing');
    try {
      const hash = await sha(file);
      if (stale()) return;
      out.textContent = t('checking');
      let results = null;
      for (const url of ['https://polygon.drpc.org', 'https://polygon-bor-rpc.publicnode.com']) {
        try { results = await (await readClient(new ethers.providers.JsonRpcProvider({ url, timeout: 10000 }, { name: 'polygon', chainId: 137 }))).find(hash); break; } catch (_) {}
      }
      if (stale()) return;
      if (!results) { out.textContent = t('checkError'); return; }
      out.replaceChildren();
      const head = document.createElement('p'); head.className = 'mono'; head.textContent = t('hashLabel') + hash; out.append(head);
      const summary = document.createElement('p'); summary.textContent = results.length ? '' : t('none'); out.append(summary);
      for (const r of results) {
        const p = document.createElement('p'), when = new Date(r.timestamp * 1000).toLocaleString(getLocale());
        p.textContent = t('found') + r.creatorId + ' · ' + r.wallet + ' ' + t('at') + ' ' + when;
        if (/^https?:\/\//i.test(r.uri)) { p.append(document.createElement('br'), t('link') + ': '); const a = document.createElement('a'); a.href = r.uri; a.rel = 'noopener noreferrer'; a.target = '_blank'; a.textContent = r.uri; p.append(a); }
        else if (r.uri) p.append(document.createElement('br'), t('link') + ': ' + r.uri);
        out.append(p);
      }
    } catch (_) { if (!stale()) out.textContent = t('checkError'); }
  });

  function invalidate(key = 'changed') { current = null; $('record').hidden = true; closeReview(); status(key); }
  function closeReview() { $('confirmation').hidden = true; $('confirm').checked = false; reviewed = null; }
  async function connectWith() {
    if (busy) return; busy = true; status('connecting');
    try {
      const eth = await ODPV07Wallet.connect();
      if (!eth || !window.ethers || !window.ODPV07Reader) throw new Error('unavailable');
      const accounts = await eth.request({ method: 'eth_accounts' });
      if (!Array.isArray(accounts) || accounts.length !== 1 || !ethers.utils.isAddress(accounts[0]) || Number(await eth.request({ method: 'eth_chainId' })) !== 137) throw new Error('wallet');
      const registryAbi = await (await fetch('backend/config/odp-0.7/ObjectDigitalPassport.json')).json();
      const provider = new ethers.providers.Web3Provider(eth, 'any');
      const reader = await ODPV07Reader.open(provider, registryAbi, ethers), anchor = await readClient(provider);
      current = { eth, wallet: accounts[0], reader, anchor, abi: await abiPromise };
      ODPV07Wallet.watch(eth, p => { if (current && current.eth === p) invalidate(); });
      $('record').hidden = false; status('ready', accounts[0]);
    } catch (_) { current = null; status('connectError'); }
    finally { busy = false; render(); }
  }
  $('connect').addEventListener('click', () => void connectWith());
  $('disconnect').addEventListener('click', async () => {
    if (busy || !current) return;
    invalidate('disconnected'); busy = true; render();
    try { await ODPV07Wallet.disconnect(); } finally { busy = false; render(); }
  });
  for (const id of ['recordFile', 'uri']) $(id).addEventListener('input', closeReview);
  $('review').addEventListener('click', async () => {
    if (!current || busy || !$('recordFile').files[0]) { $('recordFile').reportValidity(); return; }
    try { ODPV07Document.normalizeUri($('uri').value); } catch (_) { status('badUri'); $('uri').focus(); return; }
    busy = true; status('hashing');
    // Snapshot the inputs: the person may pick another file or edit the link while hashing.
    const session = current, file = $('recordFile').files[0], uri = $('uri').value.trim();
    try {
      fileHash = await sha(file);
      if (current !== session || $('recordFile').files[0] !== file || $('uri').value.trim() !== uri) { if (current) status('ready', current.wallet); return; }
      reviewed = { hash: fileHash, uri };
      $('summary').textContent = t('hashLabel') + fileHash + '\n' + current.wallet + (reviewed.uri ? '\n' + reviewed.uri : '');
      $('confirm').checked = false; $('confirmation').hidden = false; $('confirmation').querySelector('h2').focus(); status('ready', current.wallet);
    } catch (_) { status('error'); } finally { busy = false; render(); }
  });
  $('back').addEventListener('click', () => { closeReview(); $('review').focus(); });
  $('record').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !current || !reviewed || !$('confirm').checked) return;
    if (!ODPV07Wallet.supportsWrites()) { status('locksUnavailable'); return; }
    busy = true; status('connecting');
    try {
      const result = await ODPV07Document.record({ ...reviewed, wallet: current.wallet, ethereum: current.eth, reader: current.reader, anchor: current.anchor, abi: current.abi, ethers, storage: localStorage, locks: navigator.locks });
      status(result.state, result.state === 'submitted' ? result.hash : '');
      if (result.state !== 'rejected' && result.state !== 'failed') $('record').hidden = true;
    } catch (_) { status('error'); }
    finally { busy = false; closeReview(); render(); }
  });
  $('summary').style.whiteSpace = 'pre-line';
  render();
});
