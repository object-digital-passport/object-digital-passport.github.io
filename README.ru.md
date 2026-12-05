# ODP — эталонный сайт

*Перевод справочно. Оригинал — только на английском: [`README.md`](README.md). При расхождении верен английский.*

Пример веб-интерфейса для **[Object Digital Passport](https://github.com/object-digital-passport/specifications)**: зарегистрировать профиль, выпустить паспорт объекта и проверить его. Живёт на **https://object-digital-passport.github.io/**.

**[Проверить существующий паспорт](https://object-digital-passport.github.io/verify-07.html)** — кошелёк не нужен. Веб-верификатор проверяет регистрацию и статус отзыва; с файлом `.odpass` также проверяет соответствие предоставленных файлов реестру. Полнота результатов по §11 SPEC ещё проверяется. Подлинность объекта и личность издателя оцениваются отдельно.

**Выпуск в Polygon:** v0.7 — альфа без независимого аудита. Используйте отдельный кошелёк и тестовые данные. Один кошелёк регистрирует один постоянный профиль; операции требуют сетевой комиссии.

[Зарегистрировать профиль](https://object-digital-passport.github.io/profile-07.html) · [Выпустить паспорт](https://object-digital-passport.github.io/issue-07.html) · [Ранние поколения](https://object-digital-passport.github.io/verify.html) · [Обзор ODP](https://github.com/object-digital-passport)

<p align="center"><img src="https://raw.githubusercontent.com/object-digital-passport/design-kit/a72e506b0c89c1cbc6474db59439c172b122c91d/brand/odp-mark-black.png" alt="ODP — белый оригинальный знак на чёрном фоне" width="240"></p>

## Это одна реализация, а не стандарт

Протокол лежит в собственном репозитории, и нормативен именно он:

- **[Спецификация](https://github.com/object-digital-passport/specifications/blob/main/SPEC.md)** — что такое паспорт и как работает проверка ([перевод](https://github.com/object-digital-passport/specifications/blob/main/docs/ru/SPEC.md))
- **[Контракты, схема, развёрнутые адреса](https://github.com/object-digital-passport/specifications)**

Всё, что этот сайт делает сверх требований спецификации, — это выбор, сделанный здесь, и вы вправе сделать другой. Ничего привилегированного в этом сайте нет: любая соответствующая стандарту реализация может проверять его паспорта по исходному реестру и файлам без разрешения сайта. Долгосрочная проверка зависит от доступности реестра и файлов.

| Путь | Роль |
|------|------|
| [`frontend/`](frontend/) | HTML-страницы, CSS, скрипты интерфейса, строки интерфейса в `localization/` |
| [`backend/`](backend/) | Клиент реестра на стороне браузера: помощники ABI, бандл WalletConnect, `registry-config.json`. Сервера нет — «backend» здесь означает код, который говорит с цепью со страницы |
| [`docs/`](docs/) | Как пользоваться сайтом |
| [`frontend/e2e/`](frontend/e2e/) | Дымовые тесты Playwright |

## Запустить локально

```bash
TMP=$(mktemp -d) && cp -r frontend/. "$TMP/" && cp -r backend "$TMP/backend" && cd "$TMP" && python3 -m http.server 8080
# → http://127.0.0.1:8080/verify-07.html
```

Только статические файлы, без шага сборки — поэтому бандл WalletConnect закоммичен, а не собирается при деплое.

## Пересобрать бандл WalletConnect

```bash
cd backend && npm install && npm run build:wc
```

`backend/js/odp-wallet-wc.bundle.js` — сгенерированный вывод. Сканирование кода его игнорирует: находки внутри относятся к чужому коду, а следующая сборка перетрёт любую правку.

## С каким реестром он говорит

Страница `/verify-07.html` использует утверждённое развёртывание v0.7 в Polygon (chain ID 137); клиент проверяет хеш байткода ядра. `ODP_CONTRACT_ADDRESS` настраивает страницы ранних поколений. См. [манифест развёртываний](https://github.com/object-digital-passport/specifications/blob/main/chain/generations.json).

## История

[`CHANGELOG.md`](CHANGELOG.md) ([перевод](CHANGELOG.ru.md)). До августа 2026 сайт был папкой `web/` внутри репозитория протокола; его коммиты переехали целиком, поэтому `git log` дотягивается до первого релиза в марте.

MIT.
