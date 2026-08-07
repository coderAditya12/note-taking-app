# 🔐 Secure Note-Sharing Application

A full-stack, production-grade application for creating notes with expiring, self-destructing, and password-protected share links.

Built with **Next.js**, **Hono.js**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Prisma ORM**, **PostgreSQL**, and **Zod**.

---

## 📌 Submission Deliverables & Links

- **Live Demo URL**: `https://your-app-demo.vercel.app` *(Replace with deployed URL)*
- **GitHub Repository**: `https://github.com/coderAditya12/note-taking-app`
- **Demo Video**: `https://loom.com/share/your-demo-video-id` *(Replace with Loom/YouTube link)*
- **Test Credentials**:
  - **Email**: `testuser@example.com`
  - **Password**: `Password123!`

---

## 🌟 Local Development Services

- **Frontend Application**: `http://localhost:3001` (Next.js App Router + shadcn/ui)
- **Backend REST API**: `http://localhost:4000` (Hono.js Node.js Server)
- **Automated Test Suite**: Automated integration test suite (`bash test-api.sh` in `/backend`)

---

## ✨ Core Features

- **🔐 User Authentication**:
  - Email & password registration with `bcryptjs` hashing.
  - Session authentication via `HttpOnly`, `SameSite=Lax` JWT cookies.
  - Session verification (`/auth/me`) and secure logout.

- **📝 Notes Management**:
  - Full CRUD operations with multi-tenant data isolation.
  - **Cursor-based Pagination** (`GET /notes/all?limit=6&cursor=<id>`).
  - Strict input sanitization with Zod (`.trim()`, title max 200, content max 50,000 chars).

- **🔗 Secure Share Link Engine**:
  - **Share Types**:
    - `ONE_TIME`: Self-destructs after the first successful view/unlock.
    - `TIME_BASED`: Remains accessible until the selected expiration timestamp.
  - **Access Types**:
    - `PUBLIC`: Accessible directly without credentials.
    - `PASSWORD`: Locked behind an 8-character cryptographically secure access key (`crypto.randomInt()`) hashed with `bcrypt`.
  - **Manual Revocation**: Note owners can instantly force-revoke links at any time (`DELETE /share/:token/revoke`).
  - **Atomic View Counter**: Accurately tracks successful views while ignoring invalid password attempts or expired access.

- **🛡️ Security & Rate Limiting**:
  - Multi-tiered rate limiters (`globalLimiter` 100/min, `authLimiter` 15/min, `unlockLimiter` 5/min).
  - Proxy-aware IP extraction (`X-Forwarded-For`, `X-Real-IP`).
  - Zero sensitive log leaks (no plain passwords or JWTs logged).

---

## 🏗️ Project Architecture & Tech Stack

```
vectorless_rag/
├── backend/            # Hono.js RESTful API & Prisma ORM
│   ├── prisma/         # PostgreSQL Schema definition
│   ├── src/
│   │   ├── controllers/# Business logic & HTTP handlers
│   │   ├── middleware/ # Multi-tiered rate limiters & Auth checks
│   │   ├── models/     # Prisma database queries (Cursor pagination)
│   │   └── routes/     # Route definitions
│   └── test-api.sh     # 91 automated end-to-end integration tests
│
└── client/             # Next.js 16 (App Router) Frontend
    ├── src/
    │   ├── app/        # Pages: /login, /register, /notes/new, /notes/[id], /share/[token]
    │   ├── components/ # Reusable UI components (Navbar, Glass Panels)
    │   ├── context/    # AuthContext provider
    │   └── lib/        # API fetch wrapper with HttpOnly cookie support
```

---

## ⚡ Quick Setup Instructions

### 1. Prerequisites
- **Node.js**: `v18.x` or higher
- **PostgreSQL**: PostgreSQL database instance (or Neon Serverless DB)

### 2. Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Configure environment variables in backend/.env
# DATABASE_URL="postgresql://user:pass@host/dbname?sslmode=require"
# JWT_SECRET="your-super-secret-jwt-key"
# PORT=4000

# Push database schema & generate Prisma client
npx prisma db push
npx prisma generate

# Start backend development server (Port 4000)
npm run dev
```

### 3. Frontend Setup
```bash
cd client

# Install dependencies
npm install

# Start Next.js development server (Port 3001)
npm run dev -- -p 3001
```

Access the application in your browser at `http://localhost:3001`.

