# Dev 3 — Companies, Jobs, Messaging

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Socket — `feature/socket-setup`.** Аз [сервер](backend/src/server.js) сар кун. Дар [backend/src](backend/src) [socket.js](backend/src/socket.js) соз. JWT-и handshake-ро санҷ ва user-ро ба room-и худаш пайваст кун. Сипас frontend client дар [frontend/lib/socket.ts](frontend/lib/socket.ts). Пайвастшавии дуруст ва рад шудани токени хаторо санҷ. PR → review → merge.
2. **Companies ва Jobs.** Дар [frontend/app](frontend/app) `companies/[id]/page.tsx`, `jobs/page.tsx`, `jobs/[id]/page.tsx` ва `jobs/new/page.tsx` соз. Дар [backend/src](backend/src) `routes/companies.js` ва `routes/jobs.js` соз. Recruiter company ва вакансия месозад, вакансияи худаша edit/close мекунад. User company-ро follow мекунад ва вакансҳоро filter/save мекунад.
3. **Apply — `feature/applications`.** Cover letter ва CV-и PDF то 5 MB. Apply-и дуюм бояд рад шавад. Recruiter откликҳои вакансияи худаша мебинад ва статусро иваз мекунад. User статусро дар рӯйхати откликҳои худаш мебинад. Барои ҳар ду огоҳӣ helper-и Dev 2-ро истифода бар.
4. **Messaging — `feature/messaging`.** Дар [frontend/app](frontend/app) `messages/page.tsx` ва дар [backend/src](backend/src) `routes/conversations.js` соз. Таърих аз REST, фиристодан аз Socket.IO. Backend пеш аз сабт connection-и қабулшударо месанҷад. Typing, online/offline, unread ва read. Дар ду сессияи ҷудо санҷ: паём бе refresh расад ва баъди reload дар таърих бимонад.
5. Ҳар қисмро бо натиҷаи санҷиш push кун ва PR кушо. Ссылкаи мустақимро баъди сохтани файл ба ҳамин дастур илова кун.

## Dev 3 implementation / integration notes

- Socket setup: `backend/src/socket.js`, `frontend/lib/socket.ts` (JWT handshake, user rooms).
- Career API: `backend/src/routes/{companies,jobs,applications,cv,companyFollow}.js`, `backend/src/controllers/career.js`, `backend/src/services/career.js`.
- Chat API: `backend/src/routes/conversations.js`, `backend/src/controllers/conversations.js`, `backend/src/services/conversations.js`.
- UI: `frontend/app/{jobs,companies,messages}` and `frontend/components/dev3`.
- CV upload: `POST /api/upload/cv` as multipart field `file` (PDF, up to 5 MB). Download is authenticated and restricted to the applicant and the recruiter responsible for that application.
- Company follow and application notifications use the existing JSON helpers. Coordinate the company follow route and notification helper with Dev 1 / Dev 2 when their shared implementations are merged.

### Integration checks

1. Install dependencies (`npm ci` in both folders), configure backend `.env` per README, and run `npm run dev` in each folder.
2. Register a recruiter and a user, sign in, create a company and a vacancy as recruiter. As user, filter/save the vacancy, upload a PDF, submit one application. Confirm duplicate apply is rejected and recruiter can change its status. Confirm unauthorized CV access is rejected.
3. Establish an accepted connection between two test users. Open Messaging in separate signed-in browser sessions; check message delivery, history after refresh, read/unread, typing and online/offline. Check unauthorized recipients and invalid/missing JWT are rejected.
4. In frontend run `npm run lint` and `npm run build`.

Local integration testing used the cached Dev 1 branch, not a verified merge to origin/main. Merge Dev 1 through the team's approved PR before publishing the Dev 3 changes. Do not treat the integration branch as main.
