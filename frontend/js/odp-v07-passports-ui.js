(function (initializeWorkflow) {
  'use strict';
  const copy = {
    en: { title:'My passports', home:'Home', verify:'Verify', profile:'Profile',
      listTitle:'Passports of a profile or wallet', owner:'Profile ID or wallet address', listBtn:'Show passports', more:'Show more',
      badOwner:'Enter a profile ID such as B-123-456-789-012, or a wallet address starting with 0x.', noSuchProfile:'That profile is not registered.', noPassports:'No passports.', total:' passports. Finalized block ', check:'Check', copyLink:'Copy link', editLinks:'Edit links', copied:'Link copied.', copyFailed:'Could not copy. Select the link and copy it by hand.',
      reading:'Reading the registry…', readError:'Could not read the registry. Try again later.',
      locTitle:'Hosting links of a passport', locIntro:'The links say where the passport file and its image are hosted. They are not part of the passport\'s hashes: a file is authentic only if it matches the hash on chain. Only the issuer, or its publishing agent while the grant lasts, can change them.',
      passportId:'Passport ID', locBtn:'Show links', badPassport:'Enter a passport ID such as ODP-2026-09-000000001.', noSuchPassport:'That passport does not exist.',
      dataUrl:'Passport file links', imageUrl:'Image links', format:'Use https://, ipfs:// or ar:// addresses of the same bytes, separated by one space. At most 512 bytes each. Leave empty to clear.',
      issuer:'Issuer: ', fileLinks:'File: ', imageLinks:'Image: ', none:'none', hostsLabel:'Hosts: ', updated:'Updated ', never:'never changed', block:'Finalized block ',
      connect:'Connect with WalletConnect', disconnect:'Disconnect wallet', walletHelp:'Choose your wallet in WalletConnect and approve the connection.',
      connecting:'Checking wallet and registry…', ready:'Wallet connected: ', connectError:'Could not connect. Open WalletConnect again and select one account on Polygon.', changed:'Wallet changed. Reconnect to continue.', disconnected:'Wallet disconnected.',
      canEdit:'This wallet can change these links.', notAllowed:'This wallet is not the issuer or its active publishing agent, so it cannot change these links.',
      review:'Review', confirmTitle:'Confirm the action', agree:'I understand that this public record is written to the registry.', send:'Confirm in wallet', back:'Back',
      badUrl:'Each address must start with https://, ipfs:// or ar://, with single spaces between addresses and no user name or password.', tooLong:'A field is longer than 512 bytes.', changedOnChain:'These links changed on chain after you loaded them. Show the links again and review your edit.', unchanged:'Nothing to change: these are the current links.',
      submitted:'Request submitted. Show the links again after confirmation. Transaction: ', unresolved:'The outcome is unknown or still pending. No second request was sent. Check your wallet history and pending transactions; if nothing was sent, clear the attempt to try again.', rejected:'Request rejected in the wallet.', error:'Could not complete this step. Check the wallet, network and passport ID.', locksUnavailable:'This browser cannot safely perform this action. Open the HTTPS site in an updated browser and try again.',
      forget:'I checked my wallet: clear the unknown attempt', stale:'This attempt changed in another tab. Review it again before clearing anything.', forgotten:'The unknown attempt was cleared. You can review and send again.' },
    ru: { title:'Мои паспорта', home:'Главная', verify:'Проверить', profile:'Профиль',
      listTitle:'Паспорта профиля или кошелька', owner:'Номер профиля или адрес кошелька', listBtn:'Показать паспорта', more:'Показать ещё',
      badOwner:'Введите номер профиля, например B-123-456-789-012, или адрес кошелька, начинающийся с 0x.', noSuchProfile:'Такой профиль не зарегистрирован.', noPassports:'Паспортов нет.', total:' паспортов. Финализированный блок ', check:'Проверить', copyLink:'Копировать ссылку', editLinks:'Изменить ссылки', copied:'Ссылка скопирована.', copyFailed:'Не удалось скопировать. Выделите ссылку и скопируйте вручную.',
      reading:'Читаем реестр…', readError:'Не удалось прочитать реестр. Попробуйте позже.',
      locTitle:'Ссылки хостинга паспорта', locIntro:'Ссылки показывают, где лежат файл паспорта и его изображение. Они не входят в хеши паспорта: файл подлинный, только если совпадает с хешем в блокчейне. Менять ссылки может только эмитент или его агент публикации, пока действует разрешение.',
      passportId:'Номер паспорта', locBtn:'Показать ссылки', badPassport:'Введите номер паспорта, например ODP-2026-09-000000001.', noSuchPassport:'Такого паспорта нет.',
      dataUrl:'Ссылки на файл паспорта', imageUrl:'Ссылки на изображение', format:'Адреса https://, ipfs:// или ar:// одних и тех же данных, через один пробел. Не больше 512 байт в поле. Пустое поле очищает ссылки.',
      issuer:'Эмитент: ', fileLinks:'Файл: ', imageLinks:'Изображение: ', none:'нет', hostsLabel:'Хосты: ', updated:'Изменено ', never:'не менялись', block:'Финализированный блок ',
      connect:'Подключить через WalletConnect', disconnect:'Отключить кошелёк', walletHelp:'Выберите кошелёк в WalletConnect и подтвердите подключение.',
      connecting:'Проверяем кошелёк и реестр…', ready:'Кошелёк подключён: ', connectError:'Не удалось подключиться. Откройте WalletConnect снова и выберите один аккаунт в сети Polygon.', changed:'Кошелёк изменился. Подключите его снова.', disconnected:'Кошелёк отключён.',
      canEdit:'Этот кошелёк может менять эти ссылки.', notAllowed:'Этот кошелёк не эмитент и не действующий агент публикации, поэтому менять ссылки не может.',
      review:'Проверить', confirmTitle:'Подтвердить действие', agree:'Я понимаю, что эта публичная запись попадёт в реестр.', send:'Подтвердить в кошельке', back:'Назад',
      badUrl:'Каждый адрес должен начинаться с https://, ipfs:// или ar://, адреса разделяются одним пробелом, без имени пользователя и пароля.', tooLong:'Поле длиннее 512 байт.', changedOnChain:'Эти ссылки изменились в блокчейне после загрузки. Покажите ссылки снова и проверьте правку.', unchanged:'Менять нечего: это текущие ссылки.',
      submitted:'Запрос отправлен. Покажите ссылки снова после подтверждения. Транзакция: ', unresolved:'Результат неизвестен или запрос ещё обрабатывается. Повторный запрос не отправлен. Проверьте историю и ожидающие транзакции в кошельке; если ничего не отправлено, сбросьте попытку, чтобы повторить.', rejected:'Запрос отклонён в кошельке.', error:'Не удалось выполнить действие. Проверьте кошелёк, сеть и номер паспорта.', locksUnavailable:'Этот браузер не может безопасно выполнить действие. Откройте сайт по HTTPS в обновлённом браузере и попробуйте снова.',
      forget:'Я проверил кошелёк: сбросить неизвестную попытку', stale:'Эта попытка изменилась в другой вкладке. Проверьте её заново, прежде чем что-то сбрасывать.', forgotten:'Неизвестная попытка сброшена. Можно проверить и отправить снова.' }
  };
  window.ODPLocale?.mountPage('passports-07', copy, initializeWorkflow);
})(function (i18n) {
  'use strict';
  const { translate: t, getLocale } = i18n;
  const $ = id => document.getElementById(id);
  const P = ODPV07Passports;
  let busy = false, current = null, loaded = null, statusKey = '', statusValue = '', reviewed = null, stuck = null, token = 0, listToken = 0, listing = null;
  const fetchJson = url => fetch(url).then(r => { if (!r.ok) throw new Error('abi'); return r.json(); });
  const abis = Promise.all([fetchJson('backend/config/odp-0.7/ObjectDigitalPassport.json'), fetchJson('backend/config/odp-0.7/ODPHosting.json')]);
  const readClient = async provider => { const [registry, hosting] = await abis; return P.open(provider, registry, hosting, ethers); };
  async function withPublicClient(work) {
    for (const url of ['https://polygon.drpc.org', 'https://polygon-bor-rpc.publicnode.com']) {
      try { return await work(await readClient(new ethers.providers.JsonRpcProvider({ url, timeout: 10000 }, { name: 'polygon', chainId: 137 }))); } catch (_) {}
    }
    throw new Error('unreadable');
  }
  const line = (parent, text, cls) => { const p = document.createElement('p'); p.textContent = text; if (cls) p.className = cls; parent.append(p); return p; };
  const dateText = seconds => new Date(seconds * 1000).toLocaleString(getLocale());
  // Recovery is offered only for the passport and wallet whose attempt it is.
  const recoverable = () => !!(stuck && current && loaded && stuck.passportId === loaded.passportId && stuck.wallet.toLowerCase() === current.wallet.toLowerCase());
  const mayEdit = () => !!(current && loaded && P.canEdit(loaded, current.wallet));

  const render = () => {
    $('status').textContent = (statusKey ? t(statusKey) : '') + statusValue;
    $('connect').hidden = !!current; $('connect').disabled = busy; $('disconnect').hidden = !current; $('disconnect').disabled = busy; $('walletHelp').hidden = !!current;
    $('editor').hidden = !mayEdit();
    $('editor').querySelectorAll('button').forEach(b => { b.disabled = busy; });
    $('forget').hidden = !recoverable();
    $('listResult').querySelectorAll('button').forEach(b => { b.disabled = busy; });
    // The passport under edit cannot change while a request is in flight.
    $('passportId').disabled = busy; $('locForm').querySelector('button').disabled = busy;
    $('more').hidden = !(listing && listing.passports.length < listing.total); $('more').disabled = busy;
  };
  const status = (key, value = '') => { statusKey = key; statusValue = value; render(); };
  $('language').addEventListener('odp:localechange', render);

  // ---- list and share ----
  const verifyUrl = id => new URL('verify-07.html?odp=' + encodeURIComponent(id), location.href).href;
  function addRows(out, passports) {
    let ul = out.querySelector('ul');
    if (!ul) { ul = document.createElement('ul'); ul.className = 'passport-list'; out.append(ul); }
    for (const id of passports) {
      const li = document.createElement('li'), a = document.createElement('a'), copyBtn = document.createElement('button'), editBtn = document.createElement('button');
      a.href = verifyUrl(id); a.textContent = id; a.className = 'mono'; a.title = t('check');
      copyBtn.type = editBtn.type = 'button'; copyBtn.className = editBtn.className = 'btn btn-sec';
      copyBtn.textContent = t('copyLink'); editBtn.textContent = t('editLinks');
      copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(a.href); $('copyNote').textContent = t('copied'); } catch (_) { $('copyNote').textContent = t('copyFailed'); }
      });
      editBtn.addEventListener('click', () => {
        if (busy) return; $('passportId').value = id; $('locForm').requestSubmit(); $('locForm').scrollIntoView({ block: 'start' }); });
      li.append(a, ' ', copyBtn, ' ', editBtn); ul.append(li);
    }
  }
  async function loadPage(owner, offset, mine) {
    const out = $('listResult');
    // A failed later page must not wipe the rows already shown: its error goes to the note and a retry resumes at the same offset.
    const fail = key => { if (offset === 0) out.textContent = t(key); else $('copyNote').textContent = t(key); };
    try {
      const r = await withPublicClient(client => client.list(owner, offset));
      if (mine !== listToken) return;
      if (!r.registered) { fail('noSuchProfile'); return; }
      if (offset === 0) { out.replaceChildren(); listing = { owner, passports: [], total: r.total }; }
      if (!listing || listing.owner !== owner) return;
      listing.passports.push(...r.passports); listing.total = r.total;
      if (!r.total) out.textContent = t('noPassports');
      else { addRows(out, r.passports); out.querySelector('.fhint')?.remove(); line(out, r.total + t('total') + r.blockNumber, 'fhint'); }
    } catch (_) { if (mine === listToken) fail('readError'); }
    render();
  }
  // A new input invalidates a list still in flight, so an old answer never sits under a new question.
  $('owner').addEventListener('input', () => { listToken++; listing = null; $('listResult').replaceChildren(); $('copyNote').textContent = ''; render(); });
  $('listForm').addEventListener('submit', async event => {
    event.preventDefault();
    const raw = $('owner').value.trim(), owner = P.PROFILE.test(raw.toUpperCase()) ? raw.toUpperCase() : raw, mine = ++listToken;
    listing = null; $('listResult').replaceChildren(); $('copyNote').textContent = ''; render();
    if (!P.PROFILE.test(owner) && !ethers.utils.isAddress(owner)) { $('listResult').textContent = t('badOwner'); return; }
    $('listResult').textContent = t('reading');
    await loadPage(owner, 0, mine);
  });
  $('more').addEventListener('click', async () => {
    if (!listing || busy) return;
    const mine = ++listToken; $('copyNote').textContent = ''; await loadPage(listing.owner, listing.passports.length, mine);
  });

  // ---- hosting links ----
  const show = value => value || t('none');
  $('passportId').addEventListener('input', () => { token++; loaded = null; $('locResult').replaceChildren(); closeReview(); render(); });
  $('locForm').addEventListener('submit', async event => {
    event.preventDefault();
    const out = $('locResult'), id = $('passportId').value.trim().toUpperCase(), mine = ++token;
    out.replaceChildren(); loaded = null; closeReview(); render();
    if (!P.PASSPORT.test(id)) { out.textContent = t('badPassport'); return; }
    out.textContent = t('reading');
    try {
      const r = await withPublicClient(client => client.locations(id));
      if (mine !== token) return;
      out.replaceChildren();
      if (!r.exists) { out.textContent = t('noSuchPassport'); return; }
      loaded = r;
      line(out, id, 'mono');
      line(out, t('issuer') + r.issuer);
      line(out, t('fileLinks') + show(r.dataUrl)).style.overflowWrap = 'anywhere';
      line(out, t('imageLinks') + show(r.imageUrl)).style.overflowWrap = 'anywhere';
      const hosts = [...new Set([...P.hosts(r.dataUrl), ...P.hosts(r.imageUrl)])];
      if (hosts.length) line(out, t('hostsLabel') + hosts.join(', '));
      line(out, (r.updatedAt ? t('updated') + dateText(r.updatedAt) : t('never')) + ' · ' + t('block') + r.blockNumber, 'fhint');
      $('dataUrl').value = r.dataUrl; $('imageUrl').value = r.imageUrl;
      if (current) status(mayEdit() ? 'canEdit' : 'notAllowed');
      render();
    } catch (_) { if (mine === token) out.textContent = t('readError'); }
  });

  // ---- wallet and editor ----
  function closeReview() { $('confirmation').hidden = true; $('confirm').checked = false; reviewed = null; }
  function invalidate(key = 'changed') { current = null; stuck = null; closeReview(); status(key); }
  async function connectWith() {
    if (busy) return; busy = true; status('connecting');
    try {
      const eth = await ODPV07Wallet.connect();
      if (!eth || !window.ethers) throw new Error('unavailable');
      const accounts = await eth.request({ method: 'eth_accounts' });
      if (!Array.isArray(accounts) || accounts.length !== 1 || !ethers.utils.isAddress(accounts[0]) || Number(await eth.request({ method: 'eth_chainId' })) !== 137) throw new Error('wallet');
      const client = await readClient(new ethers.providers.Web3Provider(eth, 'any'));
      current = { eth, wallet: accounts[0], client, abi: (await abis)[1] };
      ODPV07Wallet.watch(eth, p => { if (current && current.eth === p) invalidate(); });
      status(!loaded ? 'ready' : mayEdit() ? 'canEdit' : 'notAllowed', !loaded ? accounts[0] : '');
    } catch (_) { current = null; status('connectError'); }
    finally { busy = false; render(); }
  }
  $('connect').addEventListener('click', () => void connectWith());
  $('disconnect').addEventListener('click', async () => {
    if (busy || !current) return;
    invalidate('disconnected'); busy = true; render();
    try { await ODPV07Wallet.disconnect(); } finally { busy = false; render(); }
  });
  for (const id of ['dataUrl', 'imageUrl']) $(id).addEventListener('input', () => { closeReview(); render(); });
  $('review').addEventListener('click', () => {
    if (!mayEdit() || busy) return;
    const dataUrl = $('dataUrl').value, imageUrl = $('imageUrl').value;
    const problem = P.checkLocation(dataUrl) || P.checkLocation(imageUrl);
    if (problem) { status(problem); closeReview(); return; }
    if (dataUrl === loaded.dataUrl && imageUrl === loaded.imageUrl) { status('unchanged'); closeReview(); return; }
    reviewed = { dataUrl, imageUrl, base: { dataUrl: loaded.dataUrl, imageUrl: loaded.imageUrl } };
    const hosts = [...new Set([...P.hosts(dataUrl), ...P.hosts(imageUrl)])];
    $('summary').textContent = loaded.passportId + '\n' + t('fileLinks') + show(dataUrl) + '\n' + t('imageLinks') + show(imageUrl) + (hosts.length ? '\n' + t('hostsLabel') + hosts.join(', ') : '') + '\n' + current.wallet;
    $('confirm').checked = false; $('confirmation').hidden = false; $('confirmation').querySelector('h2').focus(); status('ready', current.wallet);
  });
  $('forget').addEventListener('click', async () => {
    if (busy || !recoverable()) return;
    busy = true; render();
    try { const r = await P.forget({ passportId: stuck.passportId, entry: stuck.entry, wallet: stuck.wallet, storage: localStorage, locks: navigator.locks }); stuck = null; status(r.state); } catch (_) { status('error'); }
    finally { busy = false; render(); }
  });
  $('back').addEventListener('click', () => { closeReview(); $('review').focus(); });
  $('editor').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !mayEdit() || !reviewed || !$('confirm').checked) return;
    if (!ODPV07Wallet.supportsWrites()) { status('locksUnavailable'); return; }
    // Capture the submitted context: recovery must stay tied to this passport and wallet, whatever the page shows later.
    const submitted = { passportId: loaded.passportId, wallet: current.wallet, eth: current.eth };
    const connection = current, confirmation = reviewed;
    busy = true; status('connecting');
    try {
      const result = await P.send({ ...confirmation, passportId: submitted.passportId, wallet: submitted.wallet, ethereum: submitted.eth, client: connection.client, abi: connection.abi, ethers, storage: localStorage, locks: navigator.locks,
        isCancelled: () => current !== connection || reviewed !== confirmation });
      if (result.state === 'cancelled') {
        if (statusKey === 'connecting') status('');
        return;
      }
      stuck = result.state === 'unresolved' && current && current.eth === submitted.eth ? { passportId: submitted.passportId, wallet: submitted.wallet, entry: result.entry } : null;
      status(result.state, result.state === 'submitted' ? result.hash : '');
    } catch (_) { if (current === connection) status('error'); }
    finally { busy = false; closeReview(); render(); }
  });
  $('summary').style.whiteSpace = 'pre-line'; $('summary').style.overflowWrap = 'anywhere';
  render();
});