---

## 📄 Database Schema (Prisma)

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  notes     Note[]
}

model Note {
  id         String      @id @default(cuid())
  title      String
  content    String
  userId     String
  user       User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt  DateTime    @default(now())
  updatedAt  DateTime    @updatedAt
  shareLinks ShareLink[]
}

enum ShareType {
  ONE_TIME
  TIME_BASED
}

enum AccessType {
  PUBLIC
  PASSWORD
}

model ShareLink {
  id           String     @id @default(cuid())
  noteId       String
  note         Note       @relation(fields: [noteId], references: [id], onDelete: Cascade)
  token        String     @unique
  shareType    ShareType
  accessType   AccessType
  passwordHash String?
  expiresAt    DateTime?
  usedAt       DateTime?
  revokedAt    DateTime?
  viewCount    Int        @default(0)
  createdAt    DateTime   @default(now())
}
```

---

## 🔄 Core Flows & Logic Explanations

### 1. Share Link Generation Logic
- **Tokens**: Crypto-random hex tokens (`crypto.randomBytes(16)`).
- **Passwords**: 8-character uppercase alphanumeric keys (e.g. `AGLC-4UD6`). Passwords are immediately hashed via `bcrypt.hash(password, 10)` before storing. Plain passwords are returned **only once** upon link creation response.

### 2. Expiry & Invalidation Logic
- **`ONE_TIME` Links**: Checked upon request. If `usedAt !== null`, access is rejected with `410 Gone`.
- **`TIME_BASED` Links**: Evaluated dynamically (`expiresAt < new Date()`). If expired, access is rejected with `410 Gone`.
- **Revoked Links**: Checked against `revokedAt !== null`. If revoked, access is rejected with `410 Gone`.

### 3. View Count Logic
- **Public View**: Count incremented on successful `GET /share/:token`.
- **Password View**: Count incremented **only** on successful `POST /share/:token/unlock` with valid password key.
- **Failed Access**: Invalid passwords, expired links, or revoked links do **NOT** increment `viewCount`.

---

## 🧠 Architectural & Security Technical Answers

### Q1: How do you prevent two users from using a one-time link at the same time?
We execute an **atomic atomic update-and-select query** in Prisma within a database transaction:
```typescript
const updatedLink = await prisma.shareLink.updateMany({
  where: {
    id: link.id,
    usedAt: null, // Guard condition: Must not have been used yet
  },
  data: {
    usedAt: new Date(),
    viewCount: { increment: 1 },
  },
});
```
If two requests arrive simultaneously, database row-level locking ensures only **one** transaction succeeds (`count === 1`). The second request finds `count === 0` and returns `410 Gone`.

### Q2: How do you update view count safely?
View counts are updated using Prisma’s atomic field operation: `{ viewCount: { increment: 1 } }`. This executes an in-place `UPDATE "ShareLink" SET "viewCount" = "viewCount" + 1` query inside PostgreSQL, avoiding read-modify-write race conditions.

### Q3: How would this work if 1 million people opened the link?
To scale to 1 million concurrent hits:
1. **Caching Layer**: Cache active public/time-based shared notes in **Redis**.
2. **Buffer View Increments**: Asynchronously buffer view counts in Redis counters (`INCRBY`) and flush to PostgreSQL in batches every 5–10 seconds.
3. **Database Read Replicas**: Direct read requests (`GET /share/:token`) to PostgreSQL read replicas.
4. **CDN Edge Caching**: Serve static note snapshots via Cloudflare Workers or Edge Middleware.

### Q4: How would you prevent brute-force attempts on password-protected links?
1. **Tiered Rate Limiter (`unlockLimiter`)**: Strictly limits `/share/:token/unlock` requests to **5 attempts per minute** per composite key (`token + client_IP`).
2. **Exponential Backoff & Delay**: Introduces artificial delays after failed password attempts to slow down automated dictionary attacks.
3. **High-Entropy Keys**: Dynamic access keys contain 8 random uppercase alphanumeric characters (giving $32^8 \approx 1.09 \times 10^{12}$ combinations).

---

## 🧪 Testing

To run the full 91-test automated end-to-end integration test suite:

```bash
cd backend
bash test-api.sh
```

---

## 📄 License

MIT License. Developed for MERN/PERN Stack Developer POC.
