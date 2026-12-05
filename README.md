# Mafqoud — Campus Lost & Found

CSC443 Web Programming · Fall 2026 · Team BMW-G · Topic 06

Mafqoud is the campus notice board for lost and found items. Phase 2 preserves the React/Vite and Tailwind design from Phase 1 and connects it to a Node.js/Express REST API and MongoDB using Mongoose.

## Team and work distribution

The first four frontend columns are the original Phase 1 assignments. The Phase 2 backend column is a **proposed distribution for the team to review, understand, adapt and commit individually**; it is not a claim about work already committed by any member.

| Member | Student ID (as available) | Phase 1 surfaces / Phase 2 frontend | Proposed Phase 2 backend files |
|---|---|---|---|
| Miguel Saade | — | Board, Browse: `src/pages/Board.jsx`, `Browse.jsx` | `server/app.js`, `index.js`, `middleware/errors.js`; README / deployment |
| George Fayyad | — | Notice detail, Matches: `src/pages/ItemDetail.jsx`, `Matches.jsx` | `server/services/rules.js`, `services/serialize.js` |
| Bashar Idris | 202305424 | Post notice, My notices: `src/pages/ReportNotice.jsx`, `MyNotices.jsx` | `server/models/Item.js`, `routes/items.js`, `seed.js`, `data/phase1.js` |
| Wassim Chalak | — | My claims, Auth: `src/pages/MyClaims.jsx`, `Auth.jsx` | `server/models/User.js`, `routes/auth.js`, `routes/claims.js`, `middleware/auth.js` |

Shared integration files: `src/App.jsx`, `src/api.js`, `src/components/NetworkState.jsx`, tests, config and lockfiles. Agree on actual responsibilities and update this table before submitting. Every member must commit their own reviewed changes from their own GitHub account; do not represent this proposed table as a completed contribution record.

## Project structure

- `src/`: existing React frontend, API client and pages.
- `server/`: Express server, database models, routes, middleware, rules and tests.
- `server/data/phase1.js`: original Phase 1 sample dataset, used only by the seed script.
- `render.yaml`: optional Render backend blueprint.
- `public/_redirects`: SPA deep-link fallback for hosting platforms that support it.
- `.env.example` and `server/.env.example`: configuration templates without credentials.

## Local setup

Prerequisites: Node.js 22.12+ (Node 24 recommended), npm, and MongoDB Atlas or an accessible local MongoDB instance. Use a separate development database, not production data.

