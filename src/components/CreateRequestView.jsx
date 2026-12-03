import { useRef } from 'react';
import {
  ChevronRight,
  UploadCloud,
  Trash2,
  Check,
  ArrowRight,
  Sparkles,
  Info,
  Loader2,
  Settings2,
  AlertCircle,
} from 'lucide-react';
import { BookStackIllustration } from './BookStackIllustration';
import { REVIEW_CRITERIA_OPTIONS } from '../data/mockData';

export function CreateRequestView({
  formData,
  onFormChange,
  files,
  onAddFiles,
  onChangeFileRole,
  onRemoveFile,
  selectedCriteria,
  onToggleCriteria,
  onCancel,
  onSaveDraft,
  onStartReview,
  draftSavedAt,
  isAnalyzing,
  analyzeError,
  hasApiKey,
  onOpenAiSettings,
}) {
  const fileInputRef = useRef(null);

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(Array.from(e.dataTransfer.files));
    }
  };

  const filledFieldsCount = [
    formData.title,
    formData.subject,
    formData.grade,
    formData.expectedDuration,
    formData.objectives,
  ].filter((v) => String(v || '').trim().length > 0).length;

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-58px)]">
      {/* Center Main Content */}
      <div className="flex-1 px-6 py-5 space-y-4 overflow-y-auto">
        {/* Breadcrumb Row */}
        <div className="flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-1.5 text-[#7A8499]">
            <button
              type="button"
              onClick={onCancel}
              className="hover:text-[#3B4D9B] transition-colors cursor-pointer"
            >
              Giáo án của tôi
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1E2433] font-medium">Tạo yêu cầu rà soát</span>
          </div>
          <span className="text-[#7A8499] font-medium">Bản nháp</span>
        </div>

        {/* Page Title */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold text-[#1E2433] tracking-tight">
              Tải tài liệu &amp; tạo yêu cầu
            </h1>
            <p className="text-[13px] text-[#6B758C] mt-0.5">
              Tải tệp bài dạy và chọn những nội dung bạn muốn AI phân tích &amp; kiểm tra.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAiSettings}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-semibold cursor-pointer transition-colors ${
              hasApiKey
                ? 'bg-[#EDF7F2] border-[#CBEAD9] text-[#2B7A57]'
                : 'bg-white border-[#DCE0EC] text-[#4E586E] hover:bg-[#F7F8FB]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{hasApiKey ? 'AI API đã sẵn sàng' : 'Cấu hình AI API'}</span>
          </button>
        </div>

        {analyzeError && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FDF2F4] border border-[#F6D6DE] text-[#A23A59] text-[12.5px]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{analyzeError}</span>
          </div>
        )}

        {/* 3-Step Stepper */}
        <div className="grid grid-cols-3 gap-2.5 bg-white p-2 rounded-xl border border-[#E6E9F2]">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#EEF1FA] text-[#3B4D9B]">
            <span className="w-5 h-5 rounded-full bg-[#4759A8] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <span className="text-[12.5px] font-semibold truncate">Tải tài liệu</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#4E586E]">
            <span className="w-5 h-5 rounded-full bg-[#E5E8F2] text-[#4E586E] text-[11px] font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <span className="text-[12.5px] font-medium truncate">
              Bổ sung thông tin
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#4E586E]">
            <span className="w-5 h-5 rounded-full bg-[#E5E8F2] text-[#4E586E] text-[11px] font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <span className="text-[12.5px] font-medium truncate">
              Bắt đầu rà soát
            </span>
          </div>
        </div>

        {/* Sample Data Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#EEF1F8] border border-[#E0E5F2] text-[12px]">
          <div className="flex items-center gap-2 text-[#4E586E]">
            <span className="px-2 py-0.5 rounded-md bg-white text-[#4759A8] font-bold text-[10px] tracking-wide uppercase border border-[#DCE1F0]">
              Dữ liệu mẫu
            </span>
            <span>Thư mục và thông tin bên dưới chỉ dùng để minh họa.</span>
          </div>
          <span className="text-[#7A8499] font-medium">* Bắt buộc</span>
        </div>

        {/* Section 01: Teaching Documents */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 space-y-4 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[11px] font-bold">
                01
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1E2433]">
                Tài liệu giảng dạy
              </h2>
            </div>
            <span className="text-[11.5px] text-[#7A8499]">
              Bắt buộc có 1 giáo án
            </span>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-[#D5DCF0] rounded-xl bg-[#F9FAFD] px-5 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 hover:border-[#4759A8] transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E4E8F2] flex items-center justify-center text-[#4759A8] shadow-xs shrink-0">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-[#1E2433]">
                  Kéo thả giáo án và học liệu vào đây
                </p>
                <p className="text-[11.5px] text-[#7A8499] mt-0.5">
                  PDF, DOCX, PPTX &bull; Tối đa 25 MB/tệp
                </p>
              </div>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={handleFileInput}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#4759A8] text-white text-[12.5px] font-semibold hover:bg-[#3A4A94] transition-colors cursor-pointer"
              >
                Chọn tệp
              </button>
            </div>
          </div>

          {/* Added Files List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px] text-[#7A8499]">
              <span className="font-medium">Tệp đã thêm</span>
              <span>{files.length} tệp</span>
            </div>

            <div className="space-y-2">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-xl border border-[#E9ECF4] bg-[#FCFDFF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-12 text-center py-1 rounded-md bg-[#F2F4FA] border border-[#E2E6F2] text-[10px] font-bold text-[#4759A8] shrink-0">
                      {file.ext}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#1E2433] truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-[#2B7A57]">
                        {file.size} &bull; &#10003; Đã thêm
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={file.role}
                      onChange={(e) => onChangeFileRole(file.id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DCE0EC] bg-white text-[12px] font-medium text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
                    >
                      <option value="Giáo án chính">Giáo án chính</option>
                      <option value="Học liệu">Học liệu</option>
                      <option value="Phiếu học tập">Phiếu học tập</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      aria-label={`Xóa ${file.name}`}
                      className="p-1.5 rounded-lg text-[#8C95AA] hover:text-[#B83B5E] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 02: Lesson Information */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 space-y-4 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[11px] font-bold">
                02
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1E2433]">
                Thông tin bài dạy
              </h2>
            </div>
            <span className="text-[11.5px] text-[#7A8499]">Nhập và chỉnh sửa</span>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                Tên bài dạy <span className="text-[#B83B5E]">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => onFormChange('title', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                  Môn học / Học phần <span className="text-[#B83B5E]">*</span>
                </label>
                <select
                  value={formData.subject}
                  onChange={(e) => onFormChange('subject', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
                >
                  <option value="Toán học">Toán học</option>
                  <option value="Ngữ văn">Ngữ văn</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Khoa học tự nhiên">Khoa học tự nhiên</option>
                  <option value="Lịch sử & Địa lí">Lịch sử &amp; Địa lí</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                  Lớp / Đối tượng học <span className="text-[#B83B5E]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.grade}
                  onChange={(e) => onFormChange('grade', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                  Thời lượng dự kiến <span className="text-[#B83B5E]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={formData.expectedDuration}
                    onChange={(e) => onFormChange('expectedDuration', e.target.value)}
                    className="w-full pl-3 pr-12 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#8C95AA]">
                    phút
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                  Hình thức giảng dạy
                </label>
                <select
                  value={formData.teachingMode}
                  onChange={(e) => onFormChange('teachingMode', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
                >
                  <option value="Trực tiếp">Trực tiếp</option>
                  <option value="Trực tuyến">Trực tuyến</option>
                  <option value="Kết hợp (Blended)">Kết hợp (Blended)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                Mục tiêu bài học <span className="text-[#B83B5E]">*</span>
              </label>
              <textarea
                rows={3}
                value={formData.objectives}
                onChange={(e) => onFormChange('objectives', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8] leading-relaxed"
              />
              <p className="text-[11px] text-[#8C95AA] mt-1">
                Mỗi mục tiêu một dòng, ưu tiên viết ngắn gọn, dễ đối chiếu.
              </p>
            </div>
          </div>
        </section>

        {/* Section 03: What to Review */}
        <section className="bg-white rounded-2xl border border-[#E6E9F2] p-5 space-y-4 shadow-[0_1px_3px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[#4759A8] text-[11px] font-bold">
                03
              </span>
              <h2 className="text-[14.5px] font-bold text-[#1E2433]">
                Bạn muốn rà soát những gì?
              </h2>
            </div>
            <span className="text-[11.5px] font-medium text-[#7A8499]">
              Đã chọn {selectedCriteria.length}/{REVIEW_CRITERIA_OPTIONS.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {REVIEW_CRITERIA_OPTIONS.map((opt) => {
              const isSelected = selectedCriteria.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onToggleCriteria(opt.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F4F6FC] border-[#4759A8] shadow-xs'
                      : 'bg-white border-[#E5E8F0] hover:border-[#C9D0E3]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#4759A8] border-[#4759A8] text-white'
                          : 'bg-white border-[#CBD2E1]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </span>
                    <div>
                      <p className="text-[12.5px] font-bold text-[#1E2433]">
                        {opt.title}
                      </p>
                      <p className="text-[11.5px] text-[#6B758C] mt-1 leading-snug">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#2F374B] mb-0.5">
              Yêu cầu rà soát đầy đủ nội dung
            </label>
            <p className="text-[11px] text-[#8C95AA] mb-1.5">
              Mô tả những nội dung tiêu chuẩn hoặc kết quả bạn muốn đối chiếu trong giáo án.
            </p>
            <textarea
              rows={2}
              value={formData.reviewNote}
              onChange={(e) => onFormChange('reviewNote', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[13px] text-[#1E2433] focus:outline-none focus:border-[#4759A8]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px] text-[#8C95AA]">
              <span>
                Hoạt động dạy học và danh sách học liệu sẽ được đối chiếu từ giáo án bạn cung cấp.
              </span>
              <span>Có thể chỉnh sửa ở bước tiếp theo</span>
            </div>
          </div>
        </section>

        {/* Bottom Action Bar */}
        <div className="pt-1 pb-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 text-[12.5px] font-medium text-[#6B758C] hover:text-[#1E2433] cursor-pointer"
            >
              Hủy
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onSaveDraft}
                className="px-4 py-2 rounded-lg border border-[#DCE0EC] bg-white text-[12.5px] font-semibold text-[#1E2433] hover:bg-[#F7F8FB] transition-colors cursor-pointer"
              >
                Lưu bản nháp
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onStartReview}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4759A8] text-white text-[12.5px] font-semibold hover:bg-[#3A4A94] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang phân tích...</span>
                  </>
                ) : (
                  <>
                    <span>Bắt đầu rà soát</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#8C95AA]">
            {draftSavedAt
              ? `Đã lưu nháp lúc ${draftSavedAt} • Chưa có yêu cầu nào được gửi`
              : 'Đã lưu nháp • Chưa có yêu cầu nào được gửi'}
          </p>
        </div>
      </div>

      {/* Right Summary Panel */}
      <aside className="w-full xl:w-[320px] shrink-0 bg-white border-t xl:border-t-0 xl:border-l border-[#E6E9F2] p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#1E2433]">Yêu cầu mới</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F3F5FA] border border-[#E3E7F2] text-[11px] font-medium text-[#6B758C]">
            Chuẩn bị rà soát
          </span>
        </div>

        {/* Hero Illustration */}
        <div className="text-center py-2 px-3">
          <BookStackIllustration className="w-24 h-24 mx-auto" />
          <h3 className="text-[15px] font-bold text-[#1E2433] mt-2 leading-snug">
            Một giáo án,
            <br />
            đủ mọi góc nhìn.
          </h3>
          <p className="text-[11.5px] text-[#7A8499] mt-1.5 leading-relaxed">
            Cùng nhập tài liệu và tóm tắt ngắn gọn để việc rà soát bám sát bài dạy của bạn.
          </p>
        </div>

        {/* Summary Card */}
        <div className="rounded-xl border border-[#E6E9F2] bg-[#FAFBFD] p-4 space-y-3">
          <p className="text-[11.5px] font-bold text-[#4E586E]">Tóm tắt yêu cầu</p>

          <div className="p-3 rounded-lg bg-white border border-[#EAEEF6]">
            <p className="text-[13px] font-bold text-[#1E2433]">
              {formData.title || 'Chưa nhập tên bài dạy'}
            </p>
            <p className="text-[11.5px] text-[#7A8499] mt-0.5">
              {formData.subject} &bull; {formData.grade || 'Chưa rõ lớp'}
            </p>
          </div>

          <div className="space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[#7A8499]">Tài liệu đã thêm</span>
              <span className="font-semibold text-[#1E2433]">{files.length} tệp</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A8499]">Thông tin bài dạy</span>
              <span className="font-semibold text-[#1E2433]">
                {filledFieldsCount}/5 mục
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A8499]">Thời lượng dự kiến</span>
              <span className="font-semibold text-[#1E2433]">
                {formData.expectedDuration || 0} phút
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A8499]">Phạm vi rà soát</span>
              <span className="font-semibold text-[#1E2433]">
                {selectedCriteria.length} tiêu chí
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#EAEEF6] flex flex-wrap gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-white border border-[#E3E7F2] text-[10.5px] text-[#4E586E]">
              {formData.teachingMode} (tùy chọn)
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#EEF1FA] text-[10.5px] font-medium text-[#4759A8]">
              Theo tiêu chí đã chọn
            </span>
          </div>
        </div>

        {/* Review Tips */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#1E2433]">
            <Sparkles className="w-3.5 h-3.5 text-[#4759A8]" />
            <span>Đề xuất rà soát với bài dạy</span>
          </div>

          <ul className="space-y-2 text-[12px] text-[#4E586E]">
            {[
              'Sử dụng phiên bản giáo án mới nhất',
              'Nêu rõ mục tiêu đầu ra theo đối tượng học',
              'Chừa sẵn thời lượng dự phòng nếu có kiểm tra',
            ].map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EEF1FA] text-[#4759A8] text-[11px] font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="leading-snug">{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Decision Notice */}
        <div className="p-3.5 rounded-xl bg-[#EEF2FA] border border-[#DCE3F5] space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#2F3E82]">
            <Info className="w-3.5 h-3.5" />
            <span>Bạn vẫn là người quyết định</span>
          </div>
          <p className="text-[11px] text-[#4A5788] leading-relaxed">
            Kết quả rà soát là gợi ý hỗ trợ, không thay thế đánh giá chuyên môn của giáo viên.
          </p>
        </div>
      </aside>
    </div>
  );
}
