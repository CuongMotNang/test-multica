import { Outlet } from "react-router-dom";

/** Khung điện thoại để xem app khách 中文 trên desktop. */
export default function PhoneShell() {
  return (
    <div className="min-h-full w-full flex items-center justify-center py-8 px-4">
      <div className="relative w-[390px] max-w-full">
        <div className="overflow-hidden rounded-[42px] border-[10px] border-[#111318] bg-surface shadow-card">
          <div className="flex items-center justify-between px-6 py-2 text-xs text-muted">
            <span>15:34</span>
            <span className="font-zh">中文版</span>
          </div>
          <div className="h-[720px] overflow-y-auto font-zh">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
