# Dev 3 — Companies, Jobs, Messaging

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Socket — `feature/socket-setup`.** Аз [сервер](backend/src/server.js) сар кун. Дар [backend/src](backend/src) [socket.js](backend/src/socket.js) соз. JWT-и handshake-ро санҷ ва user-ро ба room-и худаш пайваст кун. Сипас frontend client дар [frontend/lib/socket.ts](frontend/lib/socket.ts). Пайвастшавии дуруст ва рад шудани токени хаторо санҷ. PR → review → merge.
2. **Companies ва Jobs.** Дар [frontend/app](frontend/app) `companies/[id]/page.tsx`, `jobs/page.tsx`, `jobs/[id]/page.tsx` ва `jobs/new/page.tsx` соз. Дар [backend/src](backend/src) `routes/companies.js` ва `routes/jobs.js` соз. Recruiter company ва вакансия месозад, вакансияи худаша edit/close мекунад. User company-ро follow мекунад ва вакансҳоро filter/save мекунад.
3. **Apply — `feature/applications`.** Cover letter ва CV-и PDF то 5 MB. Apply-и дуюм бояд рад шавад. Recruiter откликҳои вакансияи худаша мебинад ва статусро иваз мекунад. User статусро дар рӯйхати откликҳои худаш мебинад. Барои ҳар ду огоҳӣ helper-и Dev 2-ро истифода бар.
4. **Messaging — `feature/messaging`.** Дар [frontend/app](frontend/app) `messages/page.tsx` ва дар [backend/src](backend/src) `routes/conversations.js` соз. Таърих аз REST, фиристодан аз Socket.IO. Backend пеш аз сабт connection-и қабулшударо месанҷад. Typing, online/offline, unread ва read. Дар ду сессияи ҷудо санҷ: паём бе refresh расад ва баъди reload дар таърих бимонад.
5. Ҳар қисмро бо натиҷаи санҷиш push кун ва PR кушо. Ссылкаи мустақимро баъди сохтани файл ба ҳамин дастур илова кун.

## Dev 3 implementation / integration notes

- Socket setup: `backend/src/socket.js`, `frontend/lib/socket.ts` (JWT handshake, user rooms).
- Career API: `backend/src/routes/{companies,jobs,applications,cv}.js`, `backend/src/controllers/career.js`, `backend/src/services/career.js`.
- Chat API: `backend/src/routes/conversations.js`, `backend/src/controllers/conversations.js`, `backend/src/services/conversations.js`.
- UI: `frontend/app/{jobs,companies,messages}` and `frontend/components/dev3`.
- CV upload: `POST /api/upload/cv` as multipart field `file` (PDF, up to 5 MB). Download is authenticated and restricted to the applicant and the recruiter responsible for that application.
- Company follow and application notifications use the existing JSON helpers. Company follow now uses Dev 1 shared /api/follow/company/:id. Coordinate the notification helper with Dev 2 when it is merged.

### Integration checks

1. Install dependencies (`npm ci` in both folders), configure backend `.env` per README, and run `npm run dev` in each folder.
2. Register a recruiter and a user, sign in, create a company and a vacancy as recruiter. As user, filter/save the vacancy, upload a PDF, submit one application. Confirm duplicate apply is rejected and recruiter can change its status. Confirm unauthorized CV access is rejected.
3. Establish an accepted connection between two test users. Open Messaging in separate signed-in browser sessions; check message delivery, history after refresh, read/unread, typing and online/offline. Check unauthorized recipients and invalid/missing JWT are rejected.
4. In frontend run `npm run lint` and `npm run build`.

Local integration testing used the cached Dev 1 branch, not a verified merge to origin/main. Merge Dev 1 through the team's approved PR before publishing the Dev 3 changes. Do not treat the integration branch as main.

### Dev 3 UI and demo
- The Stitch 2026 light design is applied to Jobs, Job Details, My Jobs, Easy Apply, Company Overview and Messaging. The Company banner is taken from the team's Stitch export. Jobs layouts are based on the available previews; unsupported mockup features (salary, job alerts, group chat, etc.) are not fabricated.
- UI uses actual API records, local SVG icons, responsive layout, scoped light/dark preference, loading skeletons and action toasts.
- Search: GET /api/jobs?q=developer&location=Dushanbe&type=remote&level=junior (any filters optional).
- Company follow: GET or POST /api/follow/company/:id (Dev 1 shared endpoint).
- To create demo records locally, stop the backend first and run `npm run seed:dev3` from backend. It is idempotent and does not reset existing data. Demo accounts: demo.user1 through demo.user6 and demo.recruiter1 through demo.recruiter2, all @example.invalid; default local-only password LocalDemo2026! (override DEMO_PASSWORD before seeding). User1 and User2 are pre-connected. User1 and Recruiter1 are pre-connected. Do not deploy these demo credentials publicly.
- Feed posts and the shared notification helper remain Dev 2 work. Shared global theme and navigation are coordinated with the team.

### Frontend data flow
- `frontend/components/dev3/QueryProvider.tsx` is mounted inside the Dev 3 shell only. Other developers' layouts and authentication files remain unchanged.
- Career uses `useQuery` for jobs, companies, saved jobs and applications. Mutations invalidate the career query scope after successful writes. The save-job mutation calls the Dev 3 Server Action in `frontend/components/dev3/actions.ts`, forwarding the existing JWT to Express for verification. CV upload/download stay direct authenticated REST requests.
- Messaging uses TanStack Query for conversation lists/history. Socket.IO handles sends, typing, presence and read receipts; socket events invalidate matching queries.
- After pulling, run `npm ci` from frontend. Dev 1 and Dev 2 feature components are unchanged. Until the team integrates shared navigation, open /jobs or /messages directly after login.
