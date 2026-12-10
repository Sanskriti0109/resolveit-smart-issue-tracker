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

## 2. Automated tests

_To be added in Phase 7._

## 3. Frontend and integration checks

_To be added in Phases 6–8._

## 4. Known limitations

_To be updated before submission._