# Xechung司机 — Frontend

Vite + React + TypeScript + Tailwind. Hai app di động trong repo:

- **App khách 中文** (`/zh`) — đặt xe/bao xe/xe ghép/gửi hàng, luồng 5 bước (increment 1).
- **App CTV tiếng Việt** (`/ctv`) — cộng tác viên: đặt đơn hộ, thu hộ, ví/hoa hồng (increment này).

Cả hai hiển thị trong khung điện thoại (`PhoneShell`) để review trên desktop.

## Stack
- Vite 5 + React 18 + TypeScript
- Tailwind CSS 3 (design tokens as CSS variables → Tailwind theme)
- react-router-dom

## Setup
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173  (proxy /api → http://localhost:4000)
npm run build      # tsc --noEmit && vite build
```

## Design tokens
`src/index.css` `:root` — surfaces trắng, mực gần đen, primary indigo `#4f46e5`, accent gold `#f0b429`, và bộ **màu trạng thái đơn** (pending/accepted/assigned/on-the-way/arrived/in-progress/completed/cancelled). Fonts: Be Vietnam Pro (display), Manrope (body), Noto Sans SC (中文), JetBrains Mono. Tailwind ánh xạ token trong `tailwind.config.js`.

## App khách 中文
- `/zh/login` — 登录
- `/zh` — 首页 (dịch vụ, 立即订车). Ghi rõ: KHÔNG có 代收款/佣金.
- `/zh/booking` — **5 bước**: ① 服务与车型 → ② 地点与路线 (tối đa 3 điểm, bản đồ placeholder) → ③ 时间与行程 (单程/往返 1/2/4h, 0-15/0-30/预约) → ④ 乘车人 (航班号 khi là sân bay) → ⑤ 确认 (5/7座 auto giá; xe khác → 等待调度报价 `WAITING_QUOTE`).

## App CTV tiếng Việt (increment này)
Mã nằm trong `src/vi/`; dữ liệu demo qua service layer `src/vi/mockApi.ts` (khi backend sẵn sàng, thay thân hàm bằng `fetch("/api/...")`). Enum trạng thái đồng bộ backend: `OrderStatus` (PENDING/ACCEPTED/DRIVER_ASSIGNED/DRIVER_ON_THE_WAY/DRIVER_ARRIVED/IN_PROGRESS/COMPLETED/CANCELLED), `CustomerType` (NORMAL/INVOICE), `ThuHoStatus` (NOT_COLLECTED→…→CTV_PAID).

- `/ctv/login` — Đăng nhập CTV.
- `/ctv/app` — **Danh sách đơn** (bộ lọc theo trạng thái, thẻ đơn kèm giá + trạng thái thu hộ, FAB "Đặt đơn hộ"), thanh tab: Đơn · Đặt hộ · Ví · Cá nhân.
- `/ctv/app/orders/:id` — **Chi tiết chuyến**: timeline trạng thái, lộ trình (1 chiều/2 chiều, chờ 1/2/4h, hẹn giờ, chuyến bay), hành khách/tài xế + gọi điện, loại khách + thông tin hóa đơn, giá cước, **thẻ thu hộ** (số tiền khai báo + chuỗi trạng thái thu hộ — thông tin, CTV không thu trên app).
- `/ctv/app/new` — **Đặt đơn hộ** cho khách: dịch vụ, xe, tối đa 3 điểm, loại chuyến + thời gian chờ, **hẹn giờ chặn quá khứ/quá 7 ngày** (§23), hành khách (hiện ô mã chuyến bay khi tuyến sân bay), **loại khách Khách thường/Khách hóa đơn + form hóa đơn** (§5.3/§11), **ô tiền thu hộ khai báo** (§5.3).
- `/ctv/app/wallet` — **Ví & hoa hồng**: số dư, hoa hồng chờ duyệt, lịch sử giao dịch (dữ liệu mẫu — hoa hồng do backend ghi nhận).
- `/ctv/app/profile` — Cá nhân (menu, đăng xuất).

**Nghiệp vụ thu hộ (§10/§16.8):** CTV chỉ *khai báo* số tiền thu hộ lúc tạo đơn (`thuHoAmount`); tài xế thu tiền, admin đối soát/hoàn thành; client KHÔNG tự "thu" và KHÔNG tự set đơn COMPLETED; hoa hồng do backend quyết thời điểm ghi nhận.

## Not in this increment
Bản đồ Google Places/Directions thật, gọi API backend thật (đăng nhập/đặt đơn/thu hộ), rút tiền ví, web admin/điều phối.
