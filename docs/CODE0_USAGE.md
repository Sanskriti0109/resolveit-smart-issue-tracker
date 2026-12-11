# Code0 Usage Log

Each entry records a task actually performed with Code0 (CodeZero VS Code extension).

## Activity 1: Project understanding and architecture

| Field | Details |
|---|---|
| Activity | Asked Code0 to inspect the initial project structure, explain each client/server folder, and suggest missing pieces for a maintainable MERN app. Told it not to change files. |
| Development stage | Project setup (Phase 1) |
| Code0 assistance | Produced a folder-by-folder explanation and a list of suggested additions. Made no file changes (confirmed in its reply and by checking git status). |
| Independent verification | Compared its output with the actual folders in VS Code Explorer. Found that its "missing folders" were ones I had already created but which are empty, so it likely could not see them. Accepted the error-handling, DB-connection and testing suggestions. Rejected services/validations folders, Docker, CI and structured logging as overengineering for this project. |
| Final outcome | Architecture confirmed as suitable. Accepted suggestions are scheduled for Phases 2, 3, 7 and 8. Evidence: screenshots/code0-activity1.png |

Note: Code0 needed the GitHub Copilot CLI installed and signed in before it would respond. This was fixed by installing Copilot CLI (v1.0.124).


## Activity 2: Backend API development (security review)

| Field | Details |
|---|---|
| Activity | Asked Code0 to review the issue controller, auth controller and auth middleware for security bugs, authorization gaps and error-handling problems. Told it not to change files. |
| Development stage | Backend (Phase 3) |
| Code0 assistance | Reported missing rate limiting on login/register, no startup validation of JWT_SECRET, account enumeration on register, no token revocation, Bearer header parsing strictness, and possible 413/500 handling issues. Confirmed the admin route protection and ownership checks were correctly applied. |
| Independent verification | Accepted: rate limiting on auth routes (express-rate-limit), startup check for MONGO_URI/JWT_SECRET, case-insensitive Bearer parsing, shorter JWT expiry (1d). Rejected: forged-JWT-with-bad-id (needs the signing secret), account lockout, structured logger, assignment race (no delete-user feature). Documented as limitations: register reveals duplicate emails (409 is required), no token revocation. Tested: 413 for oversized body, 429 after repeated failed logins, normal login and /auth/me still 200, and confirmed .env is not tracked by Git. |
| Final outcome | Four small code/config changes applied and tested. Evidence: screenshots/code0-activity2-1.png |

## Activity 3: MongoDB integration (schema review)

| Field | Details |
|---|---|
| Activity | Asked Code0 to review the User and Issue Mongoose schemas for design problems, missing validation and indexes. Told it not to change files. |
| Development stage | Database (Phase 2) |
| Code0 assistance | Produced a list of findings on validation, password handling, resolution-state consistency, referential integrity and indexes. Made no file changes. |
| Independent verification | Reviewed each finding against project requirements. Accepted: min lengths, password 8 chars, resolutionTime min 0, email max length. Rejected: separate Comments collection (spec requires embedded), explicit email index (would duplicate unique:true index), extra compound indexes (unnecessary at this scale), status-transition limits (reopening is required). Deferred to controller: duplicate-email handling, resolution-time lifecycle, assignedTo existence check. Re-ran scripts/testDb.js and checked the documents and hashed password in MongoDB Atlas. |
| Final outcome | Schemas updated with the accepted changes. Test script passes and data verified in Atlas. Evidence: screenshots/atlas-collections.png |


## Activity 4: React component development (component review)

| Field | Details |
|---|---|
| Activity | Asked Code0 to review IssueTable.jsx and SearchFilter.jsx for accessibility, responsiveness and reuse problems. Told it not to change files. |
| Development stage | Frontend (Phase 5) |
| Code0 assistance | Reviewed both components and their parent usage. Reported: no keyboard-focusable scroll region, no table caption, Clear button missing type="button", delete button focus ring, hidden columns on small screens, selects relying on aria-label, and limited reuse (hard-coded columns and filter fields). Made no file changes. |
| Independent verification | Accepted: type="button" on Clear, a focusable labelled scroll region, an explicit focus ring on delete. Rejected: visible select labels (aria-label is valid), table caption and live result announcements (polish), generic table/filter primitives (over-engineering). Not needed: aria-hidden on the search icon (Lucide sets it). Deferred: mobile card layout; instead verified in the browser's device mode that the table shows Issue, Priority and Status on phone width without side-scrolling. Ran npm run build in client and checked keyboard focus with the Tab key. |
| Final outcome | [APPLIED: three small accessibility fixes applied and verified. / NOT APPLIED: no code changes made; findings reviewed and documented.] Keep only the sentence that is true. Evidence: screenshots/code0-activity4.png |

