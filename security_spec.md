# Security Specification — GeoExplore Uttarakhand Firestore Rules

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId`, with `email_verified == true` for writes.
2. Listing `/users` is strictly forbidden to prevent user enumeration.
3. No PII (`email`, `phone`, `address`) is stored in `/users/{userId}`.
4. A `TripLog` at `/users/{userId}/trips/{tripId}` requires an existing parent `/users/{userId}` document (`exists(...)`), strictly binds `userId == request.auth.uid`, and locks `userId` and `createdAt` immutably.
5. Terminal state locking: once a `TripLog` reaches `status == 'completed'`, client updates are blocked.
6. All string fields enforce explicit `.size()` boundaries and regex checks on IDs (`^[a-zA-Z0-9_\\-]+$`).
7. Server timestamps (`request.time`) are mandatory for `createdAt` on creation and `updatedAt` on creation/update.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/user_1`.
2. Authenticated user `user_2` attempting `get` on `/users/user_1`.
3. Authenticated user attempting `list` on `/users`.
4. Shadow field injection (`isAdmin: true`) on `/users/user_1` create.
5. Spoofed `uid` (`uid: "other_user"`) inside `/users/user_1`.
6. Unverified email user (`email_verified: false`) writing `/users/user_1`.
7. Client-forged `createdAt` timestamp not equal to `request.time`.
8. Oversized `displayName` (> 120 chars) or `savedPlaceIds` (> 50 items).
9. Creating a trip at `/users/user_1/trips/trip_1` without an existing parent `/users/user_1`.
10. Updating an already `completed` trip log.
11. Mutating immutable `createdAt` or `userId` during `TripLog` update.
12. Invalid `status` enum value (e.g., `status: "archived"`) or negative `distanceKm`.
