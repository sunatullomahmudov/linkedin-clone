# Dev 1 — Setup, Auth, Profile, Network, Search

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Auth — `feature/auth`.** [Сервер](backend/src/server.js)-ро кушо. Дар [backend/src](backend/src) [routes/auth.js](backend/src/routes/auth.js), [controllers/auth.js](backend/src/controllers/auth.js), [middleware/auth.js](backend/src/middleware/auth.js) [services/auth.js](backend/src/services/auth.js) ва [utils/db.js](backend/src/utils/db.js) соз. Register бо email-и уникалӣ ва hash, login бо JWT, `GET /api/auth/me`, рольҳои `user` ва `recruiter`. Дар [frontend/app](frontend/app) [register/page.tsx](frontend/app/register/page.tsx) ва [login/page.tsx](frontend/app/login/page.tsx) соз. API client-ро дар [frontend/lib/api.ts](frontend/lib/api.ts) соз. Login, password-и хато, reload, logout ва route-и protected-ро санҷ. PR → review → merge.
2. **Profile — `feature/profile`.** Аз `main`-и нав сар кун. Дар [frontend/app](frontend/app) `profile/[id]/page.tsx`, дар [backend/src](backend/src) `routes/users.js` ва `controllers/users.js` соз. Намоиш, edit modal, Experience, Education, Skills, avatar/cover бо preview, profile views, endorsement ва Activity. Барои Activity бо Dev 2 рӯйхати постҳои user-ро пайваст кун. Edit-и худро пас аз reload ва рад шудани edit-и профили дигарро санҷ.
3. **Network — `feature/network`.** Дар [frontend/app](frontend/app) `network/page.tsx`, дар [backend/src](backend/src) `routes/connections.js` ва `routes/follows.js` соз. Request, accept, decline, cancel, remove, mutual connections, follow/unfollow-и одам ва company. Қабул шудани connection-ро барвақт merge кун. Dev 3 барои чат ва Dev 2 барои feed filter ба он эҳтиёҷ доранд.
4. **Search — `feature/search`.** Дар [frontend/app](frontend/app) `search/page.tsx` ва дар [backend/src](backend/src) `routes/search.js` соз. Header debounce-и 300ms, то 5 suggestion ва табҳои People, Posts, Jobs, Companies.
5. Ҳар PR-ро бо санҷиши воқеӣ push кун. Дар ҳамон PR вақте файли номбаршуда сохта шуд, ба он ссылкаи мустақим илова кун.

## Profile API

Дар саҳифаи аввал **View profile**-ро пахш кун. Дар профили худ **Edit intro** ё **Edit about section**-ро кушо, тағйир деҳ ва пас аз Save саҳифаро refresh кун. [Саҳифаи Profile](frontend/app/profile/%5Bid%5D/page.tsx) · [Edit dialog](frontend/components/profile/ProfileEditor.tsx)

[Routes](backend/src/routes/users.js) → [Controller](backend/src/controllers/users.js) → [Service](backend/src/services/users.js).

- `GET /api/users/:id` — профилро бо ID мегирад. JWT лозим аст.
- `PUT /api/users/me` — `firstName`, `lastName`, `headline`, `location` ва `about`-и корбари воридшударо иваз мекунад. Фақат майдонҳои фиристодаро тағйир медиҳад. Сервер ID-ро аз JWT мегирад.
- Дар route-и recruiter аввал `requireAuth`, баъд `requireRole("recruiter")` гузор. [Middleware](backend/src/middleware/auth.js)

## Connections API

[Routes](backend/src/routes/connections.js) → [Controller](backend/src/controllers/connections.js) → [Service](backend/src/services/connections.js). Ҳамаи request-ҳо JWT талаб мекунанд.

- `POST /api/connections/:userId` — ба корбар request мефиристад ва ID-и request-ро бармегардонад.
- `GET /api/connections/requests` — request-ҳои даромада. `GET /api/connections/sent` — request-ҳои фиристода.
- `PUT /api/connections/:id/accept` ё `PUT /api/connections/:id/decline` — танҳо қабулкунанда метавонад ҷавоб диҳад. `:id` ID-и request аст.
- `GET /api/connections` — connection-ҳои қабулшуда. `DELETE /api/connections/:id` — фиристанда request-и pending-ро бекор мекунад ё ҳар яке аз ду тараф connection-и қабулшударо мебардорад.
- Барои Messaging, дар `connections.json` сабтро бо `status: "accepted"` ва ID-и ҳар ду корбар (дар ҳар ду самт) санҷед. ID-и фиристандаро аз JWT гиред.

## Санҷиши Dev 1

- **Profile** — [саҳифа](frontend/app/profile/%5Bid%5D/page.tsx) ва [компонентҳо](frontend/components/profile). Аз Home → View profile ворид шав. Edit intro, About, Education, Experience, Skills ва аксҳоро санҷ. Барои акс аз /api/upload/image бо FormData, майдони image ва kind (avatar ё cover) истифода мебарем. Сервер то 2 MB қабул мекунад. Профили корбари дуюмро бин, то дар Analytics ҳамчун viewer сабт шавад. Endorse танҳо байни connection-ҳои қабулшуда кор мекунад.
- **Network** — [саҳифа](frontend/app/network/page.tsx). Бо ду аккаунт Connect → Accept-ро гузар, reload кун ва дар Connections бин. Ignore, Withdraw ва Remove ҳам дастрасанд.
- **Follow ва Search** — [Follow API](backend/src/routes/follows.js), [Search API](backend/src/routes/search.js) ва [саҳифаи Search](frontend/app/search/page.tsx). Search дар header баъди 300 ms то 5 пешниҳод медиҳад. Филтрҳои People, Posts, Jobs, Companies дар URL нигоҳ дошта мешаванд.
- **Филтрҳои People** — дар таби People дараҷаи connection, шаҳр ё ширкати ҳозираро интихоб кун. Apply filters-ро пахш кун ва саҳифаро refresh кун. Интихобҳо дар URL мемонанд. **Catch up** дар My Network постҳои connection-ҳо ва одамони follow-кардаатро мекушояд.
- **Ҳамгироӣ** — Search ва Activity аз JSON-и модулҳои дигар мехонанд. Формати лозим дар қисми 4-и ТЗ ҳаст. Вақте Feed, Jobs ва Companies меоянд, натиҷа ва гузаштан ба саҳифаҳои онҳо бо маълумоти воқеӣ санҷида мешавад.
