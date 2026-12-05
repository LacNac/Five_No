import {
  formatIsoToDisplay,
  getTodayIsoLocal,
  normalizeStoredDate,
  normalizeStoredWeek,
} from '../utils/lessonSchedule.js';

export default function LessonMeta({
  lesson,
  isIncomplete = false,
  showTeachingDatePrefix = false,
  className = '',
}) {
  const week = normalizeStoredWeek(lesson?.week);
  const teachingDate = normalizeStoredDate(lesson?.teachingDate);
  const todayIso = getTodayIsoLocal();
  const isToday = Boolean(teachingDate && teachingDate === todayIso);
  const isOverdue = Boolean(teachingDate && teachingDate < todayIso && isIncomplete);

  return (
    <span className={`lesson-meta-inline ${className}`.trim()}>
      <span>{lesson?.subject || 'Chưa xác định'}</span>
      <span className="lesson-meta-sep" aria-hidden="true">•</span>
      <span>{lesson?.grade ? `Lớp ${lesson.grade}` : 'Chưa xác định lớp'}</span>
      {week !== null && (
        <>
          <span className="lesson-meta-sep" aria-hidden="true">•</span>
          <span>Tuần {week}</span>
        </>
      )}
      {teachingDate && (
        <>
          <span className="lesson-meta-sep" aria-hidden="true">•</span>
          <span>
            {showTeachingDatePrefix ? 'Ngày dạy ' : ''}
            {formatIsoToDisplay(teachingDate)}
          </span>
        </>
      )}
      {isToday && (
        <span className="lesson-schedule-badge is-today">Hôm nay</span>
      )}
      {isOverdue && (
        <span className="lesson-schedule-badge is-overdue">Quá hạn</span>
      )}
    </span>
  );
}