1. Install frontend dependencies in the project root: `npm ci`.
2. Install backend dependencies: `cd server`, then `npm ci`.
3. Copy `server/.env.example` to `server/.env`, filling in the variables described below. Generate a strong random secret (for example, using Node's crypto module).
4. In the server directory, optionally run `npm run seed` once to import Phase 1 notices. This uses upserts so repeated runs do not duplicate imported records. Demo accounts have synthetic email addresses such as `demo.miguel.saade@lau.edu` and the password chosen privately in SEED_PASSWORD. Do not seed shared demo passwords into a public production database.
5. Run `npm run dev` in the server directory.
6. Open a second terminal at the project root, copy `.env.example` to `.env` and set the frontend API URL. Run `npm run dev`.
7. Open the local Vite URL printed in the terminal. Check the API health endpoint at port 5000, path `/api/health`.
8. Build production frontend with `npm run build` from the root. The output is `dist/`.

Windows PowerShell uses `Copy-Item .env.example .env`; macOS/Linux use `cp .env.example .env`.

### Environment variables

| Location | Variable | Purpose |
|---|---|---|
| server | MONGODB_URI | MongoDB Atlas driver URI, including database name |
| server | JWT_SECRET | Private random signing secret, at least 32 characters |
| server | PORT | HTTP port; Render assigns this automatically |
| server | FRONTEND_ORIGINS | Comma-separated exact allowed frontend origins, no trailing slash |
| server | SEED_PASSWORD | Optional private demo password for seed import only |
| frontend | VITE_API_URL | API base URL including /api; public configuration |
| tests only | RUN_DB_TESTS | Set to 1 to enable real database integration test |
| tests only | TEST_MONGODB_URI | Optional test MongoDB connection string; tests create and remove a uniquely named database |

Never commit .env files. No JWT secret, database password, or real user password belongs in the frontend or repository.

## Database schema and relationships

**User** collection:
- _id: MongoDB ObjectId
- name: string, required
- email: string, unique, normalized lowercase, campus email
- phone: string, required
- passwordHash: bcrypt hash, excluded from normal queries
- createdAt, updatedAt: timestamps

**Item** collection:
- _id: MongoDB ObjectId
- reporter: ObjectId reference to User (one user to many items)
- kind: lost or found
- title, category, description, location: strings
- date: date the loss/finding happened
- photo: optional JPEG/PNG/WebP data URL, at most 1 MB source image
- status: open, matched, returned, expired
- claims: array of Claim subdocuments
- timestamps, __v (optimistic concurrency version), optional seedKey for imports

**Claim** subdocument:
- _id: ObjectId
- claimant: User reference (one user to many claims)
- parent Item: represented by embedding in the item
- proof: string
- status: pending, approved, rejected, withdrawn
- timestamps

Claim and item are stored in one document so approving a claim, rejecting competing pending claims and changing the item to matched can be saved atomically. Mongoose optimistic concurrency checks the document version; an overlapping stale operation fails with HTTP 409 instead of overwriting the first successful operation. A reporter cannot claim their own item. The claimant can edit/withdraw a pending claim; only the reporter can approve or reject it. Withdrawal is a soft delete to preserve history. Deleting the item deletes its embedded claims. Only open items accept claims. Returning or expiring an item closes remaining pending claims. Matched items may be returned but not reopened.

Photos stay in MongoDB, not Render's ephemeral filesystem. Reporter email and phone are not included in public notices; the authenticated owner can see their own contact, and the approved claimant can see it after approval. Pending/rejected/withdrawn claimants cannot receive it. Claim proofs are visible only to the reporter and the claim's author.

Matches are computed for the selected item by finding open opposite-kind items of the same normalized category, within seven days of the event date, in the same normalized campus area (known building names group floors/rooms, otherwise exact normalized location). Score is 4 for same/next day, 3 for two to three days, and 2 for four to seven days. Neither a match nor a claim automatically proves ownership. The score is an optional stretch feature; automatic 60-day expiry and proactive match notifications are not implemented.

## REST API

Base URL: configured VITE_API_URL, ending in `/api`.

All inputs are JSON, except GET/DELETE which need no body. Send `Authorization: Bearer <token>` for protected routes. Public endpoints accept an optional token to personalize private item details. An invalid or expired token yields 401; omission is permitted on public endpoints. Request bodies never determine ownership; the user from the validated JWT and stored reporter/claimant IDs do.

### Response shapes

- User: `{id,name,email,phone,initials}`
- Auth session: `{user,token}`
- Notice summary: `{id,kind,title,category,location,date,description,status,reporterId,authorName,createdAt,claimsCount}`
- Notice detail: summary plus `photo,claims`, and `contact` only for owner/approved claimant.
- Claim: `{id,claimantId,name,initials,proof,status,date}`
- Contact: `{name,email,phone}`
- Error: `{message}` as JSON.

### Endpoints

Every endpoint can also return 500 for an unexpected database/server failure. Malformed JSON produces 400 and oversize JSON 413. Optional or required invalid bearer tokens produce 401.

| Method and path | Token | Request | Successful response | Other expected statuses |
|---|---|---|---|---|
| GET /health | No | None | 200 database connected | 503 disconnected |
| POST /auth/register | No | name, email, phone, password | 201 session | 400 invalid fields, 409 duplicate email |
| POST /auth/login | No | email, password | 200 session | 400 missing/invalid fields, 401 wrong credentials |
| GET /auth/me | Required | None | 200 user | 401 missing/invalid token |
| GET /items | Optional | None | 200 array of summaries, newest first | 401 invalid token |
| GET /items/:id | Optional | Item ID | 200 detail | 400 malformed ID, 404 missing |
| GET /items/:id/matches | Optional | Item ID | 200 array of {item,score} sorted by score | 400, 404 |
| POST /items | Required | kind,title,category,description,location,date, optional photo | 201 detail | 400, 401 |
| PATCH /items/:id | Required | Any editable item field; optional status returned or expired | 200 detail | 400, 401, 403 non-owner, 404, 409 state/version conflict |
| DELETE /items/:id | Required | Item ID | 200 {message} | 400, 401, 403, 404, 409 |
| POST /items/:id/claims | Required | proof | 201 detail | 400, 401, 403 self-claim, 404, 409 closed/duplicate/concurrent |
| GET /items/:id/claims | Required | Item ID | 200 authorized claims only | 400, 401, 404 |
| GET /items/:id/claims/:claimId | Required | Both IDs | 200 claim | 400, 401, 403 private claim, 404 |
| PATCH /items/:id/claims/:claimId | Required | status approved/rejected by reporter; withdrawn by claimant; or proof by claimant | 200 detail | 400, 401, 403, 404, 409 |
| DELETE /items/:id/claims/:claimId | Required | Both IDs | 200 detail (soft withdrawal) | 400, 401, 403, 404, 409 |
| GET /claims/mine | Required | None | 200 claims with item summary and approved-only contact | 401 |

Item field constraints: kind lost/found; title ≤150 characters; category ≤60; location ≤150; description ≤3000; date YYYY-MM-DD and not future; optional photo data URL for JPEG/PNG/WebP. Authentication requires campus email, name, valid phone, and password of 8 or more characters (maximum 72 UTF-8 bytes). Proof is 1–2000 characters.

### Status codes

200 success; 201 created; 400 invalid input; 401 not authenticated; 403 authenticated but not authorized; 404 resource not found; 409 duplicate or conflicting state; 413 request too large; 500 unexpected error.

Example requests:

```bash
curl -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" -d '{"name":"Demo Student","email":"demo.student@lau.edu","phone":"12345678","password":"REPLACE_WITH_TEST_PASSWORD"}'
curl http://localhost:5000/api/items
curl -X POST http://localhost:5000/api/items -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"kind":"found","title":"Keys","category":"Keys","location":"Science block","description":"Found near the staircase","date":"2026-12-01"}'
curl -X POST http://localhost:5000/api/items/ITEM_ID/claims -H "Authorization: Bearer CLAIMANT_TOKEN" -H "Content-Type: application/json" -d '{"proof":"There is a green fob."}'
curl -X PATCH http://localhost:5000/api/items/ITEM_ID/claims/CLAIM_ID -H "Authorization: Bearer REPORTER_TOKEN" -H "Content-Type: application/json" -d '{"status":"approved"}'
```

## Deployment (team steps, not yet performed)

1. Create a MongoDB Atlas free cluster, a dedicated database user and appropriate network access for Render. Copy its connection URI into Render's private environment variables. Do not include the URI in source.
2. After teammates have reviewed and individually committed their contributions, connect the repository to a Render Web Service from the dashboard. Root Directory: server. Build Command: `npm ci`; Start Command: `npm start`. Configure MONGODB_URI, JWT_SECRET and FRONTEND_ORIGINS. Free plan. Alternatively use the supplied blueprint.
3. Verify `https://YOUR-RENDER-SERVICE/api/health` returns 200 and `/api/items` returns database data. Run seed privately against the chosen demo database if wanted.
4. Keep the Phase 1 frontend host. Set its build environment VITE_API_URL to the Render URL plus /api. Build command `npm ci && npm run build`, publish dir `dist`. Configure SPA fallback so direct /item/:id links serve index.html. Add the exact deployed frontend origin to FRONTEND_ORIGINS on Render, then redeploy.
5. Verify tokens, CORS, persistence after reload and every workflow in the checklist below. Wake Render shortly before the exam.
6. Give **nagibov** access to each repository. Before the deadline, the team sends the submission email with all members in CC, deployed frontend and API links, repository links and full names. No links are fabricated here.

## Tests and demonstration

- `npm run build` and `npm run lint` at the root.
- `cd server && npm test`: rule tests and HTTP middleware tests. Database-required integration is skipped unless RUN_DB_TESTS=1.
- On Windows PowerShell: `$env:RUN_DB_TESTS="1"; npm run test:db`. On Linux/macOS: `RUN_DB_TESTS=1 npm run test:db`. Test uses isolated MongoDB 7 via mongodb-memory-server or a separately supplied TEST_MONGODB_URI. It creates a random test database, removes it afterward, and never tests against existing records.
- Integration test covers real signup/login and hashing, duplicate registration, CRUD, owner checks, privacy, expired token, computed matches, concurrent approvals, closed-item rejection, withdrawal, deletion, photo storage, seed import/idempotence and persistence/re-fetch.
- Optional browser smoke test: start both local servers against an empty disposable database, then install Python Playwright (`pip install playwright` and `python -m playwright install chromium`) and run `python tests/browser_smoke.py`. This creates two test users and one notice. Do not run against a public or existing database.

**Five-minute demo**:
1. Open board, browse and filter real seeded data.
2. Register user A and post a found item with photo. Refresh to show persistence.
3. Register users B and C in separate browser sessions. Each claims A's item. Show that neither sees A's contact or the other's private proof.
4. Try to edit A's item using B's token through a direct API request; show 403. Try A claiming their own item; 403.
5. A approves B's claim. Show the item becomes matched, C's claim rejected, a second approval and new claims blocked with 409, only B sees contact.
6. A marks item returned. Refresh, show no new claims accepted. Create a matching open lost notice (same category, nearby location/date) and show computed possible matches. Show empty/error state when appropriate.

## Significant technical problems and decisions

- Phase 1 held state in React and had simulated session defaults. These were removed; the API is the source of truth and authenticated session is checked using /auth/me.
- In Phase 1 approval marked an item returned immediately. The specification requires matched first, then returned after handover. The API now enforces this distinction.
- Embedding claims enables atomic single-document updates; optimistic concurrency prevents two competing approvals.
- Private fields must not be leaked through list endpoints or claim views. Explicit projections/serializers implement access-specific responses.
- MongoDB 8 initially failed because of missing CPU metadata; MongoDB 7 also needed diagnostic collection disabled and Unix sockets disabled in this environment. The isolated MongoDB 7 integration test then passed. No Atlas or Render deployment has been performed in this local handoff.
- Verified locally: production frontend build, 9/9 backend tests (including real MongoDB), and a real Chromium → React → Express → MongoDB smoke flow covering registration, login, reporting, reload, claiming, approval, contact visibility, return, Mine pages and filtering. Lint reports React effect/purity warnings but no errors.
