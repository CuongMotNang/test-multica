# Xechung司机 — Backend

Node + TypeScript + Express + Prisma (PostgreSQL). Foundational increment: full data-model schema + **Auth & Account** service.

## Stack
- Express 4 (REST API)
- Prisma 5 (schema + migrations, PostgreSQL)
- JWT (jsonwebtoken) + bcryptjs for auth, RBAC by `AccountType`
- zod for request validation

## Setup
```bash
cd backend
npm install
cp .env.example .env          # set DATABASE_URL, JWT_SECRET
npm run prisma:generate
npm run prisma:migrate        # creates DB tables (needs a running Postgres)
npm run seed                  # seeds §25 params as PriceConfig (NOT hardcoded)
npm run dev                   # http://localhost:4000
```

## API (this increment)
- `GET  /api/health`
- `POST /api/auth/register` — `{ username, phone, password, confirmPassword, fullName?, accountType?(CTV|CUSTOMER_ZH), preferredLang? }`
- `POST /api/auth/login` — `{ usernameOrPhone, password }`
- `GET  /api/auth/me` — Bearer token

## Data model
See `prisma/schema.prisma` — Account, Order (+Destination/Route/PricingSnapshot/StatusHistory), Driver/Vehicle, ThuHo, Commission, WalletTx, Withdrawal, InvoiceRequest, PriceConfig/RoutePrice/KmRate, SupportConfig, Notification, CallCustomerLog, AuditLog.

Money is stored as **integer VND**. The §25 "cần chốt" parameters (km method, rounding, thu hộ limit, waiting fees, round-trip pricing, commission rate) live in `PriceConfig` — configurable, never hardcoded.

## Not in this increment
Booking/Pricing/Finance/Notification/Admin endpoints (structure is in the schema + architecture diagram; wired incrementally next).
