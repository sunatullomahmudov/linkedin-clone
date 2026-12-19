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
- Company follow and application notifications use the existing JSON helpers. Company follow now uses Dev 1 shared /api/follow/company/:id. The integrated team branch uses Dev 2's createNotification helper for application and status notifications.

### Integration checks

1. Install dependencies (`npm ci` in both folders), configure backend `.env` per README, and run `npm run dev` in each folder.
2. Register a recruiter and a user, sign in, create a company and a vacancy as recruiter. As user, filter/save the vacancy, upload a PDF, submit one application. Confirm duplicate apply is rejected and recruiter can change its status. Confirm unauthorized CV access is rejected.
3. Establish an accepted connection between two test users. Open Messaging in separate signed-in browser sessions; check message delivery, history after refresh, read/unread, typing and online/offline. Check unauthorized recipients and invalid/missing JWT are rejected.
4. In frontend run `npm run lint` and `npm run build`.

The final integration baseline is the team commit b0aabc1 (both sunatullo and daler). Dev 1 and Dev 2 PRs must be reviewed through the team's agreed GitHub process; this is not a merge to main.

### Dev 3 UI and demo
- The Stitch 2026 light design is applied to Jobs, Job Details, My Jobs, Easy Apply, Company Overview and Messaging. The Company banner is taken from the team's Stitch export. Jobs layouts are based on the available previews; unsupported mockup features (salary, job alerts, group chat, etc.) are not fabricated.
- UI uses actual API records, local SVG icons, responsive layout, scoped light/dark preference, loading skeletons and action toasts.
- Search: GET /api/jobs?q=developer&location=Dushanbe&type=remote&level=junior (any filters optional).
- Company follow: GET or POST /api/follow/company/:id (Dev 1 shared endpoint).
- To create demo records locally, stop the backend first and run `npm run seed:dev3` from backend. It is idempotent and does not reset existing data. Demo accounts: demo.user1 through demo.user6 and demo.recruiter1 through demo.recruiter2, all @example.invalid; default local-only password LocalDemo2026! (override DEMO_PASSWORD before seeding). User1 and User2 are pre-connected. User1 and Recruiter1 are pre-connected. Do not deploy these demo credentials publicly.
- Dev 2's seed adds 15 posts via npm run seed:dev2 after seed:dev3. The integrated branch includes shared notification and navigation code; Dev 3 does not rewrite it.

### Frontend data flow
- `frontend/components/dev3/QueryProvider.tsx` is mounted inside the Dev 3 shell only. Other developers' layouts and authentication files remain unchanged.
- Career uses `useQuery` for jobs, companies, saved jobs and applications. Mutations invalidate the career query scope after successful writes. The save-job mutation calls the Dev 3 Server Action in `frontend/components/dev3/actions.ts`, forwarding the existing JWT to Express for verification. CV upload/download stay direct authenticated REST requests.
- Messaging uses TanStack Query for conversation lists/history. Socket.IO handles sends, typing, presence and read receipts; socket events invalidate matching queries.
- After pulling, run `npm ci` from frontend. Dev 1 and Dev 2 feature components are unchanged. The integrated header links to Jobs and Messaging after login.


## Final Dev 3 verification

Install the packages in both directories first. From the repository root run:

```bash
node backend/scripts/test-dev3.mjs
```

The script starts Express on a temporary local port with a random test JWT secret and a separate temporary database. It uses the existing frontend socket.io-client dependency; it does not send messages from or alter your own accounts. It shuts down the server and removes the temporary test data. The test checks role and owner authorization, company CRUD/follow, job creation/edit/close/filter/save, changing a job to an owned company, PDF upload limits and CV access, duplicate application rejection, status updates and notification delivery (including no duplicate notification for unchanged status), accepted connections, JWT-authenticated realtime messaging, typing, presence, unread count, read receipt and history after reconnect.

### Dev 3 REST API reference

All routes below are prefixed with /api and require Authorization: Bearer JWT. The Express middleware verifies user identity and roles. IDs are strings. Errors use { message: string }.

| Method and path | Purpose / access |
|---|---|
| GET /companies/me | Recruiter's own companies |
| GET /companies/:id | Company overview, open jobs, follow state |
| POST /companies | Recruiter creates company: name, industry, size, location, about, website, logoUrl |
| PUT /companies/:id | Owning recruiter edits company |
| GET /follow/company/:id | Follow state (shared Dev 1 endpoint) |
| POST /follow/company/:id | Toggle follow (shared Dev 1/2 integration) |
| GET /jobs | Open jobs; optional q, type, level, location |
| GET /jobs/:id | Vacancy details |
| GET /jobs/saved | Saved jobs for signed-in user |
| GET /jobs/mine | Recruiter's own vacancies |
| POST /jobs | Recruiter creates vacancy: companyId, title, location, type, level, description, requirements[] |
| PUT /jobs/:id | Owning recruiter edits vacancy; new companyId must belong to recruiter |
| DELETE /jobs/:id | Owning recruiter closes vacancy |
| POST /jobs/:id/save | Toggle saved job |
| POST /upload/cv | Job seeker, multipart file (PDF max 5 MiB) |
| GET /upload/cv/:id | Applicant or recruiter of linked application downloads PDF |
| POST /jobs/:id/apply | Job seeker submits coverLetter and cvUrl from upload, once per vacancy |
| GET /applications/me | Job seeker's application history |
| GET /jobs/:id/applications | Owning recruiter lists applicants |
| PUT /applications/:id/status | Owning recruiter changes status (new, reviewed, interview, rejected) |
| GET /conversations | Accepted peers, last message, online flag and unread count |
| GET /conversations/:userId/messages | History of an accepted connection |
| GET /notifications | Shared Dev 2 notification list and unread count |

### Socket.IO events

Authenticate with handshake auth.token containing the JWT. The server chooses the user's private room; clients cannot choose a sender identity. Accepted connections are enforced for message and typing events. Privileged client events receive an acknowledgement { ok: true, data } or { ok: false, message }.

| Direction | Event | Payload |
|---|---|---|
| Client → server | message:send | { to, text } |
| Server → both peers | message:new | Message: id, senderId, receiverId, text, read, createdAt |
| Client → server | typing:start / typing:stop | { to } |
| Server → recipient | typing:start / typing:stop | { from } |
| Client → server | message:read | { conversationWith } |
| Server → both peers | message:read | { readerId, conversationWith } |
| Server → accepted peers | user:online / user:offline | { userId } |
| Server → notification recipient | notification:new | Notification object from Dev 2 helper |

### Demo (8–10 minutes)

1. Start both servers using README. Stop backend before seeding, then seed:dev3 and seed:dev2 from backend and restart.
2. Open a regular browser and a separate private/incognito session. Sign in as the demo recruiter and demo user; use the local-only demo credentials above.
3. Recruiter: create company, post vacancy, edit title. User: filter by location/type/level, save vacancy, follow company.
4. User: complete Easy Apply with a small demo PDF and cover letter. Recruiter: open notifications, review application, download PDF, change status. User: open notifications and My Applications to confirm status.
5. Two pre-connected demo accounts: send a message, show typing and unread/read, reload and confirm persisted chat history.
6. Show responsive pages and dark mode. Jobs source export was not included in the downloaded Stitch archive; current layout follows the available previews. Exact pixel-level comparison of every screen and a post-integration browser responsive pass remain manual visual review.
