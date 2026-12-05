import { useEffect, useRef, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import {
  formatIsoToDisplay,
  parseUserDateInput,
} from '../utils/lessonSchedule.js';

export default function DateInputVi({
  label,
  isoValue,
  ariaLabel,
  onChangeIso,
  onInvalidError,
}) {
  const [text, setText] = useState(() => formatIsoToDisplay(isoValue));
  const nativePickerRef = useRef(null);

  useEffect(() => {
    setText(formatIsoToDisplay(isoValue));
  }, [isoValue]);

  function handleTextChange(raw) {
    setText(raw);
    if (!raw.trim()) {
      onInvalidError?.('');
      onChangeIso('');
      return;
    }
    const parsed = parseUserDateInput(raw);
    if (parsed.ok) {
      onInvalidError?.('');
      onChangeIso(parsed.iso || '');
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(raw.trim())) {
      onInvalidError?.(parsed.error);
    } else {
      onInvalidError?.('');
    }
  }

  function handleBlur() {
    if (!text.trim()) {
      onInvalidError?.('');
      return;
    }
    const parsed = parseUserDateInput(text);
    if (!parsed.ok) {
      onInvalidError?.(parsed.error);
    } else {
      onInvalidError?.('');
      setText(formatIsoToDisplay(parsed.iso));
    }
  }

  return (
    <div className="lesson-date-range-field">
      {label && <span>{label}</span>}
      <div className="lesson-date-vi-wrap">
        <input
          type="text"
          value={text}
          placeholder="dd/mm/yyyy"
          aria-label={ariaLabel || label}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
        />
        {text && (
          <button
            type="button"
            className="lesson-date-vi-btn"
            aria-label={`Xóa ${label || 'ngày'}`}
            onClick={() => {
              setText('');
              onInvalidError?.('');
              onChangeIso('');
            }}
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          className="lesson-date-vi-btn"
          aria-label={`Chọn ${label || 'ngày'} trên lịch`}
          onClick={() => {
            const el = nativePickerRef.current;
            if (!el) return;
            if (typeof el.showPicker === 'function') el.showPicker();
            else el.focus();
          }}
        >
          <Calendar size={14} />
        </button>
        <input
          ref={nativePickerRef}
          type="date"
          className="visually-hidden-date-picker"
          tabIndex={-1}
          min="2020-01-01"
          max="2100-12-31"
          value={isoValue || ''}
          onChange={(e) => {
            const nextIso = e.target.value;
            setText(nextIso ? formatIsoToDisplay(nextIso) : '');
            onInvalidError?.('');
            onChangeIso(nextIso);
          }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
