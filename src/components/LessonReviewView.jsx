import { useState } from 'react';
import {
  ChevronRight,
  Plus,
  Download,
  Check,
  Clock,
  FileText,
  FolderCheck,
  AlertCircle,
  BookOpen,
  Info,
  SlidersHorizontal,
  ArrowLeft,
  Database,
  UserCheck,
  Trash2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { BookStackIllustration } from './BookStackIllustration';
import { DEPARTMENT_TEMPLATES } from '../data/mockData';

export function LessonReviewView({
  lessons,
  activeLesson,
  onSelectLesson,
  onDeleteLesson,
  checklistGroups,
  onToggleChecklistItem,
  onToggleAllChecklist,
  onAddCustomChecklistItem,
  onApplyDepartmentTemplate,
  onToggleMaterialStatus,
  onGoToCreate,
  lastSavedAt,
}) {
  const [showCustomize, setShowCustomize] = useState(false);
  const [customLabel, setCustomLabel] = useState('');

  // Compute checklist stats
  const allItems = checklistGroups.flatMap((g) => g.items);
  const checkedCount = allItems.filter((item) => item.checked).length;
  const totalCount = allItems.length;
  const percentage = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  const remainingCount = totalCount - checkedCount;

  // Compute activity & material stats
  const totalDuration = activeLesson.activities.reduce(
    (sum, a) => sum + Number(a.duration || 0),
    0
  );
  const durationDiff = totalDuration - Number(activeLesson.expectedDuration || 45);
  const completeActivities = activeLesson.activities.filter(
    (a) => !a.missingProduct
  ).length;
  const readyMaterials = activeLesson.materials.filter(
    (m) => m.status === 'ready'
  ).length;
  const issues = activeLesson.issues || [];

  // SVG Ring geometry
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const handleAddCustomSubmit = (e) => {
    e.preventDefault();
    if (!customLabel.trim()) return;
    onAddCustomChecklistItem(customLabel.trim());
    setCustomLabel('');
  };

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-58px)]">
      {/* Center Main Content */}
      <div className="flex-1 px-6 py-5 space-y-4 overflow-y-auto">
        {/* Breadcrumb Row */}
        <div className="flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-1.5 text-[#7A8499]">
            <button
              type="button"
              onClick={onGoToCreate}
              className="hover:text-[#3B4D9B] transition-colors cursor-pointer"
            >
              Giáo án của tôi
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1E2433] font-medium">Tóm tắt nội dung giáo án</span>
          </div>

          <button
            type="button"
            onClick={onGoToCreate}
            className="inline-flex items-center gap-1 text-[#4759A8] font-medium hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo giáo án mới</span>
          </button>
        </div>

        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-[#1E2433] tracking-tight">
              Tóm tắt nội dung giáo án
            </h1>
            <p className="text-[13px] text-[#6B758C] mt-0.5">
              Tóm tắt nhanh các nội dung chính trong giáo án và chuẩn bị thiết bị, học liệu trước giờ dạy
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {lessons.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteLesson(activeLesson.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#F3D2DA] bg-[#FDF7F8] text-[12.5px] font-semibold text-[#B83B5E] hover:bg-[#FCECEF] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa giáo án</span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoToCreate}
              className="px-3.5 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[12.5px] font-semibold text-[#1E2433] hover:bg-[#F7F8FB] transition-colors cursor-pointer"
            >
              Chỉnh sửa giáo án
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4759A8] text-white text-[12.5px] font-semibold hover:bg-[#3A4A94] transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất báo cáo</span>
            </button>
          </div>
        </div>

        {/* Lesson Switcher (Multiple Mock Lessons) */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-[#E6E9F2]">
          <span className="px-2 text-[11.5px] font-semibold text-[#7A8499]">
            Chọn giáo án:
          </span>
          {lessons.map((item) => {
            const isSelected = item.id === activeLesson.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectLesson(item.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#4759A8] text-white shadow-xs'
                    : 'bg-[#F4F5F9] text-[#4E586E] hover:bg-[#E9ECF5]'
                }`}
              >
                {item.badgeLabel || `${item.title} (${item.grade})`}
              </button>
            );
          })}
        </div>

        {/* Sample Data Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#EEF1F8] border border-[#E0E5F2] text-[12px]">
          <div className="flex items-center gap-2 text-[#4E586E]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white text-[#4759A8] font-bold text-[10px] tracking-wide uppercase border border-[#DCE1F0]">
              <Database className="w-3 h-3" />
              {activeLesson.source === 'ai'
                ? 'Tóm tắt bởi AI'
                : activeLesson.source === 'demo-fallback'
                ? 'Tóm tắt cục bộ (Demo)'
                : 'Tóm tắt từ dữ liệu mẫu (chỉ đọc)'}
            </span>
            <span>
              {activeLesson.source === 'ai'
                ? 'Các nội dung chính, hoạt động và học liệu được AI tóm tắt từ giáo án.'
                : 'Tên bài, mục tiêu, tóm tắt hoạt động và học liệu bên dưới chỉ đọc từ dữ liệu mẫu.'}{' '}
              Phần <strong>Checklist thiết bị &amp; học liệu</strong> nằm ở cột bên phải.
            </span>
          </div>
        </div>

        {/* Lesson Overview Card */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#4E586E]">
              <ArrowLeft className="w-3.5 h-3.5 text-[#7A8499]" />
              <span>Tổng quan giáo án</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F3F5FA] border border-[#E3E7F2] text-[11px] font-medium text-[#6B758C]">
              Dữ liệu mẫu &bull; {activeLesson.weekLabel || 'Tuần 12'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-3">
              <div>
                <h2 className="text-[19px] font-bold text-[#1E2433]">
                  {activeLesson.title}
                </h2>
                <p className="text-[12.5px] text-[#6B758C] mt-1">
                  {activeLesson.subject} &bull; {activeLesson.grade}
                  {activeLesson.bookSeries ? ` • ${activeLesson.bookSeries}` : ''} &bull;{' '}
                  {activeLesson.periods} &bull; Quỹ thời gian{' '}
                  {activeLesson.expectedDuration} phút
                </p>
              </div>

              <div>
                <p className="text-[10.5px] font-semibold tracking-wider text-[#8C95AA] uppercase mb-1.5">
                  Mục tiêu bài học
                </p>
                <ul className="space-y-1 text-[13px] text-[#2F374B]">
                  {activeLesson.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4759A8] shrink-0" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="shrink-0 self-end sm:self-center">
              <BookStackIllustration className="w-24 h-24" />
            </div>
          </div>
        </section>

        {/* 4 KPI Stat Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1 */}
          <div className="rounded-2xl bg-[#4A5D9E] text-white p-4 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-[11.5px] text-white/85">
              <span>Checklist tự xác nhận</span>
              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            </div>
            <div className="mt-2.5 text-[24px] font-bold leading-none">
              {checkedCount}/{totalCount}
            </div>
            <p className="mt-2 text-[11px] text-white/80">{percentage}% hoàn thành</p>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl bg-[#5C6E9E] text-white p-4 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-[11.5px] text-white/85">
              <span>Nội dung hoạt động</span>
              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center">
                <FileText className="w-3 h-3" />
              </span>
            </div>
            <div className="mt-2.5 text-[24px] font-bold leading-none">
              {completeActivities}/{activeLesson.activities.length}
            </div>
            <p className="mt-2 text-[11px] text-white/80">Hoạt động đủ nội dung</p>
          </div>

          {/* Card 3 */}
          <div
            className={`rounded-2xl text-white p-4 flex flex-col justify-between shadow-xs ${
              durationDiff > 0 ? 'bg-[#9F3D5E]' : 'bg-[#3C7B6B]'
            }`}
          >
            <div className="flex items-center justify-between text-[11.5px] text-white/85">
              <span>Tổng thời lượng</span>
              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center">
                <Clock className="w-3 h-3" />
              </span>
            </div>
            <div className="mt-2.5 text-[24px] font-bold leading-none">
              {totalDuration}/{activeLesson.expectedDuration} phút
            </div>
            <p className="mt-2 text-[11px] text-white/80">
              {durationDiff > 0
                ? `Vượt ${durationDiff} phút so với kế hoạch`
                : 'Phù hợp với kế hoạch'}
            </p>
          </div>

          {/* Card 4 */}
          <div className="rounded-2xl bg-[#40496A] text-white p-4 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-[11.5px] text-white/85">
              <span>Học liệu sẵn có</span>
              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center">
                <FolderCheck className="w-3 h-3" />
              </span>
            </div>
            <div className="mt-2.5 text-[24px] font-bold leading-none">
              {readyMaterials}/{activeLesson.materials.length}
            </div>
            <p className="mt-2 text-[11px] text-white/80">Trong dữ liệu mẫu</p>
          </div>
        </section>

        {/* Structured Outline Summary (I - V) */}
        {Array.isArray(activeLesson.sectionsSummary) &&
          activeLesson.sectionsSummary.length > 0 && (
            <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.03)] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#4759A8]" />
                  <h3 className="text-[14.5px] font-bold text-[#1E2433]">
                    Tóm tắt các đề mục &amp; nội dung hiện có của giáo án
                  </h3>
                </div>
                <span className="text-[11.5px] text-[#7A8499]">
                  Chỉ đọc &bull; {activeLesson.sectionsSummary.length} phần
                </span>
              </div>

              <div className="space-y-3">
                {activeLesson.sectionsSummary.map((sec) => (
                  <div
                    key={sec.code}
                    className="rounded-xl border border-[#E9ECF4] bg-[#FAFBFD] p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[11px] font-bold">
                        {sec.code}
                      </span>
                      <h4 className="text-[13.5px] font-bold text-[#1E2433]">
                        {sec.title}
                      </h4>
                    </div>

                    <ul className="space-y-1.5 pl-1">
                      {sec.items.map((sub, i) => (
                        <li
                          key={i}
                          className="text-[12.5px] text-[#3B4459] leading-relaxed"
                        >
                          <span className="font-semibold text-[#1E2433]">
                            {sub.heading}:{' '}
                          </span>
                          <span>{sub.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* Teaching Activities Card */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#4759A8]" />
              <h3 className="text-[14.5px] font-bold text-[#1E2433]">
                Tóm tắt các hoạt động trong giáo án
              </h3>
            </div>
            <span className="text-[12px] text-[#7A8499]">
              {activeLesson.activities.length} hoạt động &bull; {totalDuration} phút
            </span>
          </div>

          <div className="space-y-2.5">
            {activeLesson.activities.map((act, index) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-4 p-3.5 rounded-xl border border-[#E9ECF4] bg-[#FCFDFF] hover:border-[#D5DCF0] transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#EEF1FA] text-[#4759A8] text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-[13.5px] font-semibold text-[#1E2433]">
                        {act.title}
                      </h4>
                      {act.missingProduct && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FCECEF] text-[#B83B5E] text-[10.5px] font-semibold">
                          Thiếu sản phẩm
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-[#4E586E] mt-1">
                      {act.description}
                    </p>
                    <p
                      className={`text-[12px] mt-0.5 ${
                        act.missingProduct ? 'text-[#B83B5E]' : 'text-[#7A8499]'
                      }`}
                    >
                      {act.product}
                    </p>
                  </div>
                </div>

                <span className="text-[12px] font-semibold text-[#6B758C] whitespace-nowrap">
                  {act.duration} phút
                </span>
              </div>
            ))}
          </div>

          {durationDiff > 0 ? (
            <div className="mt-3.5 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FDF2F4] border border-[#F6D6DE] text-[#A23A59] text-[12px] font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                {totalDuration} phút / {activeLesson.expectedDuration} phút dự kiến
                &mdash; vượt thời gian {durationDiff} phút.
              </span>
            </div>
          ) : (
            <div className="mt-3.5 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#EDF7F2] border border-[#CBEAD9] text-[#2B7A57] text-[12px] font-medium">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {totalDuration} phút / {activeLesson.expectedDuration} phút dự kiến
                &mdash; thời lượng phù hợp với kế hoạch.
              </span>
            </div>
          )}
        </section>

        {/* Prepared Materials Card */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <FolderCheck className="w-4 h-4 text-[#4759A8]" />
              <h3 className="text-[14.5px] font-bold text-[#1E2433]">
                Học liệu chuẩn bị
              </h3>
            </div>
            <span className="text-[12px] text-[#7A8499]">
              {readyMaterials}/{activeLesson.materials.length} sẵn có trong dữ liệu mẫu
            </span>
          </div>

          <div className="divide-y divide-[#EEF1F6]">
            {activeLesson.materials.map((mat) => {
              const isReady = mat.status === 'ready';
              return (
                <div
                  key={mat.id}
                  className="py-2.5 flex items-center justify-between gap-3 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-14 text-center px-2 py-1 rounded-md bg-[#F3F5FA] border border-[#E4E8F2] text-[10.5px] font-bold text-[#4E586E] uppercase">
                      {mat.type}
                    </span>
                    <span className="text-[13px] font-medium text-[#1E2433]">
                      {mat.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {isReady ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDF7F2] text-[#2B7A57] text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Có sẵn
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCECEF] text-[#B83B5E] text-[11px] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Chưa có trong dữ liệu mẫu
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleMaterialStatus(mat.id)}
                      className="text-[12px] font-medium text-[#4759A8] hover:underline cursor-pointer min-w-[72px] text-right"
                    >
                      {isReady ? 'Đánh dấu thiếu' : 'Bổ sung >'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Branding Footer */}
        <footer className="pt-2 pb-4 text-[10.5px] tracking-wider text-[#8C95AA] uppercase">
          SOẠN SẴN | CHUẨN BỊ TIẾT DẠY, DẠY HỌC TỰ TIN HƠN
        </footer>
      </div>

      {/* Right Checklist Panel */}
      <aside className="w-full xl:w-[330px] shrink-0 bg-white border-t xl:border-t-0 xl:border-l border-[#E6E9F2] p-5 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          {/* Panel Header */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-[#1E2433]">
                Checklist thiết bị &amp; học liệu
              </h2>
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[10.5px] font-semibold">
                <UserCheck className="w-3 h-3" />
                Giáo viên tự xác nhận chuẩn bị
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomize((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E3E7F2] text-[12px] font-medium text-[#4E586E] hover:bg-[#F5F7FC] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Tùy chỉnh</span>
            </button>
          </div>

          {/* Customize Drawer (Department Template & Custom Item) */}
          {showCustomize && (
            <div className="p-3 rounded-xl bg-[#F7F8FC] border border-[#DFE4F2] space-y-2.5">
              <p className="text-[11.5px] font-bold text-[#1E2433]">
                Mẫu theo tổ chuyên môn
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEPARTMENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onApplyDepartmentTemplate(tpl.id)}
                    className="px-2 py-1 rounded-md bg-white border border-[#DCE0EC] text-[11px] font-medium text-[#4E586E] hover:border-[#4759A8] hover:text-[#4759A8] cursor-pointer"
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
              <form onSubmit={handleAddCustomSubmit} className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Thêm mục kiểm tra..."
                  className="flex-1 px-2.5 py-1 rounded-md border border-[#DCE0EC] bg-white text-[11.5px] focus:outline-none focus:border-[#4759A8]"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-md bg-[#4759A8] text-white text-[11.5px] font-semibold hover:bg-[#3A4A94] cursor-pointer"
                >
                  Thêm
                </button>
              </form>
            </div>
          )}

          {/* Circular Progress */}
          <div className="flex flex-col items-center py-2">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#E8ECF5"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#4759A8"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[20px] font-bold text-[#1E2433]">
                {percentage}%
              </span>
            </div>

            <p className="mt-2.5 text-[13px] font-bold text-[#1E2433]">
              {checkedCount}/{totalCount} mục đã xác nhận
            </p>
            <div className="w-full h-2 rounded-full bg-[#E8ECF5] overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-[#4759A8] transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="text-[11.5px] text-[#7A8499] mt-1.5">
              {remainingCount > 0
                ? `Còn ${remainingCount} mục cần hoàn thiện`
                : 'Tất cả các mục đã được xác nhận'}
            </p>
          </div>

          {/* Checklist Groups */}
          <div className="space-y-4 border-t border-[#EEF1F6] pt-4">
            {checklistGroups.map((group) => {
              const groupChecked = group.items.filter((i) => i.checked).length;
              return (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[12.5px] font-bold text-[#1E2433]">
                      {group.title}
                    </h3>
                    <span className="text-[11.5px] font-medium text-[#7A8499]">
                      {groupChecked}/{group.items.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {group.items.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 text-[12.5px] cursor-pointer group py-0.5"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => onToggleChecklistItem(group.id, item.id)}
                          className="mt-0.5 w-4 h-4 rounded border-[#CBD2E1] text-[#4759A8] focus:ring-[#4759A8] accent-[#4759A8] cursor-pointer"
                        />
                        <span
                          className={`leading-snug transition-colors ${
                            item.checked
                              ? 'text-[#2F374B]'
                              : 'text-[#6B758C] group-hover:text-[#1E2433]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Select All Summary Row */}
            <div className="flex items-center justify-between pt-2 border-t border-[#EEF1F6] text-[11.5px]">
              <button
                type="button"
                onClick={onToggleAllChecklist}
                className="inline-flex items-center gap-1.5 text-[#4759A8] font-medium hover:underline cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {checkedCount === totalCount ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </span>
              </button>
              <span className="text-[#7A8499]">{checkedCount} mục đã chọn</span>
            </div>
          </div>

          {/* Attention / Issues Section */}
          {issues.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[#EEF1F6]">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-bold text-[#1E2433]">Cần chú ý</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FCECEF] text-[#B83B5E] text-[10.5px] font-semibold">
                  {issues.length} vấn đề
                </span>
              </div>

              <div className="space-y-2">
                {issues.map((issue) => (
                  <div
                    key={issue.code}
                    className="p-2.5 rounded-xl bg-[#FDF7F8] border border-[#F5E1E6] flex items-start gap-2.5"
                  >
                    <span className="text-[10.5px] font-bold text-[#B83B5E] bg-[#FCECEF] px-1.5 py-0.5 rounded">
                      {issue.code}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[#1E2433]">
                        {issue.title}
                      </p>
                      <p className="text-[11px] text-[#6B758C] mt-0.5 leading-snug">
                        {issue.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Persistence Note */}
        <div className="p-3.5 rounded-xl bg-[#F6F7FB] border border-[#E6E9F2] space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1E2433]">
            <Info className="w-3.5 h-3.5 text-[#4759A8]" />
            <span>Lưu riêng theo từng giáo án</span>
          </div>
          <p className="text-[11px] text-[#6B758C] leading-relaxed">
            Trạng thái checklist được lưu trên trình duyệt này cho riêng{' '}
            <strong className="font-semibold text-[#1E2433]">
              {activeLesson.title}
            </strong>
            . Không thay thế đánh giá chuyên môn hay khẳng định tuân thủ chương trình.
          </p>
          <p className="text-[10.5px] text-[#2B7A57] font-medium pt-0.5">
            {lastSavedAt
              ? `Đã lưu tự động lúc ${lastSavedAt}`
              : 'Đã lưu tự động trên trình duyệt'}
          </p>
        </div>
      </aside>
    </div>
  );
}
