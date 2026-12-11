# Testing

## 1. API testing with Postman

Postman collection: [`docs/postman/ResolveIt.postman_collection.json`](postman/ResolveIt.postman_collection.json)
Overview screenshot: ![Postman collection](../screenshots/api-postman-collection.png)

Base URL: `http://localhost:5000/api`

| # | Test case (Postman request) | Expected result | Actual result | Pass/Fail | Notes |
|---|---|---|---|---|---|
| 1 | Register User: valid name, email, password | 201, JWT token returned, no password in response | 201, token returned, no password field | Pass | |
| 2 | Register With Admin Role: body includes `"role":"admin"` | 201, role is still `user` | 201, role is `user` | Pass | Server never reads `role` from the request |
| 3 | Register Duplicate Email | 409 | 409 | Pass | Handled via MongoDB duplicate key error (11000) |
| 4 | Register Invalid Password: fewer than 8 characters | 400 with validation message | 400 | Pass | |
| 5 | Login User: correct credentials | 200 and token | 200, token returned | Pass | |
| 6 | Login Wrong Password | 401 "Invalid email or password" | 401 | Pass | Same message for wrong email or password |
| 7 | Get Current User (`/auth/me`) | 200 with a valid token | 200 | Pass | |
| 8 | Create Issue: valid data | 201, status `Open` | 201 | Pass | |
| 9 | Invalid priority (`"Urgent"`) | 400 | 400 | Pass | Enum validation |
| 10 | Invalid Issue ID (`/issues/abc`) | 400 | 400 | Pass | CastError handled centrally |
| 11 | Non-admin blocked from admin route | 403 | 403 | Pass | `adminOnly` middleware |
| 12 | Admin Login | 200 and token | 200 | Pass | Admin created by `npm run seed:admin` |
| 13 | Admin lists users | 200, no password fields | 200, no passwords | Pass | |
| 14 | Admin resolve issue: status `Resolved` | 200, `resolvedAt` and `resolutionTime` set | 200, both set | Pass | Duration stored in minutes |
| 15 | Issue stats (`/issues/stats`) | 200 with counts, charts data and recent issues | 200 | Pass | |

### Not yet manually tested

| Test case | Expected | Status |
|---|---|---|
| Second user requests another user's issue | 403 | Not run manually; to be covered by automated tests |
| Reopen a resolved issue (status `Open`) | `resolvedAt` and `resolutionTime` cleared | Not run manually; to be covered by automated tests |
| Comments: valid and empty | 201 / 400 | Not run manually; to be covered by automated tests |
| Delete issue as owner / non-owner | 200 / 403 | Not run manually; to be covered by automated tests |
| Unknown route and malformed JSON | 404 / 400 | Not run manually; to be covered by automated tests |


## 2. Automated tests (Vitest + Supertest)

Run with `cd server && npm test`. The suite uses a separate database (`resolveit_test`) on MongoDB Atlas and drops it afterwards, so real data is untouched.

**Result:** 1 test file, **43 tests passed** (run on 11 Dec 2026, about 15 s).

| Area | Tests | Covers |
|---|---|---|
| Authentication | 9 | Register, role escalation blocked, bcrypt hash stored, duplicate email 409, validation 400, login, wrong password vs unknown email, NoSQL injection, /auth/me |
| Issues: create and validation | 4 | Create, mass-assignment ignored, login required, missing title / short description / invalid priority |
| Issues: reading and access control | 6 | Populate reporter, invalid id 400, unknown id 404, other users get 403, list scoping, search/filter/pagination, regex escaping |
| Comments | 3 | Add with author name, empty comment 400, admin comment, ordering |
| Admin access | 7 | 403 for regular users on every admin endpoint, 401 without token, user list without passwords, assignment rules, priority and status validation |
| Resolution-time logic | 6 | In Progress leaves fields empty, resolve records duration, resolving again unchanged, edit blocked after resolve, reopen clears values, fresh duration after reopen |
| Analytics | 2 | Dashboard numbers match the database, user scope, empty state returns zeros |
| Edit and delete rules | 3 | Owner edit, owner delete, resolved issue only deletable by admin |
| General error handling | 3 | Health check, JSON 404, malformed JSON 400 and oversized body 413 |

Evidence: `screenshots/automated-tests-1.png`, `screenshots/automated-tests-2.png`
check it out
