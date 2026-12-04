import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react';

export default function OutlineSections({ sections, isLoading = false }) {
  const presentCount = sections.filter((section) => section.status === 'present').length;

  return (
    <section className="review-data-card outline-sections-card" aria-labelledby="outline-sections-title">
      <div className="review-data-heading">
        <span className="review-data-icon"><FileText size={16} /></span>
        <h2 id="outline-sections-title">Các đầu mục đã có trong giáo án</h2>
      </div>
      <p className="outline-summary">Đã có <strong>{presentCount}/{sections.length}</strong> đầu mục</p>
      {isLoading ? (
        <p className="review-data-empty">Đang đọc đề mục từ tệp giáo án...</p>
      ) : sections.length ? (
        <ul className="outline-section-list">
          {sections.map((section) => {
            const present = section.status === 'present';
            return (
              <li className={`outline-section-item ${present ? 'present' : 'empty'}`} key={section.id || section.title}>
                <span className="outline-section-icon" aria-hidden="true">
                  {present ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                </span>
                <span className="outline-section-copy">
                  <strong>{section.title}</strong>
                  {section.detail && <small>{section.detail}</small>}
                </span>
                <span className={`outline-section-status ${present ? 'present' : 'empty'}`}>
                  {present ? 'Đã có' : 'Còn thiếu'}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="review-data-empty">Không tìm thấy đề mục trong file</p>
      )}
    </section>
  );
}
