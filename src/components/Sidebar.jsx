import {
  BookOpen,
  LayoutGrid,
  FileText,
  FolderOpen,
  ListChecks,
  CheckCircle2,
  Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
  { id: 'lessons', label: 'Giáo án của tôi', icon: FileText },
  { id: 'materials', label: 'Kho học liệu', icon: FolderOpen },
  { id: 'templates', label: 'Mẫu checklist', icon: ListChecks },
];

export function Sidebar({ activeNav, onSelectNav }) {
  return (
    <aside className="w-[216px] shrink-0 bg-[#F8F9FC] border-r border-[#E6E9F2] flex flex-col justify-between min-h-screen select-none">
      <div>
        {/* Brand */}
        <div className="px-4 py-4 flex items-center gap-2.5 border-b border-[#ECEFF6]">
          <div className="w-8 h-8 rounded-lg bg-[#4759A8] flex items-center justify-center text-white shadow-sm">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-bold text-[15px] tracking-tight text-[#1E2433]">
            soạn sẵn
          </span>
        </div>

        {/* Navigation */}
        <div className="px-3 pt-5">
          <p className="px-2.5 mb-2 text-[10px] font-semibold tracking-wider text-[#8C95AA] uppercase">
            Không gian giáo viên
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF1FA] text-[#3B4D9B] font-semibold'
                      : 'text-[#4E586E] hover:bg-[#EFF1F7] hover:text-[#1E2433]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#4759A8]' : 'text-[#7C869D]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Confidence Quote Card */}
        <div className="mx-3 mt-6 p-3.5 rounded-xl bg-white border border-[#E6E9F2] shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="w-6 h-6 rounded-full bg-[#EEF1FA] flex items-center justify-center mb-2.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#4759A8]" />
          </div>
          <p className="text-[12.5px] font-semibold text-[#1E2433] leading-snug">
            Vững giáo án, tự tin lên lớp.
          </p>
          <p className="mt-1 text-[11px] text-[#7A8499] leading-relaxed">
            Mỗi lần rà soát, trọn vẹn một tiết dạy.
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="px-3 py-4 border-t border-[#ECEFF6] space-y-3">
        <button
          type="button"
          onClick={() => onSelectNav('settings')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
            activeNav === 'settings'
              ? 'bg-[#EEF1FA] text-[#3B4D9B]'
              : 'text-[#4E586E] hover:bg-[#EFF1F7]'
          }`}
        >
          <Settings className="w-4 h-4 text-[#7C869D]" />
          <span>Cài đặt</span>
        </button>

        <div className="px-3 pt-1">
          <p className="text-[11.5px] font-semibold text-[#1E2433]">
            Không gian cá nhân
          </p>
          <p className="text-[10.5px] text-[#8C95AA]">Dành cho giáo viên</p>
        </div>
      </div>
    </aside>
  );
}
