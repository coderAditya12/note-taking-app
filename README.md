# 🔐 Secure Note Sharing Backend API

A high-performance, production-grade RESTful API for secure note creation and granular link sharing built with **Hono.js**, **TypeScript**, **Prisma ORM**, **PostgreSQL**, and **Zod**.

---

## ✨ Features

- **🔐 Authentication & Session Security**:
  - Email/Password authentication using `bcryptjs` password hashing.
  - Session state managed via `HttpOnly`, `SameSite=Lax` JWT cookies.
  - Protected session verification (`/auth/me`) and secure logout (`/auth/logout`).

- **📝 Notes Management**:
  - Full CRUD capabilities (`Create`, `Read`, `Update`, `Delete`).
  - **Cursor-based Pagination** (`GET /notes/all?limit=10&cursor=<id>`).
  - Strict input sanitization and schema validation with Zod (`.trim()`, 200 char title limit, 50,000 char content limit).
  - Robust multi-tenant isolation ensuring users can only read or mutate their own notes.

- **🔗 Advanced Note Sharing Engine**:
  - **Share Types**: `ONE_TIME` (self-destructs after first access) or `TIME_BASED` (access until expiration timestamp).
  - **Access Types**: `PUBLIC` or `PASSWORD` protected (8-character access key hashed with `bcrypt`).
  - **Instant Revocation**: Owners can revoke share links at any time (`DELETE /share/:token/revoke`).
  - **Expiration Handling**: Expired or consumed links automatically respond with `410 Gone`.
  - **Atomic Counter**: Atomic `viewCount` increments and concurrent access protection.

- **🛡️ Multi-Layered Security & Rate Limiting**:
  - **Global Limiter**: 100 req/min per User ID or Client IP.
  - **Auth Limiter**: 15 req/min per IP on login and registration routes to block brute-force attacks.
  - **Unlock Limiter**: 5 req/min per link token + IP on password unlock endpoints.
  - Proxy-aware IP extraction supporting `X-Forwarded-For` and `X-Real-IP`.

---

## 🛠️ Tech Stack

- **Framework**: [Hono.js](https://hono.dev/) (Node.js engine)
- **Database**: PostgreSQL (Serverless via [Neon](https://neon.tech/))
- **ORM**: Prisma v7 (`@prisma/client` with `@prisma/adapter-pg`)
- **Validation**: [Zod](https://zod.dev/)
- **Rate Limiting**: `hono-rate-limiter`
- **Security**: `hono/jwt`, `hono/cookie`, `bcryptjs`
- **Testing**: Native Bash + `curl` 91-test automated suite (`test-api.sh`)

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js `v18.x` or higher
- PostgreSQL Database URL (or Neon Serverless instance)

### 2. Environment Configuration
Create a `.env` file in the root directory:

```env
PORT=3000
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
DIRECT_URL="postgresql://user:password@host/dbname?sslmode=require"
JWT_SECRET="your-super-secret-jwt-signing-key"
```

### 3. Installation
```bash
# Install dependencies
npm install

# Push database schema via Prisma
npx prisma db push

# Generate Prisma Client
npx prisma generate
```

### 4. Running the Application
```bash
# Start development server with auto-reload
npm run dev

# Build for production
npm run build

# Start compiled production server
npm start
```

The server will start running at `http://localhost:3000`.

---

## 📚 API Reference

### 🔐 Authentication (`/auth`)

| Method | Endpoint | Auth Required | Description |
|:---|:---|:---:|:---|
| `POST` | `/auth/register` | ❌ No | Register a new user (`name`, `email`, `password`) |
| `POST` | `/auth/login` | ❌ No | Authenticate user and issue HttpOnly JWT cookie |
| `POST` | `/auth/logout` | ❌ Yes | Clear authentication cookie |
| `GET` | `/auth/me` | ├─ Yes | Retrieve current logged-in user profile |

---

### 📝 Notes (`/notes`)

| Method | Endpoint | Auth Required | Description |
|:---|:---|:---:|:---|
| `POST` | `/notes/create` | 🔐 Yes | Create a note (`title`, `content`) |
| `GET` | `/notes/all` | 🔐 Yes | Fetch notes with cursor pagination (`?limit=10&cursor=<id>`) |
| `GET` | `/notes/:id` | 🔐 Yes | Fetch a single note by ID |
| `PATCH` | `/notes/:id` | 🔐 Yes | Update note title and/or content |
| `DELETE` | `/notes/:id` | 🔐 Yes | Delete note and cascade-delete associated share links |

---

### 🔗 Share Links (`/share`)

| Method | Endpoint | Auth Required | Description |
|:---|:---|:---:|:---|
| `POST` | `/share/create` | 🔐 Yes | Generate share link (`noteId`, `shareType`, `accessType`, `expiresAt`, `password`) |
| `GET` | `/share/:token` | ❌ No | View shared note content (or prompt for password) |
| `POST` | `/share/:token/unlock` | ❌ No | Submit password to unlock password-protected share link |
| `DELETE` | `/share/:token/revoke` | 🔐 Yes | Instantly revoke access to a share link |

---

## 🧪 Testing

The repository includes a comprehensive 91-test automated suite covering all endpoints, edge cases, rate-limit thresholds, and race conditions.

```bash
# Run the complete test suite
bash test-api.sh
```

---

## 📄 License

This project is licensed under the MIT License.
