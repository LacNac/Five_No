import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Presentation,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import InlineDocumentViewer from './InlineDocumentViewer';

const ALLOWED_FILE_REGEX = /\.(pdf|doc|docx|ppt|pptx|png|jpg|jpeg)$/i;
const IMAGE_FILE_REGEX = /\.(png|jpg|jpeg|gif|webp)$/i;
const PDF_FILE_REGEX = /\.pdf$/i;

const MATERIAL_TYPES = [
  'Thiết bị dạy học',
  'Học liệu in',
  'Dụng cụ học tập',
  'Khác',
];

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileDisplayName(material) {
  return material.fileName || material.name || 'Tài liệu đính kèm';
}

function getFileKind(material) {
  const fileName = getFileDisplayName(material);
  if (IMAGE_FILE_REGEX.test(fileName)) return { key: 'img', label: 'ẢNH' };
  if (PDF_FILE_REGEX.test(fileName)) return { key: 'pdf', label: 'PDF' };
  if (/\.pptx?$/i.test(fileName)) return { key: 'ppt', label: 'PPTX' };
  if (/\.docx?$/i.test(fileName)) return { key: 'doc', label: 'DOCX' };
  return { key: 'file', label: 'TỆP' };
}

function FileKindIcon({ kindKey, size = 18 }) {
  if (kindKey === 'img') return <FileImage size={size} />;
  if (kindKey === 'ppt') return <Presentation size={size} />;
  if (kindKey === 'pdf') return <FileSpreadsheet size={size} />;
  return <FileText size={size} />;
}

