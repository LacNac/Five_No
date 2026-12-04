import { AlertCircle, Check, CheckCircle2 } from 'lucide-react';

function formatReviewedTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function ReviewConfirmationRail({
  lesson,
  isReviewed,
  reviewedAt,
  checkedObjectives,
  checkedTeachingInfo,
  checkedDuration,
  checkedMaterialsWhenEmpty,
  checkedCount = 0,
  totalCount = 0,
  onToggleObjectives,
  onToggleTeachingInfo,
  onToggleDuration,
  onToggleMaterialsWhenEmpty,
  onToggleReviewed,
  saveError,
}) {
  const formattedTime = isReviewed ? formatReviewedTime(reviewedAt) : '';
  const hasMaterials = totalCount > 0;
  const allMaterialsPrepared = hasMaterials
    ? checkedCount >= totalCount
    : Boolean(checkedMaterialsWhenEmpty);
  const allSubChecksDone =
    Boolean(checkedObjectives) &&
    Boolean(checkedTeachingInfo) &&
    Boolean(checkedDuration) &&
    Boolean(allMaterialsPrepared);
  const effectiveReviewed = Boolean(isReviewed && allSubChecksDone);

  return (
    <aside
      className="review-rail review-confirmation-rail"
      aria-labelledby="review-confirmation-title"
    >
      <div className="rail-header">
        <div>
          <span className="rail-kicker">TRƯỚC GIỜ LÊN LỚP</span>
          <h2 id="review-confirmation-title">XÁC NHẬN ĐÃ KIỂM TRA</h2>
        </div>
      </div>

      <p className="review-confirmation-desc">
        Giáo viên xác nhận đã rà soát nội dung, thời lượng và học liệu của giáo án trước giờ lên lớp.
      </p>

      <section
        className={`review-status-card ${effectiveReviewed ? 'is-reviewed' : 'is-pending'}`}
        aria-live="polite"
      >
        <div className="review-status-header">
          <span className="review-status-icon" aria-hidden="true">
            {effectiveReviewed ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          </span>
          <div className="review-status-text">
            <strong>{effectiveReviewed ? 'Đã kiểm tra' : 'Chưa kiểm tra'}</strong>
            <span>
              {effectiveReviewed
                ? formattedTime
                  ? `Xác nhận lúc ${formattedTime}`
                  : 'Đã xác nhận rà soát giáo án'
                : 'Chưa xác nhận rà soát giáo án này'}
            </span>
          </div>
        </div>
      </section>

      <div className="review-subchecks" role="group" aria-label="Các đề mục rà soát">
        <label className={`review-subcheck-item${checkedObjectives ? ' is-checked' : ''}`}>
          <input
            type="checkbox"
            checked={Boolean(checkedObjectives)}
            onChange={onToggleObjectives}
          />
          <span className="custom-checkbox" aria-hidden="true">
            {checkedObjectives && <Check size={12} strokeWidth={3} />}
          </span>
          <span className="review-subcheck-label">
            <strong>Đã xem mục tiêu</strong>
          </span>
        </label>

        <label className={`review-subcheck-item${checkedTeachingInfo ? ' is-checked' : ''}`}>
          <input
            type="checkbox"
            checked={Boolean(checkedTeachingInfo)}
            onChange={onToggleTeachingInfo}
          />
          <span className="custom-checkbox" aria-hidden="true">
            {checkedTeachingInfo && <Check size={12} strokeWidth={3} />}
          </span>
          <span className="review-subcheck-label">
            <strong>Đã đủ thông tin giảng dạy</strong>
          </span>
        </label>

        <label className={`review-subcheck-item${checkedDuration ? ' is-checked' : ''}`}>
          <input
            type="checkbox"
            checked={Boolean(checkedDuration)}
            onChange={onToggleDuration}
          />
          <span className="custom-checkbox" aria-hidden="true">
            {checkedDuration && <Check size={12} strokeWidth={3} />}
          </span>
          <span className="review-subcheck-label">
            <strong>Đã rà soát thời lượng</strong>
          </span>
        </label>

        <label
          className={`review-subcheck-item${allMaterialsPrepared ? ' is-checked' : ''}${hasMaterials ? ' is-auto' : ''}`}
        >
          <input
            type="checkbox"
            checked={allMaterialsPrepared}
            disabled={hasMaterials}
            onChange={hasMaterials ? undefined : onToggleMaterialsWhenEmpty}
          />
          <span className="custom-checkbox" aria-hidden="true">
            {allMaterialsPrepared && <Check size={12} strokeWidth={3} />}
          </span>
          <span className="review-subcheck-label">
            <strong>Đã chuẩn bị đủ học liệu</strong>
            {hasMaterials && (
              <small>
                {allMaterialsPrepared
                  ? `Tự động tick (${checkedCount}/${totalCount} học liệu)`
                  : `Tự động tick khi đủ ${checkedCount}/${totalCount} học liệu`}
              </small>
            )}
          </span>
        </label>
      </div>

      <label
        className={`review-confirm-control${effectiveReviewed ? ' is-checked' : ''}${!allSubChecksDone ? ' is-disabled' : ''}`}
      >
        <input
          type="checkbox"
          checked={effectiveReviewed}
          disabled={!allSubChecksDone}
          onChange={onToggleReviewed}
          aria-label={`Xác nhận đã kiểm tra giáo án ${lesson?.title || ''}`}
        />
        <span className="custom-checkbox" aria-hidden="true">
          {effectiveReviewed && <Check size={13} strokeWidth={3} />}
        </span>
        <span className="review-confirm-control-copy">
          <strong>Tôi đã rà soát và kiểm tra giáo án này</strong>
          <small>
            {!allSubChecksDone
              ? 'Hãy tick đủ 4 đề mục rà soát ở trên để mở khóa xác nhận.'
              : effectiveReviewed
                ? 'Bỏ tick nếu bạn muốn điều chỉnh lại trạng thái.'
                : 'Đánh dấu sau khi bạn đã hoàn tất việc kiểm tra.'}
          </small>
        </span>
      </label>

      {saveError && (
        <p className="save-error" role="alert">
          Không lưu được trạng thái xác nhận trên thiết bị này. Vui lòng kiểm tra cài đặt trình duyệt.
        </p>
      )}

      <div className="rail-note">
        <AlertCircle size={15} />
        <p>
          <strong>Xác nhận thủ công theo từng giáo án</strong>
          Trạng thái này chỉ thay đổi khi bạn chủ động đánh dấu và được lưu riêng cho từng bài trên thiết bị.
        </p>
      </div>

      <div className="rail-bottom">
        <span className="rail-privacy-dot" />
        Không cần tài khoản · Không gửi dữ liệu đi
      </div>
    </aside>
  );
}
