import { CheckCircle2, Clock, FolderCheck, ArrowRight, Plus, Trash2 } from 'lucide-react';

export function WeeklyOverviewView({
  lessons,
  checklistsByLessonId,
  onOpenLesson,
  onDeleteLesson,
  onGoToCreate,
}) {
  const lessonSummaries = lessons.map((lesson) => {
    const groups = checklistsByLessonId[lesson.id] || [];
    const items = groups.flatMap((g) => g.items);
    const checked = items.filter((i) => i.checked).length;
    const total = items.length || 1;
    const pct = Math.round((checked / total) * 100);
    const totalDuration = lesson.activities.reduce(
      (sum, a) => sum + Number(a.duration || 0),
      0
    );
    const readyMaterials = lesson.materials.filter(
      (m) => m.status === 'ready'
    ).length;

    return {
      lesson,
      checked,
      total: items.length,
      pct,
      totalDuration,
      readyMaterials,
      totalMaterials: lesson.materials.length,
    };
  });

  const avgPct =
    lessonSummaries.length > 0
      ? Math.round(
          lessonSummaries.reduce((acc, s) => acc + s.pct, 0) /
            lessonSummaries.length
        )
      : 0;

  return (
    <div className="px-6 py-5 space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#1E2433] tracking-tight">
            Tổng hợp mức sẵn sàng theo tuần
          </h1>
          <p className="text-[13px] text-[#6B758C] mt-0.5">
            Theo dõi tiến độ chuẩn bị của từng giáo án trước khi lên lớp (lưu trên trình duyệt).
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4759A8] text-white text-[12.5px] font-semibold hover:bg-[#3A4A94] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm giáo án</span>
        </button>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#E6E9F2] p-4">
          <p className="text-[12px] text-[#7A8499]">Tổng số giáo án tuần này</p>
          <p className="text-[24px] font-bold text-[#1E2433] mt-1">
            {lessons.length} giáo án
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6E9F2] p-4">
          <p className="text-[12px] text-[#7A8499]">Mức sẵn sàng trung bình</p>
          <p className="text-[24px] font-bold text-[#4759A8] mt-1">{avgPct}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6E9F2] p-4">
          <p className="text-[12px] text-[#7A8499]">Giáo án đã hoàn tất 100%</p>
          <p className="text-[24px] font-bold text-[#2B7A57] mt-1">
            {lessonSummaries.filter((s) => s.pct === 100).length}/{lessons.length}
          </p>
        </div>
      </div>

      {/* Lesson Cards */}
      <div className="space-y-3">
        {lessonSummaries.map(
          ({
            lesson,
            checked,
            total,
            pct,
            totalDuration,
            readyMaterials,
            totalMaterials,
          }) => {
            const isOverTime = totalDuration > lesson.expectedDuration;
            return (
              <div
                key={lesson.id}
                className="bg-white rounded-2xl border border-[#E6E9F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#CFD6EC] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[11px] font-semibold">
                      {lesson.weekLabel || 'Tuần 12'}
                    </span>
                    <span className="text-[12px] text-[#7A8499]">
                      {lesson.subject} &bull; {lesson.grade}
                    </span>
                  </div>
                  <h2 className="text-[16px] font-bold text-[#1E2433]">
                    {lesson.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] text-[#4E586E]">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4759A8]" />
                      Checklist: <strong>{checked}/{total}</strong> ({pct}%)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        isOverTime ? 'text-[#B83B5E] font-medium' : ''
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Thời lượng: {totalDuration}/{lesson.expectedDuration} phút
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FolderCheck className="w-3.5 h-3.5 text-[#2B7A57]" />
                      Học liệu: {readyMaterials}/{totalMaterials} sẵn có
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {lessons.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteLesson(lesson.id)}
                      aria-label={`Xóa ${lesson.title}`}
                      className="p-2 rounded-lg border border-[#F3D2DA] bg-[#FDF7F8] text-[#B83B5E] hover:bg-[#FCECEF] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EEF1FA] text-[#3B4D9B] text-[12.5px] font-semibold hover:bg-[#E1E7F8] transition-colors cursor-pointer"
                  >
                    <span>Rà soát ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
