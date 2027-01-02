(function (initializeWorkflow) {
  "use strict";
  const copy = {
    en: { title: "Verify a passport", subtitle: "ODP 0.7 · Polygon", home: "Home", document: "Document hash", intro: "Enter a passport ID or odp:// locator to read its registration. No wallet, password or recovery phrase is needed.", label: "Passport ID", button: "Check registration", scope: "Files and individual edition items are not checked here yet.", checking: "Reading the registry…", invalid: "Enter a passport ID in the format ODP-YYYY-MM-000000000.", error: "The registration could not be read. Check the ID and connection, then try again.", registered: "Registration found on the ODP 0.7 registry", revoked: "This passport has been withdrawn.", active: "This passport is not withdrawn.", printed: "Confirmed for print", deadline: "Withdrawal deadline", issuer: "Profile", author: "Author name declared by issuer", object: "Object", block: "Finalized block", files: "Files: not checked", item: "Individual edition item: not checked", detail: "Registration records what the issuer submitted. It does not establish the identity of the issuer or the authenticity of the object." },
    ru: { title: "Проверить паспорт", subtitle: "ODP 0.7 · Polygon", home: "Главная", document: "Хеш документа", intro: "Введите номер паспорта или адрес odp://, чтобы прочитать запись в реестре. Кошелёк, пароль и секретная фраза не нужны.", label: "Номер паспорта", button: "Проверить запись", scope: "Файлы и отдельные экземпляры тиража здесь пока не проверяются.", checking: "Читаем реестр…", invalid: "Введите номер в формате ODP-ГГГГ-ММ-000000000.", error: "Не удалось прочитать запись. Проверьте номер и подключение и попробуйте снова.", registered: "Запись найдена в реестре ODP 0.7", revoked: "Этот паспорт отозван.", active: "Этот паспорт не отозван.", printed: "Подтверждён для печати", deadline: "Срок отзыва", issuer: "Профиль", author: "Имя автора по заявлению издателя", object: "Объект", block: "Финализированный блок", files: "Файлы: не проверены", item: "Экземпляр тиража: не проверен", detail: "Реестр хранит сведения, внесённые издателем. Запись не подтверждает личность издателя или подлинность объекта." },
  };
  Object.assign(copy.en, { unitLabel: "Unit index, if known (starts at 0)", scope: "File integrity and possession of an edition item are not checked here yet.", editionOpen: "Edition opened", editionClosed: "Edition not opened", editionCount: "Edition size", editionUnavailable: "Edition state could not be read", unitActive: "First proof of access to the unit key is recorded; the buyer is not recorded", unitInactive: "Unit activation not recorded", unitInvalid: "Enter a unit index from 0 to 1048575." });
  Object.assign(copy.ru, { unitLabel: "Индекс экземпляра, если известен (с 0)", scope: "Целостность файлов и владение экземпляром тиража здесь пока не проверяются.", editionOpen: "Тираж открыт", editionClosed: "Тираж не открыт", editionCount: "Размер тиража", editionUnavailable: "Не удалось прочитать состояние тиража", unitActive: "Записано первое подтверждение доступа к ключу экземпляра; покупатель не указан", unitInactive: "Активация экземпляра не записана", unitInvalid: "Введите индекс экземпляра от 0 до 1048575." });
  Object.assign(copy.en, { bundleLabel: "Or select an .odpass file", scope: "Checking a file is local. A network connection is needed to confirm registration.", bundleChecking: "Checking the file…", bundleInvalid: "This file could not be checked. It may be invalid, incomplete, too large or unsupported by this browser.", localMatched: "Archive files match their manifest. The passport schema and deployment details match.", chainUnconfirmed: "Registration is not confirmed. Check the connection or the file and try again.", chainConfirmed: "The passport content and mint receipt match the ODP 0.7 registry.", editionUnverified: "The edition address list and individual item are not verified.", filesVerified: "Archive files and passport hashes match the registry." });
  Object.assign(copy.ru, { bundleLabel: "Или выберите файл .odpass", scope: "Файл проверяется локально. Для подтверждения записи нужен интернет.", bundleChecking: "Проверяем файл…", bundleInvalid: "Не удалось проверить файл. Он может быть повреждён, неполон, слишком велик или не поддерживается этим браузером.", localMatched: "Файлы архива соответствуют манифесту. Схема паспорта и конфигурация поколения проверены.", chainUnconfirmed: "Регистрация не подтверждена. Проверьте подключение или файл и попробуйте снова.", chainConfirmed: "Содержимое паспорта и квитанция выпуска соответствуют реестру ODP 0.7.", editionUnverified: "Список адресов тиража и отдельный экземпляр не проверены.", filesVerified: "Файлы архива и хеши паспорта соответствуют реестру." });
  copy.en.editionUnverified = "The edition address list matches its committed root. The individual item is not verified.";
  copy.ru.editionUnverified = "Список адресов тиража соответствует зафиксированному корню. Отдельный экземпляр не проверен.";
  Object.assign(copy.en,{remaining:"Withdrawal time remaining at this block",hoursShort:"h",minutesShort:"min",recent:"Recently issued",recentDetail:"The issuer may still withdraw this passport until"});
  Object.assign(copy.ru,{remaining:"Осталось на отзыв на момент этого блока",hoursShort:"ч",minutesShort:"мин",recent:"Недавно выпущен",recentDetail:"Издатель может отозвать этот паспорт до"});
  Object.assign(copy.en,{activationBlock:"Activation block",activationBlockUnavailable:"Activation event block could not be confirmed"});
  Object.assign(copy.ru,{activationBlock:"Блок активации",activationBlockUnavailable:"Не удалось подтвердить блок события активации"});
  Object.assign(copy.en, { scan: "Scan passport QR code", closeScan: "Close camera", scanUnavailable: "The QR scanner could not start. Enter the passport ID or select an .odpass file.", scanInvalid: "This QR code does not contain a supported passport ID." });
  Object.assign(copy.ru, { scan: "Сканировать QR-код паспорта", closeScan: "Закрыть камеру", scanUnavailable: "Не удалось запустить сканер. Введите номер паспорта или выберите файл .odpass.", scanInvalid: "В этом QR-коде нет номера паспорта поддерживаемого формата." });
  Object.assign(copy.en, {profileTitle:"Verify a profile",profileLabel:"Profile ID",profileButton:"Check profile",profileInvalid:"Enter a C, B, P or M profile ID in the format B-123-456-789-012.",profileNotFound:"No ODP 0.7 profile with this ID was found in the approved registry.",profileFound:"Profile found in the ODP 0.7 registry",profileWallet:"Registered wallet",profileDate:"Registered at",profileDetail:"Registration does not establish the identity of the wallet holder."});
  Object.assign(copy.ru, {profileTitle:"Проверить профиль",profileLabel:"Номер профиля",profileButton:"Проверить профиль",profileInvalid:"Введите номер C, B, P или M в формате B-123-456-789-012.",profileNotFound:"Профиль с таким номером не найден в утверждённом реестре ODP 0.7.",profileFound:"Профиль найден в реестре ODP 0.7",profileWallet:"Зарегистрированный кошелёк",profileDate:"Дата регистрации",profileDetail:"Регистрация не подтверждает личность владельца кошелька."});
  Object.assign(copy.en, { intro: "Enter a passport ID or odp:// locator, or paste a link to a passport, to read its registration. No wallet, password or recovery phrase is needed.", generationTitle: "Verifying against", generationLabel: "Generation", chainLabel: "Network", registryLabel: "Registry", generationNote: "Fixed in this page. A passport is never matched to a generation by its ID.", availabilityTitle: "What this page can and cannot do", notFound: "No ODP 0.7 record with this ID was found in the approved registry.", fileCheckTitle: "Check a file against this passport", fileCheckHint: "Select an original (photo or digital file). It is hashed in your browser and compared with the hashes in the verified archive. Nothing is uploaded.", fileCheckLabel: "File to compare (needs a verified .odpass first)", copyAddress: "Copy", copied: "Copied", copyFailed: "Not copied. Select the address above and copy it manually.", fileCheckBlocked: "Not available yet: first select an .odpass archive that is confirmed against the registry.", fileChecking: "Hashing the file…", fileNoMatch: "This file does not match any original declared in the passport.", fileMatch_file: "This file is identical to the digital original declared in the passport.", fileMatch_photo: "This file is identical to the primary photo declared in the passport.", fileMatch_preview: "This file is identical to the preview photo declared in the passport.", fileMatch_extra: "This file is identical to an additional photo declared in the passport, not the primary photo recorded in the registry.", fileError: "The file could not be read.", cardTitle: "Passport card, from the verified archive", description: "Description", objectType: "Object type", anchorsHash: "Anchors hash: matches the registry", unchecked: "Recorded but not verified by this page", photoAlt: "Preview photo from the archive", stateAvailable: "Available", stateAfter: "After an archive is verified", stateUnavailable: "Not available in 0.7", cap_lookup: "Look up a passport by ID, link or QR code", cap_bundle: "Check an .odpass archive against the registry", cap_file: "Compare a file with the originals in a verified archive", cap_profile: "Look up a profile", cap_nfc: "Offline NFC payload check", cap_paff: "P affiliation audit", cap_attest: "Anchor a document hash (sends a transaction)", registry: "Registry", edition: "Edition" });
  Object.assign(copy.ru, { intro: "Введите номер паспорта, адрес odp:// или ссылку на паспорт, чтобы прочитать запись в реестре. Кошелёк, пароль и секретная фраза не нужны.", generationTitle: "Проверка выполняется по", generationLabel: "Поколение", chainLabel: "Сеть", registryLabel: "Реестр", generationNote: "Зафиксировано в этой странице. Поколение никогда не определяется по номеру паспорта.", availabilityTitle: "Что эта страница умеет и не умеет", notFound: "В утверждённом реестре ODP 0.7 нет записи с таким номером.", fileCheckTitle: "Сверить файл с паспортом", fileCheckHint: "Выберите оригинал (фото или цифровой файл). Хеш считается в браузере и сравнивается с хешами проверенного архива. Ничего не отправляется.", fileCheckLabel: "Файл для сверки (сначала нужен проверенный .odpass)", copyAddress: "Копировать", copied: "Скопировано", copyFailed: "Не скопировано. Выделите адрес выше и скопируйте вручную.", fileCheckBlocked: "Пока недоступно: сначала выберите архив .odpass, подтверждённый по реестру.", fileChecking: "Считаем хеш файла…", fileNoMatch: "Файл не совпадает ни с одним оригиналом, указанным в паспорте.", fileMatch_file: "Файл идентичен цифровому оригиналу, указанному в паспорте.", fileMatch_photo: "Файл идентичен основной фотографии, указанной в паспорте.", fileMatch_preview: "Файл идентичен фотографии-превью, указанной в паспорте.", fileMatch_extra: "Файл идентичен дополнительной фотографии, указанной в паспорте, а не основной, записанной в реестре.", fileError: "Не удалось прочитать файл.", cardTitle: "Карточка паспорта из проверенного архива", description: "Описание", objectType: "Тип объекта", anchorsHash: "Хеш якорей: совпадает с реестром", unchecked: "Записано, но эта страница не проверяет", photoAlt: "Фотография-превью из архива", stateAvailable: "Доступно", stateAfter: "После проверки архива", stateUnavailable: "Недоступно в 0.7", cap_lookup: "Найти паспорт по номеру, ссылке или QR-коду", cap_bundle: "Сверить архив .odpass с реестром", cap_file: "Сверить файл с оригиналами проверенного архива", cap_profile: "Найти профиль", cap_nfc: "Проверка офлайн-данных NFC", cap_paff: "Аудит принадлежности P", cap_attest: "Закрепить хеш документа (отправляет транзакцию)", registry: "Реестр", edition: "Тираж" });

  Object.assign(copy.en, {
    downloadPassportJson: "Download passport JSON",
    passportNaming: "did:odp is an ODP naming convention. There is no DID resolver.",
    historyTitle: "Passport history", historyLoading: "Reading finalized events…",
    historyUnavailable: "Not all records loaded.", historyEmpty: "No events recorded.",
    historyRegistry: "Passport registry", historyJournal: "Statement journal",
    PassportMinted: "Passport registered", PassportFinalizedForPrint: "Confirmed for print", PassportRevoked: "Passport withdrawn",
    StatementPublished: "Statement published", StatementStatusChanged: "Statement status changed",
    statementActive: "Active", statementRetracted: "Retracted", statementSuperseded: "Superseded",
    statementNumber: "Statement", statementSuccessor: "Successor",
  });
  Object.assign(copy.ru, {
    downloadPassportJson: "Скачать JSON паспорта",
    passportNaming: "did:odp — условное имя ODP. DID-резолвера нет.",
    historyTitle: "История паспорта", historyLoading: "Читаем финализированные события…",
    historyUnavailable: "Загружены не все записи.", historyEmpty: "Событий нет.",
    historyRegistry: "Реестр паспортов", historyJournal: "Журнал заявлений",
    PassportMinted: "Паспорт зарегистрирован", PassportFinalizedForPrint: "Подтверждён для печати", PassportRevoked: "Паспорт отозван",
    StatementPublished: "Заявление опубликовано", StatementStatusChanged: "Статус заявления изменён",
    statementActive: "Действует", statementRetracted: "Отозвано", statementSuperseded: "Заменено",
    statementNumber: "Заявление", statementSuccessor: "Преемник",
  });

  window.ODPLocale?.mountPage("verify-07", copy, initializeWorkflow);
})(function (i18n) {
  'use strict';
  const { translate: text, getLocale } = i18n;
  const form = document.getElementById("lookup"), field = document.getElementById("passport-id"), unit = document.getElementById("unit-index");
  const result = document.getElementById("result"), submit = document.getElementById("submit"), language = document.getElementById("language"), bundleFile = document.getElementById("bundle-file");
  let state = null, busy = false;
  const profileForm = document.getElementById("profile-lookup"), profileField = document.getElementById("profile-id"), profileResult = document.getElementById("profile-result");
  let profileState = null, profileBusy = false;
  profileField.addEventListener("input", () => { profileState = null; profileField.removeAttribute("aria-invalid"); profileField.removeAttribute("aria-describedby"); renderProfile(); });
  function renderProfile() {
    profileResult.replaceChildren();
    if (!profileState) return;
    const add = value => { const p = document.createElement("p"); p.textContent = value; profileResult.appendChild(p); };
    if (profileState.key) { add(text(profileState.key)); return; }
    const profile = profileState.record.profile;
    add(text("profileFound"));
    add(profile.creatorId);
    add(text("profileWallet") + ": " + profile.wallet);
    add(text("profileDate") + ": " + new Date(Number(profile.timestamp.toString()) * 1000).toLocaleString(getLocale(), { timeZoneName: "short" }));
    add(text("block") + ": " + profileState.record.blockNumber);
    add(text("profileDetail"));
  }
  profileForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (profileBusy) return;
    const id = profileField.value.trim().toUpperCase();
    if (!/^[CBPM]-(?:[0-9]{3}-){3}[0-9]{3}$/.test(id)) { profileState = {key:"profileInvalid"}; renderProfile(); profileField.setAttribute("aria-invalid", "true"); profileField.setAttribute("aria-describedby", "profile-result"); profileField.focus(); return; }
    profileBusy = true;
    profileField.disabled = true;
    profileForm.querySelector("button").disabled = true;
    profileState = {key:"checking"}; renderProfile();
    try {
      if (!window.ethers || !window.ODPV07Reader) throw new Error("Reader unavailable");
      const response = await fetch("backend/config/odp-0.7/ObjectDigitalPassport.json");
      if (!response.ok) throw new Error("ABI unavailable");
      const abi = await response.json();
      let record, failure;
      for (const endpoint of ["https://polygon.drpc.org", "https://polygon-bor-rpc.publicnode.com"]) {
        try {
          const provider = new ethers.providers.JsonRpcProvider({url:endpoint,timeout:10000}, {name:"polygon",chainId:137});
          const client = await ODPV07Reader.open(provider, abi, ethers);
          record = await client.readProfileById(id);
          break;
        } catch (err) { failure = err; }
      }
      if (!record) { profileState = {key: window.ODPV07VerifyView.lookupFailure(failure, 2) === "notFound" ? "profileNotFound" : "error"}; return; }
      profileState = {record};
    } catch (_) { profileState = {key:"error"}; }
    finally { profileBusy = false; profileField.disabled = false; profileForm.querySelector("button").disabled = false; renderProfile(); }
  });
  function passportId(value) {
    const match=/^(?:odp:\/\/)?(ODP-[0-9]{4}-(?:0[1-9]|1[0-2])-[0-9]{9})$/i.exec(String(value||'').trim());
    return match ? match[1].toUpperCase() : null;
  }
  function scannedPassportId(value) {
    const direct = passportId(value);
    if (direct) return direct;
    try {
      const url = new URL(value);
      if (url.origin !== "https://object-digital-passport.github.io" || url.username || url.password || url.hash) return null;
      if (!["/", "/verify.html", "/verify-07.html"].includes(url.pathname)) return null;
      const entries = [...url.searchParams];
      return entries.length === 1 && ["odp", "id"].includes(entries[0][0]) ? passportId(entries[0][1]) : null;
    } catch (_) { return null; }
  }

  const scanButton = document.getElementById("scan-qr");
  const scanStatus = document.getElementById("scan-status");
  const dialog = document.getElementById("qr-dialog");
  const video = document.getElementById("qr-video");
  let scanSession, scanMessage;
  async function loadQrDecoder() {
    if (typeof window.jsQR === "function") return;
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
    script.integrity = "sha384-b5Ya4Bq3qCyz39m2ISh+4DxjAIljdeFwK/BsXLuj9gugaNwAcj/ia15fxNZL9Nlx";
    script.crossOrigin = "anonymous";
    let timeout;
    try {
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        timeout = setTimeout(() => reject(new Error("QR decoder timed out")), 15000);
        document.head.appendChild(script);
      });
      if (typeof window.jsQR !== "function") throw new Error("QR decoder unavailable");
    } finally { clearTimeout(timeout); script.remove(); }
  }
  function stopScan() {
    if (!scanSession) return;
    cancelAnimationFrame(scanSession.frame);
    scanSession.stream?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    scanSession = null;
  }
  dialog.addEventListener("close", () => { if (!dialog.open) stopScan(); });
  window.addEventListener("pagehide", stopScan);
  scanButton.addEventListener("click", async () => {
    if (busy || dialog.open) return;
    scanMessage = null;
    scanStatus.textContent = "";
    const session = {};
    scanSession = session;
    try {
      dialog.showModal();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (scanSession !== session || !dialog.open) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      session.stream = stream;
      video.srcObject = stream;
      await video.play();
      await loadQrDecoder();
      if (scanSession !== session || !dialog.open) return;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas unavailable");
      function frame() {
        if (scanSession !== session || !dialog.open) return;
        if (video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          context.drawImage(video, 0, 0);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = window.jsQR(pixels.data, canvas.width, canvas.height);
          if (code?.data) {
            const id = scannedPassportId(code.data);
            stopScan();
            dialog.close();
            if (id) {
              field.value = id;
              unit.value = "";
              form.requestSubmit();
            } else {
              scanMessage = "scanInvalid";
              scanStatus.textContent = text(scanMessage);
            }
            return;
          }
        }
        session.frame = requestAnimationFrame(frame);
      }
      session.frame = requestAnimationFrame(frame);
    } catch (_) {
      if (scanSession !== session) return;
      stopScan();
      if (dialog.open) dialog.close();
      scanMessage = "scanUnavailable";
      scanStatus.textContent = text(scanMessage);
    }
  });
  function append(tag, value) { const el = document.createElement(tag); el.textContent = value; result.appendChild(el); }
  const fileCheck = document.getElementById("check-file"), fileResult = document.getElementById("file-check-result");
  const view = window.ODPV07VerifyView;
  let photoUrl = null, fileOutcome = null, fileToken = 0;
  function renderAvailability() {
    const list = document.getElementById("availability");
    list.replaceChildren();
    for (const [key, kind, label] of [["cap_lookup","ok","stateAvailable"],["cap_bundle","ok","stateAvailable"],["cap_file","after","stateAfter"],["cap_profile","ok","stateAvailable"],["cap_nfc","no","stateUnavailable"],["cap_paff","no","stateUnavailable"],["cap_attest","no","stateUnavailable"]]) {
      const li = document.createElement("li"), name = document.createElement("span"), badge = document.createElement("strong");
      li.dataset.kind = kind; name.textContent = text(key); badge.textContent = text(label);
      li.append(name, badge); list.appendChild(li);
    }
  }
  function renderFileCheck() {
    const verified = Boolean(state && state.bundleVerified && state.passport);
    fileCheck.disabled = !verified || busy;
    fileResult.dataset.state = !verified ? "blocked" : fileOutcome ? fileOutcome.kind : "";
    fileResult.textContent = !verified ? text("fileCheckBlocked") : fileOutcome ? text(fileOutcome.key) : "";
  }
  function renderHistory() {
    const section = document.getElementById("passport-history");
    if (!section) return;
    section.replaceChildren();
    const add = (parent, tag, value) => {
      const element = document.createElement(tag);
      element.textContent = value;
      parent.appendChild(element);
      return element;
    };
    add(section, "h3", text("historyTitle")).id = "passport-history-title";
    if (!state.history) {
      add(section, "p", text("historyLoading"));
      return;
    }
    for (const [key, label] of [["registry", "historyRegistry"], ["journal", "historyJournal"]]) {
      const source = state.history[key];
      add(section, "h4", text(label));
      if (!source?.complete || !source.events.length) {
        add(section, "p", text(source?.complete ? "historyEmpty" : "historyUnavailable"));
        continue;
      }
      const list = add(section, "ol", "");
      for (const event of source.events) {
        const date = new Date(event.timestamp * 1000).toLocaleString(getLocale(), { timeZoneName: "short" });
        const row = add(list, "li", text(event.name) + " · " + date + " · " + text("block") + " " + event.blockNumber);
        if (event.statementId) {
          const status = ["", "statementActive", "statementRetracted", "statementSuperseded"][event.status];
          const successor = event.successorId === "0" ? "" : " · " + text("statementSuccessor") + " #" + event.successorId;
          add(row, "p", text("statementNumber") + " #" + event.statementId + " · " + text(status) + successor);
        }
      }
    }
  }
  async function loadHistory(current, client) {
    try {
      const journalAbi = await fetch("backend/config/odp-0.7/ODPStatementJournal.json")
        .then(response => response.ok ? response.json() : null).catch(() => null);
      if (state !== current) return;
      current.history = await client.readPassportHistory(current.record, journalAbi);
    } catch (_) {
      current.history = {};
    }
    if (state === current) renderHistory();
  }
  function render() {
    scanStatus.textContent = scanMessage ? text(scanMessage) : "";
    renderProfile();
    renderAvailability();
    renderCopy();
    if (photoUrl && (!state || state.photoUrl !== photoUrl)) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
    if (!state || !state.bundleVerified) { fileOutcome = null; fileCheck.value = ""; }
    renderFileCheck();
    result.replaceChildren();
    result.dataset.state = !state ? "" : state.kind === "record" ? (state.record.classification.revoked ? "revoked" : "ok") : ({ checking: "loading", bundleChecking: "loading", bundleOffline: "unverified", notFound: "notfound" })[state.kind] || "error";
    if (!state) return;
    if (state.kind === "notFound") {
      append("p", text("notFound"));
      return;
    }
    if (state.kind === "bundleOffline") { append("p", text("localMatched")); append("p", text("chainUnconfirmed")); append("p", text("detail")); return; }
    if (state.kind !== "record") { append("p", text(state.kind)); return; }
    const r = state.record, date = value => new Date(Number(value.toString()) * 1000).toLocaleString(getLocale(), { timeZoneName: "short" });
    const heading = document.createElement("h2"); heading.textContent = text("registered"); result.appendChild(heading);
    append("p", text("registry") + ": " + r.registry + " · " + r.chainId);
    append("p", r.classification.revoked ? text("revoked") : text("active"));
    append("p", text("object") + ": " + r.header.title);
    append("p", text("author") + ": " + r.header.authorName);
    append("p", text("issuer") + ": " + r.header.creatorId);
    append("p", text("deadline") + ": " + date(r.release.revocationDeadline));
    const snapshotTime=Number(r.blockTimestamp), deadline=Number(r.release.revocationDeadline.toString());
    const remaining=deadline-snapshotTime;
    if(Number.isSafeInteger(snapshotTime)&&Number.isSafeInteger(deadline)&&remaining>0&&!r.classification.revoked&&Number(r.release.printFinalizedAt.toString())===0){
      const totalMinutes=Math.ceil(remaining/60);
      append("p",text("remaining")+": "+Math.floor(totalMinutes/60)+' '+text("hoursShort")+' '+(totalMinutes%60)+' '+text("minutesShort"));
      if(Number(r.classification.editionModel)!==1){append("p",text("recent"));append("p",text("recentDetail")+' '+date(r.release.revocationDeadline));}
    }
    if (Number(r.release.printFinalizedAt.toString()) > 0) append("p", text("printed") + ": " + date(r.release.printFinalizedAt));
    append("p", text("block") + ": " + r.blockNumber);
    append("p", text(state.bundleVerified ? "filesVerified" : "files"));
    if (state.bundleVerified) append("p", text("chainConfirmed"));
    if (Number(r.classification.editionModel) !== 1) {
      if (state.edition) {
        append("p", state.edition.edition.open ? text("editionOpen") : text("editionClosed"));
        if (state.edition.edition.open) append("p", text("editionCount") + ": " + state.edition.edition.unitCount);
        if (state.edition.activation) { const time=Number(state.edition.activation.timestamp.toString()); append("p", time > 0 ? text("unitActive")+" · #"+state.edition.unitIndex+" · "+date(time) : text("unitInactive")); if(time>0)append("p",state.activationBlock ? text("activationBlock")+": "+state.activationBlock : text("activationBlockUnavailable")); }
      } else append("p", text("editionUnavailable"));
      append("p", text("item"));
      if (state.editionAddressListVerified) append("p", text("editionUnverified"));
    }
    if (state.bundleVerified && state.passport) {
      const p = state.passport, card = document.createElement("section");
      card.className = "vcard"; card.setAttribute("aria-label", text("cardTitle"));
      const add = (tag, value) => { const el = document.createElement(tag); el.textContent = value; card.appendChild(el); };
      add("h3", text("cardTitle"));
      if (state.photoUrl) { const img = document.createElement("img"); img.src = state.photoUrl; img.alt = text("photoAlt"); img.width = 240; img.height = 240; card.appendChild(img); photoUrl = state.photoUrl; }
      add("p", p.title + " — " + p.authorName);
      if (p.description) add("p", text("description") + ": " + p.description);
      add("p", text("objectType") + ": " + p.objectType);
      add("p", text("anchorsHash") + ": " + r.media.anchorsHash);
      const unchecked = view ? view.uncheckedAnchors(p) : [];
      if (unchecked.length) add("p", text("unchecked") + ": " + unchecked.join(", "));
      result.appendChild(card);
    }
    append("p", text("detail"));
    if (r.header.passportId) {
      const download = document.createElement("button");
      download.type = "button";
      download.className = "btn btn-sec";
      download.textContent = text("downloadPassportJson");
      download.addEventListener("click", () => {
        const json = JSON.stringify(view.passportDocument(r), null, 2) + "\n";
        const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = r.header.passportId + ".json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      append("p", text("passportNaming"));
      result.appendChild(download);
      if (state.historyClient) {
        const section = document.createElement("section");
        section.id = "passport-history";
        section.className = "vcard";
        section.setAttribute("aria-labelledby", "passport-history-title");
        result.appendChild(section);
        renderHistory();
      }
    }
  }
  const copyButton = document.getElementById("copy-registry");
  let copyKey = null, copyTimer;
  const renderCopy = () => { document.getElementById("copy-status").textContent = copyKey ? text(copyKey) : ""; };
  copyButton.addEventListener("click", async () => {
    clearTimeout(copyTimer);
    try { await navigator.clipboard.writeText(document.getElementById("registry-address").textContent); copyKey = "copied"; copyTimer = setTimeout(() => { copyKey = null; renderCopy(); }, 1500); }
    catch (_) { copyKey = "copyFailed"; }
    renderCopy();
  });
  fileCheck.addEventListener("change", async () => {
    const file = fileCheck.files && fileCheck.files[0];
    if (!file || !state || !state.bundleVerified) return;
    // A later selection or a different archive makes this run stale; its result is dropped.
    const token = ++fileToken, passport = state.passport, current = () => token === fileToken && state && state.passport === passport;
    fileOutcome = { kind: "loading", key: "fileChecking" }; renderFileCheck();
    let next;
    try {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
      const kind = view.matchFileHash(passport, Array.from(digest, b => b.toString(16).padStart(2, "0")).join(""));
      next = kind ? { kind: "ok", key: "fileMatch_" + kind } : { kind: "error", key: "fileNoMatch" };
    } catch (_) { next = { kind: "error", key: "fileError" }; }
    if (!current()) return;
    fileOutcome = next; fileCheck.value = ""; renderFileCheck();
  });
  language.addEventListener("odp:localechange", render);
  for (const input of [field, unit]) input.addEventListener("input", () => { state = null; for (const control of [field, unit]) { control.removeAttribute("aria-invalid"); control.removeAttribute("aria-describedby"); } render(); });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    const id = scannedPassportId(field.value.trim());
    if (!id) { state = { kind: "invalid" }; render(); field.setAttribute("aria-invalid", "true"); field.setAttribute("aria-describedby", "result"); field.focus(); return; }
    const unitValue = unit.value.trim();
    if (unit.validity.badInput || unitValue && (!/^(0|[1-9][0-9]*)$/.test(unitValue) || Number(unitValue) > 1048575)) { state = { kind: "unitInvalid" }; render(); unit.setAttribute("aria-invalid", "true"); unit.setAttribute("aria-describedby", "result"); unit.focus(); return; }
    busy = true; submit.disabled = true; bundleFile.disabled = true; field.disabled = true; unit.disabled = true; state = { kind: "checking" }; render();
    try {
      if (!window.ethers || !window.ODPV07Reader) throw new Error("Reader unavailable");
      const response = await fetch("backend/config/odp-0.7/ObjectDigitalPassport.json");
      if (!response.ok) throw new Error("ABI unavailable");
      const abi = await response.json();
      let record, edition, activationBlock, error, historyClient;
      for (const endpoint of ["https://polygon.drpc.org", "https://polygon-bor-rpc.publicnode.com"]) {
        try {
          const provider = new ethers.providers.JsonRpcProvider({url:endpoint,timeout:10000}, { name: "polygon", chainId: 137 });
          const client = await ODPV07Reader.open(provider, abi, ethers);
          record = await client.readPassport(id);
          if (typeof client.readPassportHistory === "function") historyClient = client;
          if ((Number(record.media.anchorTypesMask) & 4096) !== 0 && [2, 3].includes(Number(record.classification.editionModel))) {
            try {
              const editionResponse = await fetch("backend/config/odp-0.7/ODPEditionUnits.json");
              if (!editionResponse.ok) throw new Error("Edition ABI unavailable");
              const editionAbi=await editionResponse.json();
              edition = await client.readEdition(id, editionAbi, unitValue ? Number(unitValue) : null);
              record = edition.passport;
              if(edition.activation && Number(edition.activation.timestamp.toString())>0 && typeof client.readActivationBlock==='function') {
                state={kind:'record',record,edition};render();
                let timer; try {
                  const found=await Promise.race([client.readActivationBlock(id,editionAbi,Number(unitValue)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Activation event timeout')),12000);})]);
                  if(found && found.timestamp===edition.activation.timestamp.toString() && found.unitAddress===String(edition.activation.unitAddress).toLowerCase())activationBlock=found.blockNumber;
                } catch (_) {} finally { clearTimeout(timer); }
              }
            } catch (_) { edition = null; }
          }
          break;
        } catch (err) { error = err; }
      }
      if (!record) throw error || new Error("Registry unavailable");
      state = { kind: "record", record, edition, activationBlock, historyClient };
      if (historyClient) void loadHistory(state, historyClient);
    } catch (err) { state = view && view.lookupFailure(err) === "notFound" ? { kind: "notFound", id } : { kind: "error" }; }
    finally { busy = false; submit.disabled = false; bundleFile.disabled = false; field.disabled = false; unit.disabled = false; render(); }
  });
  bundleFile.addEventListener("change", async () => {
    const file = bundleFile.files && bundleFile.files[0];
    if (!file || busy) return;
    field.value = ""; unit.value = "";
    busy = true; submit.disabled = true; bundleFile.disabled = true; field.disabled = true; unit.disabled = true; state = { kind: "bundleChecking" }; render();
    try {
      if (!window.ODPV07Zip || !window.ODPV07Bundle || file.size > ODPV07Zip.MAX_ARCHIVE_BYTES) throw new Error("File unavailable");
      const entries = await ODPV07Zip.extract(new Uint8Array(await file.arrayBuffer()));
      const generationResponse = await fetch("backend/config/odp-0.7/generation.json");
      if (!generationResponse.ok) throw new Error("Generation unavailable");
      const generation = await generationResponse.json();
      await ODPV07Bundle.inspectEntries(entries, generation);
      state = { kind: "bundleOffline" }; render();
      try {
        if (!window.ethers || !window.ODPV07Reader) throw new Error("Reader unavailable");
        const response = await fetch("backend/config/odp-0.7/ObjectDigitalPassport.json");
        if (!response.ok) throw new Error("ABI unavailable");
        const abi = await response.json();
        const editionResponse = await fetch("backend/config/odp-0.7/ODPEditionUnits.json");
        if (!editionResponse.ok) throw new Error("Edition ABI unavailable");
        const editionAbi = await editionResponse.json();
        for (const endpoint of ["https://polygon.drpc.org", "https://polygon-bor-rpc.publicnode.com"]) {
          try {
            const provider = new ethers.providers.JsonRpcProvider({url:endpoint,timeout:10000}, { name: "polygon", chainId: 137 });
            const client = await ODPV07Reader.open(provider, abi, ethers);
            const verified = await ODPV07Bundle.verifyEntries(entries, generation, client, ethers, editionAbi);
            const passport = verified.documents.passport, shown = (passport.anchors.find(a => a.type === "photo" && a.data && a.data.role === "preview") || passport.anchors.find(a => a.type === "photo")), bytes = shown && entries.find(e => e.name === "files/" + shown.hash.slice(7)).bytes, mime = bytes && view.imageType(bytes);
            state = { kind: "record", record: verified.record, edition: verified.edition, bundleVerified: true, passport, photoUrl: mime && bytes.length <= 5242880 ? URL.createObjectURL(new Blob([bytes], { type: mime })) : null, editionAddressListVerified: verified.editionAddressList === "verified", historyClient: typeof client.readPassportHistory === "function" ? client : null };
            if (state.historyClient) void loadHistory(state, client);
            break;
          } catch (_) {}
        }
      } catch (_) {}
    } catch (_) { state = { kind: "bundleInvalid" }; }
    finally { busy = false; submit.disabled = false; bundleFile.disabled = false; field.disabled = false; unit.disabled = false; bundleFile.value = ""; render(); }
  });
  const id = ODPV07Locator.queryPassportId(location.search, location.hash);
  if (id) field.value = id;
  render();
});