function MaterialThumbnail({
  material,
  isExpanded,
  onLoadMaterialFile,
  onClickThumbnail,
}) {
  const kind = getFileKind(material);
  const isImage = kind.key === 'img';
  const isDoc = kind.key === 'doc';
  const displayName = getFileDisplayName(material);

  const [thumbUrl, setThumbUrl] = useState('');
  const [isLoadingThumb, setIsLoadingThumb] = useState(isImage);

  useEffect(() => {
    if (!isImage || !onLoadMaterialFile) {
      setIsLoadingThumb(false);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = '';
    setIsLoadingThumb(true);

    onLoadMaterialFile(material.id)
      .then((file) => {
        if (cancelled || !file) return;
        objectUrl = URL.createObjectURL(file);
        setThumbUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setThumbUrl('');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingThumb(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isImage, material.id, onLoadMaterialFile]);

  const tooltip = isDoc
    ? `${isExpanded ? 'Đóng' : 'Xem trước'} ${displayName} ngay bên dưới`
    : `Mở ${displayName} ở trang mới`;

  return (
    <button
      type="button"
      className={`material-thumb-button kind-${kind.key}${isExpanded ? ' is-expanded' : ''}`}
      onClick={() => onClickThumbnail(material)}
      aria-expanded={isDoc ? isExpanded : undefined}
      aria-label={tooltip}
      title={tooltip}
    >
      {isImage && isLoadingThumb ? (
        <Loader2 size={16} className="material-thumb-spinner" />
      ) : isImage && thumbUrl ? (
        <img src={thumbUrl} alt={displayName} className="material-thumb-img" />
      ) : (
        <span className="material-thumb-fallback">
          <FileKindIcon kindKey={kind.key} size={16} />
          <small>{kind.label}</small>
        </span>
      )}
    </button>
  );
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
  materialDeleteError,
  onToggleMaterial,
  onAddManualMaterial,
  onLoadMaterialFile,
  onOpenMaterial,
  isUploading,
  uploadError,
  deletingMaterialId,
  onRequestDeleteMaterial,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState(MATERIAL_TYPES[0]);
  const [customType, setCustomType] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [expandedMaterialId, setExpandedMaterialId] = useState(null);
  const attachInputRef = useRef(null);
  const customTypeInputRef = useRef(null);

  const isOtherType = type === 'Khác';
  const canSubmit =
    Boolean(name.trim()) &&
    (!isOtherType || Boolean(customType.trim())) &&
    !isUploading;

  useEffect(() => {
    if (
      expandedMaterialId &&
      !materials.some((material) => material.id === expandedMaterialId)
    ) {
      setExpandedMaterialId(null);
    }
  }, [expandedMaterialId, materials]);

  function handleThumbnailClick(material) {
    const kind = getFileKind(material);
    if (kind.key === 'doc') {
      setExpandedMaterialId((current) =>
        current === material.id ? null : material.id,
      );
      return;
    }
    onOpenMaterial(material);
  }

  function cancelAdd() {
    setIsAdding(false);
    setName('');
    setType(MATERIAL_TYPES[0]);
    setCustomType('');
    setSelectedFile(null);
    setFileError('');
    setIsDragOver(false);
    if (attachInputRef.current) attachInputRef.current.value = '';
  }

  function handleTypeChange(nextType) {
    setType(nextType);
    if (nextType !== 'Khác') {
      setCustomType('');
    } else {
      window.requestAnimationFrame(() => {
        customTypeInputRef.current?.focus();
      });
    }
  }

  function handleSelectAttachedFile(file) {
    if (!file) return;
    if (!ALLOWED_FILE_REGEX.test(file.name)) {
      setFileError('Chỉ hỗ trợ tệp .pdf, .doc, .docx, .ppt, .pptx, .png, .jpg');
      return;
    }
    setFileError('');
    setSelectedFile(file);
  }

  function clearAttachedFile() {
    setSelectedFile(null);
    setFileError('');
    if (attachInputRef.current) attachInputRef.current.value = '';
  }

  async function submitMaterial(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedCustomType = customType.trim();
    if (!trimmedName || (isOtherType && !trimmedCustomType) || isUploading) return;
    const resolvedType = isOtherType ? trimmedCustomType : type;
    const saved = await onAddManualMaterial({
      name: trimmedName,
      type: resolvedType,
      file: selectedFile,
    });
    if (saved !== false) {
      cancelAdd();
    }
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
            const isManual = material.source === 'manual';
            const isUploaded = material.source === 'device';
            const hasLocalFile = Boolean(isUploaded || material.hasLocalFile);
            const isExpanded = hasLocalFile && expandedMaterialId === material.id;
            return (
              <div className="checklist-item-group" key={material.id || material.name}>
                <div className={`checklist-item-row${checked ? ' checked' : ''}`}>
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
                      <small>
                        {material.type}
                        {hasLocalFile && material.size
                          ? ` · ${formatFileSize(material.size)}`
                          : ''}
                      </small>
                      {isManual && (
                        <span className="preparation-badges">
                          <span className="preparation-source-status manual">
                            <FileText size={12} /> Thêm thủ công
                          </span>
                        </span>
                      )}
                    </span>
                  </label>

                  <div className="checklist-item-actions">
                    {hasLocalFile && (
                      <MaterialThumbnail
                        material={material}
                        isExpanded={isExpanded}
                        onLoadMaterialFile={onLoadMaterialFile}
                        onClickThumbnail={handleThumbnailClick}
                      />
                    )}
                    <button
                      type="button"
                      className="delete-material-button"
                      disabled={
                        Boolean(
                          deletingMaterialId !== null &&
                            deletingMaterialId !== undefined &&
                            String(deletingMaterialId) === String(material.id),
                        )
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        onRequestDeleteMaterial(material, index);
                      }}
                      aria-label={`Xóa học liệu ${material.name}`}
                      title="Xóa học liệu"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <InlineDocumentViewer
                    material={material}
                    onLoadMaterialFile={onLoadMaterialFile}
                    onClose={() => setExpandedMaterialId(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
        {materialDeleteError && <p className="save-error" role="alert">{materialDeleteError}</p>}
        {uploadError && <p className="save-error" role="alert">{uploadError}</p>}
        {!isAdding && (
          <div className="material-toolbar-actions">
            <button
              type="button"
              className="add-manual-material-button"
              onClick={() => setIsAdding(true)}
            >
              <Plus size={14} /> Thêm học liệu
            </button>
          </div>
        )}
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
              <select value={type} onChange={(event) => handleTypeChange(event.target.value)}>
                {MATERIAL_TYPES.map((materialType) => (
                  <option key={materialType} value={materialType}>{materialType}</option>
                ))}
              </select>
            </label>
            {isOtherType && (
              <label className="manual-material-field">
                <span>Loại học liệu khác <b>*</b></span>
                <input
                  ref={customTypeInputRef}
                  type="text"
                  maxLength={50}
                  value={customType}
                  onChange={(event) => setCustomType(event.target.value)}
                  placeholder="Nhập loại học liệu (ví dụ: Phiếu bài tập, Video minh họa...)"
                  required
                />
              </label>
            )}
            <div className="manual-material-field">
              <span>Tệp đính kèm (tùy chọn)</span>
              <input
                ref={attachInputRef}
                className="visually-hidden-input"
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) handleSelectAttachedFile(file);
                }}
              />
              {!selectedFile ? (
                <div
                  className={`manual-file-dropzone${isDragOver ? ' is-drag-over' : ''}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragOver(false);
                    const file = event.dataTransfer.files?.[0];
                    if (file) handleSelectAttachedFile(file);
                  }}
                >
                  <button
                    type="button"
                    className="manual-file-upload-button"
                    onClick={() => attachInputRef.current?.click()}
                  >
                    <Upload size={13} /> Tải thêm file
                  </button>
                  <span className="manual-file-hint">Kéo thả hoặc chọn PDF, DOCX, PPTX, ảnh</span>
                </div>
              ) : (
                <div className="manual-file-chip">
                  <span className="manual-file-chip-info">
                    <FileText size={14} />
                    <span className="manual-file-chip-name" title={selectedFile.name}>
                      {selectedFile.name}
                    </span>
                    <small>{formatFileSize(selectedFile.size)}</small>
                  </span>
                  <button
                    type="button"
                    className="manual-file-remove-button"
                    onClick={clearAttachedFile}
                    aria-label="Xóa tệp đã chọn"
                    title="Xóa tệp đã chọn"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
              {fileError && <p className="save-error" role="alert">{fileError}</p>}
            </div>
            <div className="manual-material-actions">
              <button type="submit" className="manual-material-submit" disabled={!canSubmit}>
                <Plus size={13} /> {isUploading ? 'Đang lưu...' : 'Thêm'}
              </button>
              <button type="button" className="manual-material-cancel" onClick={cancelAdd} disabled={isUploading}>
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
            : 'Các mục tick “đã chuẩn bị” được lưu riêng theo từng giáo án trên thiết bị.'}
        </p>
      </div>

      <div className="rail-bottom">
        <span className="rail-privacy-dot" />
        Không cần tài khoản · Không gửi dữ liệu đi
      </div>
    </aside>
  );
}
