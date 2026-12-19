# Postman - LinkedIn Clone

This collection covers the real Express REST routes for all three developers, including the additional community and settings features. It contains 96 request examples in 12 folders. Some routes have multiple examples (e.g. search, posts, follow, registration and uploads).

## Import and connect (local development)

1. From the repository root, open two terminals if testing the frontend too. For REST testing only the backend is necessary:

   ```bash
   cd backend
   npm ci
   npm run dev
   ```

   Create `backend/.env` from `.env.example` first if it is missing. Configure your own local JWT secret. Do not share it. The usual API address is `http://localhost:4000`.

2. Open Postman Desktop. Use **Import** (or **Use resources or import**) and select `postman/LinkedIn-Clone.postman_collection.json`.
3. Open the imported collection, then **Variables**. Confirm `baseUrl` is `http://localhost:4000` (without `/api` at the end).
4. Open **00 - Health / Health check** and click **Send**. Expect HTTP 200 and `{"status":"ok"}`.
5. In the collection's Variables tab, set local values for `userPassword` and `recruiterPassword`. Use your own test credentials; the exported collection intentionally contains no passwords or tokens.

### Two ways to authenticate

- **Fresh accounts (recommended for testing write requests):** set passwords of at least eight characters, then send **Register User** and **Register Recruiter**. The prerequest scripts generate unique test emails, and the response scripts save email, JWT, and ID.
- **Existing local demo accounts:** from the backend folder run `npm run seed:dev3` and optionally `npm run seed:dev2` first. Default emails are `demo.user1@example.invalid` and `demo.recruiter1@example.invalid`. If the seed password has not been customized, see `backend/scripts/seed-dev3.js` for the local demo password. Use **Login User** and **Login Recruiter**. For your own existing accounts change the email variables accordingly.

Login and registration automatically store `userToken`, `recruiterToken`, `userId`, and `recruiterId` as collection variables. Normal requests inherit User Bearer authentication; recruiter-specific requests use the recruiter token. Tokens expire after a day. Login is limited to five attempts per IP per minute, including successful attempts; wait if you receive HTTP 429.

Do not export/share the collection with local passwords or JWTs filled in. Do not run the entire collection against real user data: it contains test mutations, deletions, toggles and alternative actions.

## Example: Company -> Job -> Apply

Use fresh accounts and the following order. Select an actual local PDF in the file field of Upload CV (up to 5 MB).

| Step | Folder / Request | Result |
| --- | --- | --- |
| 1 | 01 - Auth / Register User and Register Recruiter | Two test accounts and tokens |
| 2 | 06 - Companies / Create company | Saves `companyId` |
| 3 | 07 - Jobs / Create job | Saves `jobId` |
| 4 | 07 - Jobs / List open jobs, Job details | User sees the vacancy |
| 5 | 08 - Applications and CV / Upload CV | Saves `cvUrl` and `cvId` |
| 6 | 08 - Applications and CV / Apply to job | Saves `applicationId` |
| 7 | 08 - Applications and CV / Job applications (Recruiter) | Recruiter sees candidates |
| 8 | 08 - Applications and CV / Change application status | Sets interview status |
| 9 | 08 - Applications and CV / My applications | User sees updated status |
| 10 | 10 - Notifications / User notifications | User receives status notification |

Do not close the job before the application steps. A duplicate application returns 409.

## Testing other modules

- **Profile:** Add experience / education / skill, then edit or delete the newly created entries. Select a JPG/PNG/WebP up to 2 MB for avatar or cover. Endorsement requires an accepted connection. The recruiter can endorse the User's newly added skill.
- **Network:** Send connection request, view outgoing/incoming requests, and Accept as Recruiter. Decline is an alternative, not a step after Accept. Seeded accounts may already be connected; use My accepted connections to find the ID. Remove connection only after chat tests.
- **Feed:** Create post saves `postId`. Then edit, react, comment, reply, repost and bookmark. Create poll saves poll/option IDs. Upload an image before Create image post. Join a group before posting to it. Delete post only after the other tests.
- **Notifications:** Trigger a notification first (e.g. recruiter comments on User's post or changes application status), then list and mark it read. User notifications captures the first notification ID.
- **Read requests:** Check Status, Body, and Test Results. HTTP 200 = OK, 201 = created, 204 = success with no response body. 400 = invalid request, 401 = missing/invalid token, 403 = permission denied, 404 = unknown resource, 409 = conflict/duplicate, 429 = rate limit.

The existing backend does not have a separate comment-deletion endpoint or an HTTP message-send endpoint. Repost, bookmarks and hashtags use the actual routes in this collection rather than invented URL aliases.

## Socket.IO (Messaging and real-time notifications)

The exported Postman v2.1 JSON collection contains **HTTP requests**, not Socket.IO requests. The following event reference completes the API documentation. Socket.IO uses a connection handshake with `auth: { token: JWT }`, not an HTTP Bearer header or an ordinary WebSocket JSON message. For a reliable local demo use two browser windows with accepted connections or the existing Socket.IO integration test. Postman Socket.IO requests are a separate protocol; its header/URL settings alone do not populate this server's required handshake auth payload.

Server: `http://localhost:4000`, default Socket.IO path `/socket.io/`. The server assigns user rooms from the verified JWT. Client events return an acknowledgment: `{ok:true,data:...}` or `{ok:false,message:"..."}`.

| Client emits | Payload |
| --- | --- |
| `message:send` | `{to:"recipient-user-id",text:"Hello"}`; optional `image` binary JPG/PNG/WebP up to 2 MB |
| `message:edit` | `{id:"message-id",text:"Updated text"}` |
| `message:delete` | `{id:"message-id"}` |
| `typing:start` | `{to:"recipient-user-id"}` |
| `typing:stop` | `{to:"recipient-user-id"}` |
| `message:read` | `{conversationWith:"peer-user-id"}` |

| Server emits | Payload |
| --- | --- |
| `message:new` | Message object |
| `message:edited` | Updated message object with `editedAt` |
| `message:deleted` | Deleted message object |
| `typing:start`, `typing:stop` | `{from:"sender-user-id"}` |
| `message:read` | `{readerId,conversationWith}` |
| `user:online`, `user:offline` | `{userId}` |
| `notification:new` | Notification object |

Use the **09 - Messaging (HTTP)** folder to retrieve conversations, chat history, and authenticated chat images. Send a photo first, then run Chat history to capture an image message ID. Only authorized conversation participants can access its image.

## Automated verification (from repository root)

Install both backend and frontend dependencies first. These scripts start separate temporary Express instances on free ports and exercise disposable JSON datasets, not the existing backend or personal accounts.

```bash
node postman/verify-collection.mjs
node backend/scripts/test-dev3.mjs
```

The verifier executes all 96 examples with valid test data, including selected test file fixtures; it checks collection scripts and response statuses. It is a Node.js verifier, not the Postman app/Collection Runner itself.
