# Xechung司机 — Backend

Node + TypeScript + Express + Prisma (PostgreSQL). Foundational increment: full data-model schema + **Auth & Account** service. This increment adds **Booking & Trip** + **Pricing & Quote** APIs.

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
npm run seed                  # seeds §25 params as PriceConfig + mẫu RoutePrice/KmRate
npm run dev                   # http://localhost:4000
```

## API (this increment)
- `GET  /api/health`
- `POST /api/auth/register` — `{ username, phone, password, confirmPassword, fullName?, accountType?(CTV|CUSTOMER_ZH), preferredLang? }`
- `POST /api/auth/login` — `{ usernameOrPhone, password }`
- `GET  /api/auth/me` — Bearer token

### Booking & Trip
- `POST /api/orders` — tạo đơn. 4 dịch vụ (`DAT_XE|BAO_XE|XE_GHEP|GUI_HANG`), ≤3 điểm đến, đặt trước ≤7 ngày (`advance_booking_days`), sân bay → bắt buộc `flightCode`, bao xe 2 chiều → `waitHours` 1|2|4. Tự động tính giá/báo giá theo cấu hình.
- `GET  /api/orders` — danh sách đơn (của tài khoản; Admin xem tất cả). Filter: `?status=&service=&limit=`
- `GET  /api/orders/:id` — chi tiết (hành trình, giá, tài xế, lịch sử trạng thái)
- `POST /api/orders/:id/status` — chuyển trạng thái theo máy trạng thái (ghi `OrderStatusHistory`; người đặt chỉ hủy trước khi thực hiện, Admin đầy đủ)
- `POST /api/orders/:id/manual-price` — báo giá thủ công (Admin, `WAITING_QUOTE → QUOTED`, nguồn MANUAL)

### Pricing & Quote
- `POST /api/pricing/quote` — tính giá theo cấu hình (không tạo đơn). Ưu tiên: RoutePrice (tuyến cố định) → KmRate (khoảng km) → MANUAL (chờ báo giá).
- `GET  /api/pricing/config` — cấu hình giá hiện hành (rounding, phí chờ, phương pháp 2 chiều/km, loại xe tự động giá, số ngày đặt trước)

### Finance & Thu hộ
- `GET  /api/finance/thuho` — danh sách thu hộ (Admin: tất cả; CTV: đơn của mình). Filter: `?status=&limit=`
- `GET  /api/finance/thuho/:orderId` — chi tiết khoản thu hộ của đơn
- `POST /api/finance/thuho/:orderId/status` — Admin ghi nhận bước thu hộ theo máy trạng thái 7 trạng thái (§16.8): `NOT_COLLECTED → DRIVER_COLLECTED | PARTIALLY_COLLECTED → PENDING_RECONCILIATION → PENDING_CTV_PAYMENT → CTV_PAID` (+ `CANCELLED`); khi ghi nhận đã thu cần `amountCollected`
- `GET  /api/finance/wallet` — số dư ví CTV = tổng IN − tổng OUT
- `GET  /api/finance/wallet/txs` — lịch sử giao dịch ví
- `POST /api/finance/withdrawals` — CTV tạo yêu cầu rút tiền QR (`PENDING`; kiểm tra số dư)
- `GET  /api/finance/withdrawals` — danh sách rút tiền (Admin: tất cả; CTV: của mình). Filter: `?status=&limit=`
- `POST /api/finance/withdrawals/:id/pay` — Admin duyệt → `PAID` (ghi WalletTx OUT)
- `POST /api/finance/withdrawals/:id/reject` — Admin từ chối → `REJECTED`
- `PUT  /api/finance/orders/:orderId/invoice` — khách hóa đơn: ghi/đổi `InvoiceRequest` (§11)
- `GET  /api/finance/orders/:orderId/invoice` — xem `InvoiceRequest` của đơn

Hoa hồng CTV ghi tự động khi admin chuyển đơn → `COMPLETED` (§14): base = giá chuyến + phí chờ (+`extraFee` nếu `commission_on_extra_fee`), rate từ `commission_rate_bps` trong PriceConfig (mặc định 1000bps = 10%), tạo `Commission` + `WalletTx` IN (idempotent).

## Quy tắc giá (từ PriceConfig/RoutePrice/KmRate — không hardcode)
- Thứ tự ưu tiên §9.1: tuyến cố định → khoảng km → báo giá thủ công.
- Chỉ 5/7 chỗ (`auto_priced_vehicle_types`) tự động tính giá; các loại xe khác → `WAITING_QUOTE`.
- Giá 2 chiều: `round_trip_pricing` = `SUM` (đi+về+chờ) hoặc `PACKAGE` (giá gói tuyến theo `waitHours`).
- Phí chờ 1/2/4h từ `waiting_fee` (h1/h2/h4).
- Làm tròn theo `rounding_unit` + `rounding_mode` (NEAREST|UP).
- Km: `km_method` = `TIERED` (lũy tiến) hoặc `LAST_TIER` (theo mức cuối).

## Data model
See `prisma/schema.prisma` — Account, Order (+Destination/Route/PricingSnapshot/StatusHistory), Driver/Vehicle, ThuHo, Commission, WalletTx, Withdrawal, InvoiceRequest, PriceConfig/RoutePrice/KmRate, SupportConfig, Notification, CallCustomerLog, AuditLog.

Money is stored as **integer VND**. The §25 "cần chốt" parameters (km method, rounding, thu hộ limit, waiting fees, round-trip pricing, commission rate) live in `PriceConfig` — configurable, never hardcoded.

## Not in this increment
Notification push, Admin module (tách riêng).
