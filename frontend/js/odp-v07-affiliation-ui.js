(function (initializeWorkflow) {
  'use strict';
  const copy = {
    en: { title:'Affiliation', home:'Home', verify:'Verify', profile:'Profile',
      note:'Affiliation only records that two brand, expert or museum profiles agreed to be linked, and in which direction. It is not an endorsement, certification or guarantee by the parent.',
      lookupTitle:'Look up a profile', profileId:'Profile ID', lookupBtn:'Show affiliation', pendingParent:'Parent profile ID', pendingChild:'Child profile ID', pendingBtn:'Check pending request',
      manageTitle:'Manage your affiliation', manageIntro:'Connect the wallet of a brand, expert or museum profile. A child proposes, the parent confirms. Either side can end the link. Only plain (non-contract) accounts are supported here.',
      connect:'Connect with WalletConnect', disconnect:'Disconnect wallet', walletHelp:'Choose your wallet in WalletConnect and approve the connection.',
      action:'Action', propose:'Ask a parent to link me (propose)', cancel:'Withdraw my request', confirm:'Confirm a child', detach:'Remove a child', leave:'Leave my parent',
      targetParent:'Parent profile ID', targetChild:'Child profile ID', review:'Review', confirmTitle:'Confirm the action', agree:'I understand that this public record is written to the registry.', send:'Confirm in wallet', back:'Back', forget:'I checked my wallet: clear the unknown attempt', stale:'This attempt changed in another tab. Review it again before clearing anything.', forgotten:'The unknown attempt was cleared. You can review and send again.',
      reading:'Reading the registry…', readError:'Could not read the registry. Try again later.', badId:'Enter a brand, expert or museum profile ID such as B-123-456-789-012.',
      parentLabel:'Parent: ', noParent:'No parent.', since:'Linked since ', lastLeft:'Last linked to: ', childrenLabel:'Children: ', noChildren:'No children.', block:'Finalized block ', pendingYes:'A request from the child to this parent is pending.', pendingNo:'No pending request.',
      connecting:'Checking wallet and registry…', ready:'Wallet connected: ', connectError:'Could not connect. Open WalletConnect again and select one account on Polygon.', changed:'Wallet changed. Reconnect to continue.', disconnected:'Wallet disconnected.',
      notInstitution:'This wallet has no brand, expert or museum profile. Personal profiles cannot take part.', selfLink:'A profile cannot be linked to itself.', noSuchProfile:'That profile is not registered.', alreadyAffiliated:'This profile already has a parent. Leave it first.', alreadyPending:'This request is already pending.', notPending:'There is no pending request to act on.', notYourChild:'That profile is not your child.', noParent:'You have no parent.',
      submitted:'Request submitted. Check the affiliation again after confirmation. Transaction: ', unresolved:'The outcome is unknown or still pending. No second request was sent. Check your wallet history and pending transactions; if nothing was sent, clear the attempt to try again.', rejected:'Request rejected in the wallet.', error:'Could not complete this step. Check the wallet, network and profile ID.', locksUnavailable:'This browser cannot safely perform this action. Open the HTTPS site in an updated browser and try again.' },
    ru: { title:'Связи профилей', home:'Главная', verify:'Проверить', profile:'Профиль',
      note:'Связь только фиксирует, что два профиля бренда, эксперта или музея согласились быть связанными, и в каком направлении. Это не одобрение, не сертификация и не гарантия со стороны родителя.',
      lookupTitle:'Найти профиль', profileId:'Номер профиля', lookupBtn:'Показать связи', pendingParent:'Номер родительского профиля', pendingChild:'Номер дочернего профиля', pendingBtn:'Проверить ожидающий запрос',
      manageTitle:'Управление связью', manageIntro:'Подключите кошелёк профиля бренда, эксперта или музея. Дочерний профиль предлагает связь, родитель подтверждает. Любая сторона может её прекратить. Здесь поддерживаются только обычные аккаунты (не контракты).',
      connect:'Подключить через WalletConnect', disconnect:'Отключить кошелёк', walletHelp:'Выберите кошелёк в WalletConnect и подтвердите подключение.',
      action:'Действие', propose:'Предложить родителю связь (запрос)', cancel:'Отозвать мой запрос', confirm:'Подтвердить дочерний профиль', detach:'Убрать дочерний профиль', leave:'Выйти из связи с родителем',
      targetParent:'Номер родительского профиля', targetChild:'Номер дочернего профиля', review:'Проверить', confirmTitle:'Подтвердить действие', agree:'Я понимаю, что эта публичная запись попадёт в реестр.', send:'Подтвердить в кошельке', back:'Назад', forget:'Я проверил кошелёк: сбросить неизвестную попытку', stale:'Эта попытка изменилась в другой вкладке. Проверьте её заново, прежде чем что-то сбрасывать.', forgotten:'Неизвестная попытка сброшена. Можно проверить и отправить снова.',
      reading:'Читаем реестр…', readError:'Не удалось прочитать реестр. Попробуйте позже.', badId:'Введите номер профиля бренда, эксперта или музея, например B-123-456-789-012.',
      parentLabel:'Родитель: ', noParent:'Родителя нет.', since:'Связаны с ', lastLeft:'Прежняя связь с: ', childrenLabel:'Дочерние профили: ', noChildren:'Дочерних профилей нет.', block:'Финализированный блок ', pendingYes:'Запрос от дочернего профиля к этому родителю ожидает подтверждения.', pendingNo:'Ожидающего запроса нет.',
      connecting:'Проверяем кошелёк и реестр…', ready:'Кошелёк подключён: ', connectError:'Не удалось подключиться. Откройте WalletConnect снова и выберите один аккаунт в сети Polygon.', changed:'Кошелёк изменился. Подключите его снова.', disconnected:'Кошелёк отключён.',
      notInstitution:'У этого кошелька нет профиля бренда, эксперта или музея. Личные профили участвовать не могут.', selfLink:'Профиль нельзя связать с самим собой.', noSuchProfile:'Такой профиль не зарегистрирован.', alreadyAffiliated:'У этого профиля уже есть родитель. Сначала выйдите из связи.', alreadyPending:'Этот запрос уже ожидает подтверждения.', notPending:'Нет ожидающего запроса для этого действия.', notYourChild:'Этот профиль не является вашим дочерним.', noParent:'У вас нет родителя.',
      submitted:'Запрос отправлен. Проверьте связи после подтверждения. Транзакция: ', unresolved:'Результат неизвестен или запрос ещё обрабатывается. Повторный запрос не отправлен. Проверьте историю и ожидающие транзакции в кошельке; если ничего не отправлено, сбросьте попытку, чтобы повторить.', rejected:'Запрос отклонён в кошельке.', error:'Не удалось выполнить действие. Проверьте кошелёк, сеть и номер профиля.', locksUnavailable:'Этот браузер не может безопасно выполнить действие. Откройте сайт по HTTPS в обновлённом браузере и попробуйте снова.' }
  };
  window.ODPLocale?.mountPage('affiliation-07', copy, initializeWorkflow);
})(function (i18n) {
  'use strict';
  const { translate: t, getLocale } = i18n;
  const $ = id => document.getElementById(id);
  let busy = false, current = null, statusKey = '', statusValue = '', reviewed = null, stuck = null, token = 0;
  const abiPromise = fetch('backend/config/odp-0.7/ODPRegistryRelations.json').then(r => { if (!r.ok) throw new Error('abi'); return r.json(); });
  const render = () => {
    $('status').textContent = (statusKey ? t(statusKey) : '') + statusValue;
    $('connect').hidden = !!current; $('connect').disabled = busy; $('disconnect').hidden = !current; $('disconnect').disabled = busy; $('walletHelp').hidden = !!current;
    $('manage').querySelectorAll('button').forEach(b => { b.disabled = busy; });
    $('forget').hidden = !stuck;
    const needsTarget = $('action').value !== 'leave';
    $('targetGroup').hidden = !needsTarget;
    $('targetLabel').textContent = t($('action').value === 'confirm' || $('action').value === 'detach' ? 'targetChild' : 'targetParent');
  };
  const status = (key, value = '') => { statusKey = key; statusValue = value; render(); };
  $('language').addEventListener('odp:localechange', render);

  const registryAbiPromise = fetch('backend/config/odp-0.7/ObjectDigitalPassport.json').then(r => { if (!r.ok) throw new Error('abi'); return r.json(); });
  async function readClient(provider) { return ODPV07Affiliation.open(provider, await abiPromise, ethers, await registryAbiPromise); }
  async function withPublicClient(work) {
    for (const url of ['https://polygon.drpc.org', 'https://polygon-bor-rpc.publicnode.com']) {
      try { return await work(await readClient(new ethers.providers.JsonRpcProvider({ url, timeout: 10000 }, { name: 'polygon', chainId: 137 }))); } catch (_) {}
    }
    throw new Error('unreadable');
  }
  const valid = id => ODPV07Affiliation.ID.test(id);
  const line = (parent, text) => { const p = document.createElement('p'); p.textContent = text; parent.append(p); return p; };
  const dateText = seconds => new Date(seconds * 1000).toLocaleString(getLocale());

  // A new input invalidates a lookup still in flight, so an old answer never sits under a new question.
  $('profileId').addEventListener('input', () => { token++; $('lookupResult').replaceChildren(); });
  $('lookup').addEventListener('submit', async event => {
    event.preventDefault();
    const out = $('lookupResult'), id = $('profileId').value.trim().toUpperCase(), mine = ++token;
    out.replaceChildren();
    if (!valid(id)) { out.textContent = t('badId'); return; }
    out.textContent = t('reading');
    try {
      const r = await withPublicClient(client => client.audit(id));
      if (mine !== token) return;
      out.replaceChildren();
      if (!r.registered) { out.textContent = t('noSuchProfile'); return; }
      line(out, id).className = 'mono';
      line(out, r.parent ? t('parentLabel') + r.parent + (r.joinedAt ? ' · ' + t('since') + dateText(r.joinedAt) : '') : t('noParent'));
      if (r.lastDetachedFromParent) line(out, t('lastLeft') + r.lastDetachedFromParent + (r.detachedAt ? ' · ' + dateText(r.detachedAt) : ''));
      line(out, r.children.length ? t('childrenLabel') + r.children.join(', ') : t('noChildren'));
      line(out, t('block') + r.blockNumber).className = 'fhint';
    } catch (_) { if (mine === token) out.textContent = t('readError'); }
  });
  let pendingToken = 0;
  for (const id of ['pParent', 'pChild']) $(id).addEventListener('input', () => { pendingToken++; $('pendingResult').replaceChildren(); });
  $('pendingForm').addEventListener('submit', async event => {
    event.preventDefault();
    const out = $('pendingResult'), parent = $('pParent').value.trim().toUpperCase(), child = $('pChild').value.trim().toUpperCase(), mine = ++pendingToken;
    if (!valid(parent) || !valid(child)) { out.textContent = t('badId'); return; }
    out.textContent = t('reading');
    try {
      const pending = await withPublicClient(client => client.pending(parent, child));
      if (mine === pendingToken) out.textContent = t(pending ? 'pendingYes' : 'pendingNo');
    } catch (_) { if (mine === pendingToken) out.textContent = t('readError'); }
  });

  function closeReview() { $('confirmation').hidden = true; $('confirm').checked = false; reviewed = null; }
  function invalidate(key = 'changed') { current = null; stuck = null; $('manage').hidden = true; closeReview(); status(key); }
  async function connectWith() {
    if (busy) return; busy = true; status('connecting');
    try {
      const eth = await ODPV07Wallet.connect();
      if (!eth || !window.ethers || !window.ODPV07Reader) throw new Error('unavailable');
      const accounts = await eth.request({ method: 'eth_accounts' });
      if (!Array.isArray(accounts) || accounts.length !== 1 || !ethers.utils.isAddress(accounts[0]) || Number(await eth.request({ method: 'eth_chainId' })) !== 137) throw new Error('wallet');
      const registryAbi = await registryAbiPromise;
      const provider = new ethers.providers.Web3Provider(eth, 'any');
      const reader = await ODPV07Reader.open(provider, registryAbi, ethers), relations = await readClient(provider);
      current = { eth, wallet: accounts[0], reader, relations, abi: await abiPromise };
      ODPV07Wallet.watch(eth, p => { if (current && current.eth === p) invalidate(); });
      $('manage').hidden = false; status('ready', accounts[0]);
    } catch (_) { current = null; status('connectError'); }
    finally { busy = false; render(); }
  }
  $('connect').addEventListener('click', () => void connectWith());
  $('disconnect').addEventListener('click', async () => {
    if (busy || !current) return;
    invalidate('disconnected'); busy = true; render();
    try { await ODPV07Wallet.disconnect(); } finally { busy = false; render(); }
  });
  for (const id of ['action', 'target']) $(id).addEventListener('input', () => { closeReview(); render(); });
  $('review').addEventListener('click', () => {
    if (!current || busy) return;
    const action = $('action').value, target = action === 'leave' ? '' : $('target').value.trim().toUpperCase();
    if (action !== 'leave' && !valid(target)) { status('badId'); $('target').focus(); return; }
    reviewed = { action, target: target || undefined };
    $('summary').textContent = $('action').selectedOptions[0].textContent + (target ? '\n' + target : '') + '\n' + current.wallet;
    $('confirm').checked = false; $('confirmation').hidden = false; $('confirmation').querySelector('h2').focus(); status('ready', current.wallet);
  });
  $('forget').addEventListener('click', async () => {
    if (busy || !current || !stuck) return;
    busy = true; render();
    try { const r = await ODPV07Affiliation.forget({ ...stuck, wallet: current.wallet, storage: localStorage, locks: navigator.locks }); stuck = null; status(r.state); } catch (_) { status('error'); }
    finally { busy = false; render(); }
  });
  $('back').addEventListener('click', () => { closeReview(); $('review').focus(); });
  $('manage').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !current || !reviewed || !$('confirm').checked) return;
    if (!ODPV07Wallet.supportsWrites()) { status('locksUnavailable'); return; }
    busy = true; status('connecting');
    try {
      const result = await ODPV07Affiliation.send({ ...reviewed, wallet: current.wallet, ethereum: current.eth, reader: current.reader, relations: current.relations, abi: current.abi, ethers, storage: localStorage, locks: navigator.locks });
      stuck = result.state === 'unresolved' ? { ...reviewed, entry: result.entry } : null;
      status(result.state, result.state === 'submitted' ? result.hash : '');
    } catch (_) { status('error'); }
    finally { busy = false; closeReview(); render(); }
  });
  $('summary').style.whiteSpace = 'pre-line';
  render();
});
