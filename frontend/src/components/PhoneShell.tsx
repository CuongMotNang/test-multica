import { Outlet } from "react-router-dom";

type Props = {
  /** Nhãn góc phải thanh trạng thái (mặc định: 中文版). */
  badge?: string;
  /** Lớp font áp cho vùng nội dung. */
  fontClass?: string;
};

/** Khung điện thoại để xem app di động trên desktop (khách 中文 / CTV tiếng Việt). */
export default function PhoneShell({ badge = "中文版", fontClass = "font-zh" }: Props) {
  return (
    <div className="min-h-full w-full flex items-center justify-center py-8 px-4">
      <div className="relative w-[390px] max-w-full">
        <div className="overflow-hidden rounded-[42px] border-[10px] border-[#111318] bg-surface shadow-card">
          <div className="flex items-center justify-between px-6 py-2 text-xs text-muted">
            <span>15:34</span>
            <span className={fontClass}>{badge}</span>
          </div>
          <div className={`h-[720px] overflow-y-auto ${fontClass}`}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
