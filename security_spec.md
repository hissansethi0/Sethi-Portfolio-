# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Singleton Portfolio Configuration**: `/portfolio/profile` and `/portfolio/settings` are publicly readable (`allow get`) for rendering the public portfolio, while mutations (`create`, `update`, `delete`) are strictly restricted to verified administrators (`isAdmin()`).
2. **Collection Items (`projects`, `skills`, `experience`, `education`)**: Publicly readable (`get`, `list`) for portfolio display; mutations (`create`, `update`, `delete`) are strictly restricted to verified administrators (`isAdmin()`) with strict key/type/size validation and ID regex checks.
3. **Visitor Messages PII Isolation (`/messages/{messageId}`)**: Public visitors can only `create` a message with `read == false`, server timestamp `createdAt == request.time`, bounded string lengths, and valid document IDs. `get`, `list`, `update`, and `delete` are strictly restricted to `isAdmin()` so visitor emails and messages are never exposed publicly.
4. **Admin Isolation (`/admins/{adminId}`)**: Only authenticated users matching `request.auth.uid == adminId` may `get` their own admin record; all client writes and `list` operations on `/admins` are denied.
5. **Default Deny**: Any unmatched path defaults to `allow read, write: if false;`.

## 2. The "Dirty Dozen" Attack Payloads (Must All Be Rejected with PERMISSION_DENIED)
1. **Unauthenticated Profile Tamper**: `update /portfolio/profile` with `{ avatarUrl: "https://evil.com/x.jpg" }` while `request.auth == null`.
2. **Unverified Email Admin Spoof**: `update /portfolio/profile` where `request.auth.token.email == "hissansethi0@gmail.com"` but `request.auth.token.email_verified == false`.
3. **Non-Admin Project Creation**: `create /projects/hacked-id` by signed-in non-admin user `other@example.com`.
4. **Shadow Field Injection on Profile**: Admin sends `{ ...validProfile, isSuperAdmin: true }` (must fail `keys().hasOnly(...)`).
5. **Shadow Field Injection on Message**: Visitor sends `{ ...validMessage, adminReply: "spoofed" }` on `create /messages/msg1`.
6. **Pre-Marked Read Message**: Visitor submits `create /messages/msg2` with `{ ...validMessage, read: true }`.
7. **Fake Timestamp on Message**: Visitor submits `create /messages/msg3` with client-forged `createdAt: "2020-01-01"`.
8. **Public Message Scraping (PII Leak)**: Non-admin or unauthenticated user executes `list /messages` or `get /messages/msg-1`.
9. **ID Poisoning Attack**: Admin or visitor attempts `create /messages/invalid..slash!!id` or >128 char ID (`isValidId` rejects).
10. **Oversized String Exhaustion (Denial of Wallet)**: Visitor submits `message` field with 10,000 characters (`size() <= 3000` rejects).
11. **Unbounded Array Injection**: Admin submits `Project` with `technologies` array exceeding 30 items (`size() <= 30` rejects).
12. **Self-Assigned Admin Escalation**: Signed-in non-admin executes `create /admins/$(uid)` with `{ email: "attacker@example.com", role: "admin" }`.
