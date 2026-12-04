import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ClipboardCheck,
  Download,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { getViewerComponent } from './documentViewers/viewerRegistry.jsx';

const MAX_DOCUMENT_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

function formatSize(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return 'Chưa xác định';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(isoString) {
  if (!isoString) return 'Chưa xác định';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Chưa xác định';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LessonDocumentPage({
  lesson,
  origin,
  onLoadFile,
  onReplaceFile,
  onGoToReadiness,
  onGoBack,
}) {
  const [file, setFile] = useState(null);
  const [blobUrl, setBlobUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [renderError, setRenderError] = useState('');
  const [replaceError, setReplaceError] = useState('');
  const [isReplacing, setIsReplacing] = useState(false);

  const replaceInputRef = useRef(null);
  const backLabel =
    origin === 'overview' ? 'Quay lại Tổng quan' : 'Quay lại Giáo án của tôi';

  const loadDocument = useCallback(async () => {
    let cancelled = false;
    let createdUrl = '';

    setIsLoading(true);
    setNotFound(false);
    setRenderError('');
    setFile(null);
    setBlobUrl('');

    try {
      const storageKey = lesson.fileId || lesson.id;
      const loaded = await onLoadFile(storageKey);
      if (cancelled) return;
      if (!loaded) {
        setNotFound(true);
        return;
      }

      const fileName = lesson.fileName || loaded.name || 'tai-lieu';
      const isPdf = /\.pdf$/i.test(fileName) || loaded.type === 'application/pdf';
      const blobForUrl =
        isPdf && loaded.type !== 'application/pdf'
          ? new Blob([await loaded.arrayBuffer()], { type: 'application/pdf' })
          : loaded;

      if (cancelled) return;
      createdUrl = URL.createObjectURL(blobForUrl);
      setFile(loaded);
      setBlobUrl(createdUrl);
    } catch (err) {
      console.error('Lỗi đọc tệp giáo án:', err);
      if (!cancelled) {
        setRenderError('Không thể đọc tệp này từ bộ nhớ trình duyệt.');
      }
    } finally {
      if (!cancelled) setIsLoading(false);
    }

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [lesson.id, lesson.fileId, lesson.fileName, onLoadFile]);

  useEffect(() => {
    let cleanupFn;
    loadDocument().then((fn) => {
      cleanupFn = fn;
    });
    return () => {
      if (typeof cleanupFn === 'function') cleanupFn();
    };
  }, [loadDocument]);

  useEffect(() => () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  }, [blobUrl]);

  const handleReplaceInput = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;

    if (picked.size > MAX_DOCUMENT_FILE_SIZE) {
      setReplaceError('Tệp vượt quá giới hạn 20 MB. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    setReplaceError('');
    setIsReplacing(true);
    try {
      await onReplaceFile(lesson.id, picked);
    } catch (err) {
      console.error('Không thể thay tệp:', err);
      setReplaceError(err?.message || 'Không thể lưu tệp mới trên thiết bị.');
    } finally {
      setIsReplacing(false);
    }
  };

  const displayFileName = lesson.fileName || file?.name || 'Chưa xác định';
  const displayFileSize = formatSize(lesson.fileSize || file?.size);
  const displayUploadedAt = formatDate(lesson.uploadedAt);

  const { ext, Viewer } = getViewerComponent(
    displayFileName,
    lesson.fileMime || file?.type || '',
  );

  return (
    <div className="lesson-doc-page">
      <header className="page-heading doc-page-heading">
        <div className="page-title-wrap">
          <span className="section-index">
            {lesson.subject || 'Chưa xác định'} &bull;{' '}
            {lesson.grade ? `Lớp ${lesson.grade}` : 'Chưa xác định lớp'}
          </span>
          <h1>{lesson.title}</h1>
          <p className="doc-page-subtitle">
            {displayFileName} &bull; {displayFileSize} &bull; Tải lên: {displayUploadedAt}
          </p>
        </div>

        <div className="doc-page-toolbar">
          {blobUrl && (
            <a
              href={blobUrl}
              download={displayFileName}
              className="secondary-button doc-toolbar-btn"
            >
              <Download size={15} />
              <span>Tải xuống</span>
            </a>
          )}
          <button
            type="button"
            className="secondary-button doc-toolbar-btn"
            onClick={() => replaceInputRef.current?.click()}
            disabled={isReplacing}
          >
            <RefreshCw size={15} />
            <span>{isReplacing ? 'Đang thay tệp...' : 'Thay tệp khác'}</span>
          </button>
          <a
            href={`/lessons/${encodeURIComponent(lesson.id)}/readiness?from=${origin}`}
            className="primary-button doc-toolbar-btn"
            onClick={(event) => {
              event.preventDefault();
              onGoToReadiness();
            }}
          >
            <ClipboardCheck size={15} />
            <span>Rà soát sẵn sàng</span>
          </a>
        </div>
      </header>

      <input
        ref={replaceInputRef}
        type="file"
        className="visually-hidden-input"
        accept=".docx,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.pptx,.ppt,.xlsx,.xls,.doc"
        onChange={handleReplaceInput}
      />

      {replaceError && (
        <p className="form-submit-error" role="alert">
          {replaceError}
        </p>
      )}

      <section className="doc-viewer-frame" aria-label="Nội dung tài liệu">
        {isLoading ? (
          <div className="doc-viewer-skeleton-wrap" aria-busy="true">
            <div className="doc-viewer-skeleton" />
            <div className="doc-viewer-skeleton short" />
            <div className="doc-viewer-skeleton tall" />
          </div>
        ) : notFound ? (
          <div className="doc-page-empty-state">
            <AlertCircle size={32} />
            <h3>Không tìm thấy tệp trên thiết bị này</h3>
            <p>
              Tệp có thể đã bị xóa khỏi bộ nhớ trình duyệt hoặc giáo án này thuộc dữ liệu mẫu chưa có tệp đính kèm.
            </p>
            <div className="doc-page-empty-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => replaceInputRef.current?.click()}
                disabled={isReplacing}
              >
                <Upload size={15} /> Tải lại tệp
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={onGoBack}
              >
                <ArrowLeft size={15} /> {backLabel}
              </button>
            </div>
          </div>
        ) : renderError ? (
          <div className="doc-page-empty-state">
            <AlertCircle size={32} />
            <h3>{renderError}</h3>
            <p>Tệp có thể bị hỏng hoặc định dạng không hợp lệ.</p>
            <div className="doc-page-empty-actions">
              {blobUrl && (
                <a
                  href={blobUrl}
                  download={displayFileName}
                  className="primary-button"
                >
                  <Download size={15} /> Tải xuống
                </a>
              )}
              <button
                type="button"
                className="secondary-button"
                onClick={() => replaceInputRef.current?.click()}
              >
                <Upload size={15} /> Chọn tệp khác
              </button>
            </div>
          </div>
        ) : (
          <Viewer
            file={file}
            fileName={displayFileName}
            ext={ext}
            blobUrl={blobUrl}
            onError={() =>
              setRenderError('Không thể hiển thị tài liệu này hoặc tệp bị hỏng.')
            }
          />
        )}
      </section>
    </div>
  );
}
