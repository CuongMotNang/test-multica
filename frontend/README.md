# Xechung司机 — Frontend

Vite + React + TypeScript + Tailwind. Foundational increment: **design tokens** (from the Open Design "Xechung" mockup) + **App khách 中文** với **luồng đặt xe 5 bước**.

## Stack
- Vite 5 + React 18 + TypeScript
- Tailwind CSS 3 (design tokens as CSS variables → Tailwind theme)
- react-router-dom

## Setup
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173  (proxy /api → http://localhost:4000)
npm run build      # tsc -b && vite build
```

## Design tokens
`src/index.css` `:root` — surfaces trắng, mực gần đen, primary indigo `#4f46e5`, accent gold `#f0b429`, và bộ **màu trạng thái đơn** (pending/accepted/assigned/on-the-way/arrived/in-progress/completed/cancelled). Fonts: Be Vietnam Pro (display), Manrope (body), Noto Sans SC (中文), JetBrains Mono. Tailwind ánh xạ token trong `tailwind.config.js`.

## App khách 中文 (this increment)
- `/zh/login` — 登录
- `/zh` — 首页 (dịch vụ, 立即订车). Ghi rõ: KHÔNG có 代收款/佣金.
- `/zh/booking` — **5 bước**: ① 服务与车型 → ② 地点与路线 (tối đa 3 điểm, bản đồ placeholder) → ③ 时间与行程 (单程/往返 1/2/4h, 0-15/0-30/预约) → ④ 乘车人 (航班号 khi là sân bay) → ⑤ 确认 (5/7座 auto giá; xe khác → 等待调度报价 `WAITING_QUOTE`).

Hiển thị trong khung điện thoại (`PhoneShell`) để review trên desktop.

## Not in this increment
Bản đồ Google Places/Directions thật, gọi API backend (đăng nhập/đặt đơn), app CTV tiếng Việt, web admin — làm ở các mẩu tiếp theo.
