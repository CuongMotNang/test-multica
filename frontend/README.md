# Xechung 司机 — Frontend

Frontend cho nền tảng đặt xe Xechung (khách quốc tế việt chung). Gồm 2 app trong 1 SPA:

| App | Route | Ngôn ngữ | Trạng thái API |
| --- | --- | --- | --- |
| App khách 中文 | `/zh` | 中文 | **Đã nối backend thật** (increment này) |
| App CTV | `/ctv` | Tiếng Việt | Nối backend thật (login/đơn/đặt hộ); Ví & hoa hồng = demo, chờ Finance API |

Design system: design tokens (Tailwind) + `PhoneShell` (khung điện thoại) từ PR #1.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173 (proxy /api → http://localhost:4000)
npm run build      # tsc --noEmit && vite build
```

## Nối FE↔BE (App khách 中文)

App 中文 gọi API backend thật qua service layer dùng chung:

- **`src/lib/api.ts`** — fetch client (Auth/JWT + session, báo giá, tạo đơn, list/detail đơn).
  - Base URL: `VITE_API_BASE` (mặc định `/api` — Vite proxy → backend `localhost:4000`).
  - Token lưu `localStorage` (`xechung_token`); 401 tự xoá session → về màn đăng nhập.
  - Lỗi thống nhất qua `ApiError` / `errorMessage(e)`; màn hình có trạng thái loading + retry.
- **`src/lib/types.ts`** — wire types + view models, đồng bộ enum với backend (`OrderStatus`, `VehicleType`, `CustomerType`…).
- **`src/lib/mockImpl.ts`** — mock demo (cùng interface `ApiClient`), dùng khi `VITE_API_MODE=mock` (dev không có backend).

```bash
# Mặc định (real) — cần backend chạy:
VITE_API_MODE=real npm run dev
# Demo không cần backend:
VITE_API_MODE=mock npm run dev
```

Cấu hình tham khảo: `.env.example`.

### Luồng đã nối (App 中文)

- **Đăng nhập / đăng ký**: `POST /api/auth/login`, `POST /api/auth/register` (accountType `CUSTOMER_ZH`) → lưu JWT + account, auto-login sau đăng ký.
- **Đặt xe 5 bước**: bước xác nhận gọi `POST /api/pricing/quote` (xe 5/7 chỗ auto-price; còn lại hiện "需报价" = `WAITING_QUOTE`); nút xác nhận gọi `POST /api/orders` (destinations: điểm đón seq 0 + `isAirport`/`flightCode` cho sân bay; `scheduledAt` ISO / `pickupSoonMin`; `waitHours` chuyến 2 chiều).
- **Trang chủ**: hiển thị tài khoản + danh sách đơn thật `GET /api/orders`.

## Cấu trúc

```
src/
  lib/            api.ts (fetch thật + facade), types.ts, mockImpl.ts (demo)
  components/     PhoneShell.tsx
  zh/             App khách 中文 (Login/Register/Home/BookingFlow 5 bước)
  vi/             App CTV (nối backend thật; Ví/hoa hồng demo — chờ Finance API)
```
