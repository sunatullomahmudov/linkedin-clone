# Dev 1 — Setup, Auth, Profile, Network, Search

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Auth — `feature/auth`.** [Сервер](backend/src/server.js)-ро кушо. Дар [backend/src](backend/src) [routes/auth.js](backend/src/routes/auth.js), [controllers/auth.js](backend/src/controllers/auth.js), [middleware/auth.js](backend/src/middleware/auth.js) [services/auth.js](backend/src/services/auth.js) ва [utils/db.js](backend/src/utils/db.js) соз. Register бо email-и уникалӣ ва hash, login бо JWT, `GET /api/auth/me`, рольҳои `user` ва `recruiter`. Дар [frontend/app](frontend/app) [register/page.tsx](frontend/app/register/page.tsx) ва [login/page.tsx](frontend/app/login/page.tsx) соз. API client-ро дар [frontend/lib/api.ts](frontend/lib/api.ts) соз. Login, password-и хато, reload, logout ва route-и protected-ро санҷ. PR → review → merge.
2. **Profile — `feature/profile`.** Аз `main`-и нав сар кун. Дар [frontend/app](frontend/app) `profile/[id]/page.tsx`, дар [backend/src](backend/src) `routes/users.js` ва `controllers/users.js` соз. Намоиш, edit modal, Experience, Education, Skills, avatar/cover бо preview, profile views, endorsement ва Activity. Барои Activity бо Dev 2 рӯйхати постҳои user-ро пайваст кун. Edit-и худро пас аз reload ва рад шудани edit-и профили дигарро санҷ.
3. **Network — `feature/network`.** Дар [frontend/app](frontend/app) `network/page.tsx`, дар [backend/src](backend/src) `routes/connections.js` ва `routes/follows.js` соз. Request, accept, decline, cancel, remove, mutual connections, follow/unfollow-и одам ва company. Қабул шудани connection-ро барвақт merge кун. Dev 3 барои чат ва Dev 2 барои feed filter ба он эҳтиёҷ доранд.
4. **Search — `feature/search`.** Дар [frontend/app](frontend/app) `search/page.tsx` ва дар [backend/src](backend/src) `routes/search.js` соз. Header debounce-и 300ms, то 5 suggestion ва табҳои People, Posts, Jobs, Companies.
5. Ҳар PR-ро бо санҷиши воқеӣ push кун. Дар ҳамон PR вақте файли номбаршуда сохта шуд, ба он ссылкаи мустақим илова кун.

## Profile API

[Routes](backend/src/routes/users.js) → [Controller](backend/src/controllers/users.js) → [Service](backend/src/services/users.js).

- `GET /api/users/:id` — профилро бо ID мегирад. JWT лозим аст.
- `PUT /api/users/me` — `firstName`, `lastName`, `headline`, `location` ва `about`-и корбари воридшударо иваз мекунад. Фақат майдонҳои фиристодаро тағйир медиҳад. Сервер ID-ро аз JWT мегирад.
- Дар route-и recruiter аввал `requireAuth`, баъд `requireRole("recruiter")` гузор. [Middleware](backend/src/middleware/auth.js)
