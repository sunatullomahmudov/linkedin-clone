# Dev 3 — Companies, Jobs, Messaging

[ТЗ](TZ.md) · [Git ва запуск](README.md#git-барои-се-нафар)

1. **Socket — `feature/socket-setup`.** Аз [сервер](backend/src/server.js) сар кун. Дар [backend/src](backend/src) [socket.js](backend/src/socket.js) соз. JWT-и handshake-ро санҷ ва user-ро ба room-и худаш пайваст кун. Сипас frontend client дар [frontend/lib/socket.ts](frontend/lib/socket.ts). Пайвастшавии дуруст ва рад шудани токени хаторо санҷ. PR → review → merge.
2. **Companies ва Jobs.** Дар [frontend/app](frontend/app) `companies/[id]/page.tsx`, `jobs/page.tsx`, `jobs/[id]/page.tsx` ва `jobs/new/page.tsx` соз. Дар [backend/src](backend/src) `routes/companies.js` ва `routes/jobs.js` соз. Recruiter company ва вакансия месозад, вакансияи худаша edit/close мекунад. User company-ро follow мекунад ва вакансҳоро filter/save мекунад.
3. **Apply — `feature/applications`.** Cover letter ва CV-и PDF то 5 MB. Apply-и дуюм бояд рад шавад. Recruiter откликҳои вакансияи худаша мебинад ва статусро иваз мекунад. User статусро дар рӯйхати откликҳои худаш мебинад. Барои ҳар ду огоҳӣ helper-и Dev 2-ро истифода бар.
4. **Messaging — `feature/messaging`.** Дар [frontend/app](frontend/app) `messages/page.tsx` ва дар [backend/src](backend/src) `routes/conversations.js` соз. Таърих аз REST, фиристодан аз Socket.IO. Backend пеш аз сабт connection-и қабулшударо месанҷад. Typing, online/offline, unread ва read. Дар ду сессияи ҷудо санҷ: паём бе refresh расад ва баъди reload дар таърих бимонад.
5. Ҳар қисмро бо натиҷаи санҷиш push кун ва PR кушо. Ссылкаи мустақимро баъди сохтани файл ба ҳамин дастур илова кун.

