import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileText,
  PackageCheck,
  PackageX,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

const MATERIAL_TYPES = [
  'Thiết bị dạy học',
  'Học liệu in',
  'Dụng cụ học tập',
  'Khác',
];

function isAvailable(material) {
  return typeof material.available === 'boolean'
    ? material.available
    : material.status === 'available';
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialChecklist({
  lesson,
  materials,
  preparedItems,
  checkedCount,
  totalCount,
  progress,
  saveError,
  metadataSaveError,
  onToggleMaterial,
  onAddManualMaterial,
  onDeleteManualMaterial,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState(MATERIAL_TYPES[0]);

  function cancelAdd() {
    setIsAdding(false);
    setName('');
    setType(MATERIAL_TYPES[0]);
  }

  function submitMaterial(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onAddManualMaterial({ name: trimmedName, type });
    cancelAdd();
  }

  return (
    <aside className="review-rail" id="checklist">
      <div className="rail-header">
        <div>
          <span className="rail-kicker">TRƯỚC GIỜ LÊN LỚP</span>
          <h2>Checklist học liệu cần chuẩn bị</h2>
        </div>
        <span className="rail-readonly">Tự tick</span>
      </div>

      <section className="progress-card">
        <div
          className="progress-ring"
          style={{ '--progress': `${progress}%` }}
          role="progressbar"
          aria-label="Tiến độ chuẩn bị học liệu"
          aria-valuemin={0}
          aria-valuemax={totalCount}
          aria-valuenow={checkedCount}
        >
          <div className="progress-ring-inner">
            <strong>{progress}%</strong>
            <small>đã chuẩn bị</small>
          </div>
        </div>
        <strong className="progress-count">{checkedCount}/{totalCount} học liệu đã chuẩn bị</strong>
        <span className="progress-caption">Tick sau khi chuẩn bị xong · mục tiêu dưới 2 phút/bài</span>
        <div className="progress-line"><span style={{ width: `${progress}%` }} /></div>
      </section>

      <section className="checklist-section">
        <div className="checklist-section-heading">
          <h3>Học liệu cần dùng</h3>
          <span>{totalCount} học liệu</span>
        </div>
        <div className="checklist-items">
          {materials.map((material, index) => {
            const checked = Boolean(preparedItems[index]);
            const available = isAvailable(material);
            const isManual = material.source === 'manual';
            const isUploaded = material.source === 'device';
            return (
              <div className={`checklist-item-row${checked ? ' checked' : ''}`} key={material.id || material.name}>
                <label className="checklist-item preparation-item">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleMaterial(index)}
                    aria-label={`Đã chuẩn bị: ${material.name}`}
                  />
                  <span className="custom-checkbox" aria-hidden="true">
                    {checked && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span className="preparation-label">
                    <strong>{material.name}</strong>
                    <small>{material.type}{isUploaded && material.size ? ` · ${formatFileSize(material.size)}` : ''}</small>
                    <span className="preparation-badges">
                      <span className={`preparation-source-status ${available ? 'available' : 'missing'}`}>
                        {available
                          ? <><PackageCheck size={12} /> Mẫu: có sẵn</>
                          : <><PackageX size={12} /> Mẫu: chưa có</>}
                      </span>
                      {isManual && (
                        <span className="preparation-source-status manual">
                          <FileText size={12} /> Thêm thủ công
                        </span>
                      )}
                      {isUploaded && (
                        <span className="preparation-source-status uploaded">
                          <FileText size={12} /> Tệp đã thêm
                        </span>
                      )}
                    </span>
                  </span>
                </label>
                {isManual && (
                  <button
                    type="button"
                    className="delete-material-button"
                    onClick={() => onDeleteManualMaterial(material.id)}
                    aria-label={`Xóa học liệu ${material.name}`}
                    title="Xóa học liệu"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="add-manual-material-button"
          onClick={() => setIsAdding(true)}
          hidden={isAdding}
        >
          <Plus size={14} /> Thêm học liệu
        </button>
        {isAdding && (
          <form className="manual-material-form" onSubmit={submitMaterial}>
            <label className="manual-material-field">
              <span>Tên học liệu <b>*</b></span>
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nhập tên học liệu"
                required
              />
            </label>
            <label className="manual-material-field">
              <span>Loại học liệu</span>
              <select value={type} onChange={(event) => setType(event.target.value)}>
                {MATERIAL_TYPES.map((materialType) => (
                  <option key={materialType} value={materialType}>{materialType}</option>
                ))}
              </select>
            </label>
            <div className="manual-material-actions">
              <button type="submit" className="manual-material-submit" disabled={!name.trim()}>
                <Plus size={13} /> Thêm
              </button>
              <button type="button" className="manual-material-cancel" onClick={cancelAdd}>
                <X size={13} /> Hủy
              </button>
            </div>
          </form>
        )}
        <p className="checklist-footnote">
          {totalCount === 0
            ? 'Chưa có học liệu để checklist.'
            : checkedCount === totalCount
              ? 'Đã xác nhận đã chuẩn bị đủ học liệu cho bài này.'
              : 'Tick sau khi giảng viên đã chuẩn bị xong từng học liệu.'}
        </p>
      </section>

      {(saveError || metadataSaveError) && (
        <p className="save-error" role="alert">
          Không lưu được thay đổi trên thiết bị này. Vui lòng kiểm tra cài đặt trình duyệt.
        </p>
      )}

      <div className="rail-note">
        <AlertCircle size={15} />
        <p>
          <strong>Trạng thái do giảng viên xác nhận</strong>
          {lesson.fileId
            ? 'Tệp giáo án được lưu trên thiết bị; học liệu do giảng viên bổ sung và tự xác nhận chuẩn bị.'
            : '“Mẫu: có/chưa có” là thông tin đọc từ dữ liệu mẫu; tick “đã chuẩn bị” được lưu riêng theo từng giáo án trên thiết bị.'}
        </p>
      </div>

      <div className="rail-bottom">
        <span className="rail-privacy-dot" />
        Không cần tài khoản · Không gửi dữ liệu đi
      </div>
    </aside>
  );
}
