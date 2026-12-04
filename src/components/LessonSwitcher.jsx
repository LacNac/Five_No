import { ArrowLeftRight } from 'lucide-react';

export default function LessonSwitcher({ lessons, activeLessonId, onChange }) {
  return (
    <label className="lesson-switcher" aria-label="Chọn giáo án mẫu">
      <ArrowLeftRight size={13} aria-hidden="true" />
      <select
        value={activeLessonId}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Chọn giáo án mẫu"
      >
        {lessons.map((lesson) => (
          <option value={lesson.id} key={lesson.id}>
            {lesson.title} · {lesson.subject} · Lớp {lesson.grade}
          </option>
        ))}
      </select>
    </label>
  );
}
