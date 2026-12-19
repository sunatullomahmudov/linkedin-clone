# LinkedIn Clone

Лоиҳаи таълимӣ барои 3 нафар. Next.js (TypeScript, Tailwind CSS) барои frontend, Express (JavaScript) барои API ва JSON барои нигоҳдории маълумот.

- [Дастури даста](TEAM.md)
- [ТЗ](TZ.md)
- [Dev 1 — Setup, Auth, Profile, Network, Search](dev1.md)
- [Dev 2 — Feed, Notifications](dev2.md)
- [Dev 3 — Companies, Jobs, Messaging](dev3.md)

## Запуск

Node.js 24 LTS ва npm. Фармонҳо барои Git Bash, аз решаи repo. Ҳар қисм terminal-и худаша дорад.

```bash
cd backend
npm ci
npm run dev
```

```bash
cd frontend
npm ci
npm run dev
```

Frontend — URL-е, ки Next.js дар terminal нишон медиҳад (масалан http://localhost:3000 ё http://localhost:3001). Express — http://localhost:4000. Дар http://localhost:4000/api/health бояд `{"status":"ok"}` бинӣ. Барои пайгирии код аз [саҳифаи аввал](frontend/app/page.tsx) ва [сервер](backend/src/server.js) сар кун.

Пеш аз Auth аз [намунаи backend](backend/.env.example) файли `backend/.env` соз ва JWT secret-и локалӣ мон. Агар адреси API дигар шавад, аз [намунаи frontend](frontend/.env.example) файли `frontend/.env.local` соз. Файлҳои дорои secret ба Git намедароянд.

## Маълумоти демо

Дар папкаи `backend` аккаунтҳо ва постҳои деморо бо аксҳо омода кун.

```bash
npm run seed:dev3
npm run seed:dev2
```

Агар маълумоти демо аллакай бошад, фармонҳо ҷойҳои холии аксҳоро пур мекунанд ва аксҳои такрории деморо иваз мекунанд. Аксҳои шахсан боркардаи корбар боқӣ мемонанд. Аксҳои профил барои шахсиятҳои намунавӣ ҳастанд. [Аксҳо ва иҷозатномаи Pexels](backend/scripts/demo-media/README.md)

## Демои 8–10 дақиқа

| Вақт | Чиро нишон диҳем |
|---|---|
| 2 дақиқа | Бо ду сессия sign in кунед. Профили худро таҳрир кунед ва баъди refresh натиҷаро нишон диҳед. Дар People Search филтр гузоред ва дар Network як invite фиристода, аз сессияи дуюм қабул кунед. |
| 2–3 дақиқа | Дар Feed пост бо акс гузоред. Аз сессияи дуюм reaction ва comment бо `@mention` фиристед. Дар сессияи аввал badge ва таби Mentions-ро нишон диҳед. |
| 3 дақиқа | Бо корбар ба вакансияи демо apply кунед. Аз сессияи recruiter статусро иваз кунед ва аз тарафи корбар натиҷаро бинед. Байни ду connection паём фиристед ва таърихро баъди refresh нишон диҳед. |
| 1–2 дақиқа | Feed ва Messaging-ро дар 375px нишон диҳед. Аз менюи Me dark mode-ро фаъол кунед. |

[Аккаунтҳои демо ва қадамҳои Jobs/Messaging](dev3.md#dev-3-ui-and-demo)

## Git барои се нафар

Ҳар задача аз `main`-и нав сар мешавад. Мисол барои Auth:

```bash
git switch main
git pull
git switch -c feature/auth
# Пас аз кор ва санҷиш
git status
git add frontend/app backend/src
git commit -m "feat: add authentication"
git push -u origin feature/auth
```

Ба PR навис чӣ сохтӣ, чӣ хел санҷидӣ ва чӣ натиҷа гирифтӣ. Як ҳамкор PR-ро мебинад, баъд ба `main` merge мекунед. Пеш аз задачаи нав `main`-ро боз pull кунед. ТЗ барои ҳар нафар ҳадди ақал 10 commit мехоҳад.

Пеш аз PR муаллиф бояд тавонад роҳи як амали воқеиро фаҳмонад — клик, request, санҷиши иҷозат, сабти маълумот ва натиҷаи UI. AI барои подсказка, фаҳмондан ва review.


## Бори аввал ба GitHub

Аз решаи repo, баъди сохтани repo-и холӣ дар GitHub:

```bash
git status --short
git add .
git diff --cached --name-only
git commit -m "chore: set up project"
git remote add origin URL_OF_YOUR_REPO
git push -u origin main
```

Ба ҷойи `URL_OF_YOUR_REPO` URL-и repo-ро мон. Пеш аз commit рӯйхати файлҳоро бин. Lockfile ва `.env.example` бояд дар рӯйхат бошанд. Баъд ду ҳамкорро ба repo даъват кун ва ба онҳо ҳамин README-ро диҳ.

## Postman API testing

- [Import the complete REST API collection](postman/LinkedIn-Clone.postman_collection.json)
- [Setup, request scenarios and Socket.IO event reference](postman/README.md)
- Run `node postman/verify-collection.mjs` from the repository root after installing both sets of dependencies.

## Swagger / OpenAPI

After pulling this update, run `npm ci` in backend and start it with `npm run dev`.

- Interactive Swagger UI: http://localhost:4000/api-docs/
- OpenAPI JSON: http://localhost:4000/openapi.json
- [OpenAPI file](backend/src/docs/openapi.json)

Select Auth → POST /api/auth/login → Try it out, provide your local email/password, then Execute. Copy the returned token (without the Bearer prefix) into Authorize. Recruiter-only operations require a recruiter JWT. Use test accounts and resources for write/delete requests. Do not share credentials or tokens. Socket.IO events are documented in [postman/README.md](postman/README.md).

Swagger assets are served locally through Express, with no external CDN or validator. The spec includes all 68 HTTP operations, including public image retrieval. Response schemas describe representative successful responses; consult the implementation for edge cases. Run `node backend/scripts/test-openapi.mjs` from the repo root to verify coverage and the documentation server.
