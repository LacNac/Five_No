import { Search } from 'lucide-react';

export function TopBar({ searchQuery, onSearchChange, activeView, onSwitchView }) {
  return (
    <header className="h-[58px] bg-white border-b border-[#E6E9F2] px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-[#8C95AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm giáo án hoặc học liệu..."
          className="w-full pl-9 pr-3 py-1.5 text-[13px] bg-[#F7F8FB] border border-[#E5E8F0] rounded-lg text-[#1E2433] placeholder-[#8C95AA] focus:outline-none focus:border-[#4759A8] focus:bg-white transition-colors"
        />
      </div>

      <div className="flex items-center gap-4">
        {/* Quick view switcher pill so the user can easily inspect both screens from the design */}
        <div className="hidden sm:flex items-center bg-[#F4F5F8] p-0.5 rounded-lg border border-[#E5E8F0]">
          <button
            type="button"
            onClick={() => onSwitchView('review')}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all cursor-pointer ${
              activeView === 'review'
                ? 'bg-white text-[#3B4D9B] shadow-xs'
                : 'text-[#6B758C] hover:text-[#1E2433]'
            }`}
          >
            Tóm tắt giáo án
          </button>
          <button
            type="button"
            onClick={() => onSwitchView('create')}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all cursor-pointer ${
              activeView === 'create'
                ? 'bg-white text-[#3B4D9B] shadow-xs'
                : 'text-[#6B758C] hover:text-[#1E2433]'
            }`}
          >
            Tải tài liệu & tạo yêu cầu
          </button>
        </div>

        <span className="text-[10.5px] font-semibold tracking-wider text-[#8C95AA] uppercase whitespace-nowrap">
          Trợ lý chuẩn bị bài dạy
        </span>
      </div>
    </header>
  );
}
