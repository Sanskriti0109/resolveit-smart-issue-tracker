# ResolveIt: Interview Notes

## 30-second pitch
ResolveIt is a MERN issue tracker. Users report problems and follow their progress; admins assign, prioritise and resolve them. The standout feature is automatic resolution-time tracking: when an issue is resolved the server records the timestamp and calculates minutes taken, and the dashboard shows the average.

## How the pieces connect
React (Vite) → Axios (adds the JWT) → Express routes → `protect` / `adminOnly` middleware → controllers → Mongoose models → MongoDB Atlas. Errors from anywhere flow into one central error handler that returns clean JSON.

## Questions you may be asked

**Why JWT?** Stateless: the server does not store sessions. The token holds only the user id; the role is read fresh from the database on each request, so role changes apply immediately.

**Why bcrypt?** One-way, automatically salted and deliberately slow, which makes brute-forcing leaked hashes expensive. Hashing happens in a Mongoose `pre('save')` hook so it can't be forgotten.

**401 vs 403?** 401 = we don't know who you are (no or invalid token). 403 = we know you, but you're not allowed.

**How do you stop a user reading someone else's issue?** `getAccessibleIssue` in the controller checks creator, assignee or admin on every request. UI hiding is only cosmetic.

**How do you stop a user making themselves admin?** Registration only reads name, email and password. The first admin comes from a seed script.

**What is mass assignment and how did you prevent it?** Sending extra fields (e.g. `status`, `assignedTo`) hoping the server saves them. A `pick()` allow-list copies only permitted fields.

**How does the resolution-time logic work?** `issue.setStatus()` on the model: moving to Resolved sets `resolvedAt` and `resolutionTime = (resolvedAt − createdAt)` in minutes; moving to any other status clears both. Analytics average only resolved issues with a non-null duration.

**Why embedded comments?** Comments belong to one issue and are always read with it, so one query returns both. The trade-off is document growth for very long threads (documented limitation).

**What does `populate()` do?** Replaces stored ObjectIds (e.g. `createdBy`) with the referenced user's name/email, like a join.

**What is the aggregation for?** One `$facet` query returns totals, status counts, priority counts and the average resolution time in a single database round trip.

**How did you test?** Manual Postman requests (collection in `docs/postman`), plus a Vitest + Supertest suite on a separate test database covering auth, permissions, validation, resolution logic and analytics.

**What would you improve?** httpOnly-cookie auth with refresh tokens, email notifications, attachments, deployment with HTTPS, and a separate comments collection if threads grow.

**How did you use Code0?** See `docs/CODE0_USAGE.md`: five logged activities, each with what Code0 suggested, what I accepted or rejected, and how I verified it.
