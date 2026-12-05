import { useRef } from 'react';
import { AlertTriangle, Calendar, Sparkles, X } from 'lucide-react';
import {
  computeSchoolWeekFromDate,
  formatIsoToDisplay,
  parseUserDateInput,
  validateWeekInput,
} from '../utils/lessonSchedule.js';

export default function ScheduleFields({
  weekValue,
  teachingDateInput,
  weekError,
  dateError,
  schoolYearStartDate,
  disabled = false,
  onChangeWeek,
  onChangeTeachingDateInput,
}) {
  const nativePickerRef = useRef(null);

  const weekCheck = validateWeekInput(weekValue);
  const dateCheck = parseUserDateInput(teachingDateInput);
  const validWeek = weekCheck.ok ? weekCheck.week : null;
  const validIsoDate = dateCheck.ok ? dateCheck.iso : null;

  const computedWeek =
    schoolYearStartDate && validIsoDate
      ? computeSchoolWeekFromDate(validIsoDate, schoolYearStartDate)
      : null;

  const showWeekSuggestion =
    Boolean(schoolYearStartDate && validIsoDate && computedWeek !== null && validWeek === null && !weekValue);

  const showMismatchWarning =
    Boolean(
      schoolYearStartDate &&
        validIsoDate &&
        validWeek !== null &&
        computedWeek !== null &&
        computedWeek !== validWeek,
    );

  return (
    <div className="schedule-fields-group">
      <div className="form-grid-two">
        <div className="form-field">
          <label htmlFor="lesson-week-input">
            <span>Tuần (không bắt buộc)</span>
          </label>
          <div className="schedule-input-wrap">
            <input
              id="lesson-week-input"
              type="text"
              inputMode="numeric"
              value={weekValue}
              disabled={disabled}
              placeholder="Chưa xác định (1–35)"
              onChange={(e) => onChangeWeek(e.target.value)}
              aria-invalid={Boolean(weekError)}
            />
            {weekValue && !disabled && (
              <button
                type="button"
                className="schedule-clear-btn"
                onClick={() => onChangeWeek('')}
                aria-label="Xóa tuần học"
                title="Đặt về Chưa xác định"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {weekError && (
            <span className="field-error" role="alert">
              {weekError}
            </span>
          )}
          {showWeekSuggestion && (
            <button
              type="button"
              className="schedule-week-suggest-btn"
              onClick={() => onChangeWeek(String(computedWeek))}
            >
              <Sparkles size={12} /> Gợi ý theo lịch năm học: <strong>Tuần {computedWeek}?</strong> (Bấm để áp dụng)
            </button>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="lesson-teaching-date-input">
            <span>Ngày dạy (không bắt buộc)</span>
          </label>
          <div className="schedule-input-wrap">
            <input
              id="lesson-teaching-date-input"
              type="text"
              value={teachingDateInput}
              disabled={disabled}
              placeholder="dd/mm/yyyy"
              onChange={(e) => onChangeTeachingDateInput(e.target.value)}
              aria-invalid={Boolean(dateError)}
            />
            {teachingDateInput && !disabled && (
              <button
                type="button"
                className="schedule-clear-btn"
                onClick={() => onChangeTeachingDateInput('')}
                aria-label="Xóa ngày dạy"
                title="Xóa ngày dạy"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              className="schedule-picker-trigger"
              disabled={disabled}
              aria-label="Chọn ngày dạy trên lịch"
              title="Mở lịch chọn ngày"
              onClick={() => {
                const el = nativePickerRef.current;
                if (!el) return;
                if (typeof el.showPicker === 'function') el.showPicker();
                else el.focus();
              }}
            >
              <Calendar size={15} />
            </button>
            <input
              ref={nativePickerRef}
              type="date"
              className="visually-hidden-date-picker"
              tabIndex={-1}
              min="2020-01-01"
              max="2100-12-31"
              value={validIsoDate || ''}
              onChange={(e) => {
                const iso = e.target.value;
                onChangeTeachingDateInput(iso ? formatIsoToDisplay(iso) : '');
              }}
              aria-hidden="true"
            />
          </div>
          {dateError && (
            <span className="field-error" role="alert">
              {dateError}
            </span>
          )}
        </div>
      </div>

      {showMismatchWarning && (
        <p className="schedule-mismatch-warning" role="status">
          <AlertTriangle size={14} />
          <span>
            Ngày dạy không nằm trong <strong>Tuần {validWeek}</strong> theo lịch năm học (lịch gợi ý Tuần {computedWeek}). Bạn vẫn có thể lưu nếu muốn.
          </span>
        </p>
      )}
    </div>
  );
}
