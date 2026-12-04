import { useEffect, useRef, useState } from 'react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  Presentation,
  X,
} from 'lucide-react';

const docxHtmlCache = new Map();

export function clearDocumentPreviewCache(materialId) {
  docxHtmlCache.delete(materialId);
}

function sanitizeHtml(dirtyHtml) {
  const doc = new DOMParser().parseFromString(dirtyHtml, 'text/html');
  const blockedTags = doc.querySelectorAll('script, style, iframe, object, embed, link, meta');
  blockedTags.forEach((el) => el.remove());

  const allElements = doc.body.querySelectorAll('*');
  allElements.forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || val.startsWith('javascript:') || val.startsWith('data:text/html')) {
        el.removeAttribute(attr.name);
      }
    }
  });

  return doc.body.innerHTML;
}

function buildDocxSrcDoc(styleHtml, bodyHtml, isMammoth = false) {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
${styleHtml}
<style>
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #eef0f5;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #1e2433;
    overflow-x: hidden;
  }
  .doc-stage {
    padding: 12px;
    box-sizing: border-box;
    max-width: 100%;
  }
  .docx-wrapper {
    background: transparent !important;
    padding: 0 !important;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .docx-wrapper > section.docx {
    width: 100% !important;
    max-width: 100% !important;
    min-height: auto !important;
    padding: 20px 22px !important;
    margin: 0 !important;
    box-sizing: border-box !important;
    background: #fff !important;
    border-radius: 6px !important;
    box-shadow: 0 2px 8px rgba(16, 24, 40, 0.08) !important;
    overflow-x: auto !important;
  }
  .docx-wrapper table,
  .docx-wrapper img {
    max-width: 100% !important;
    height: auto !important;
  }
  ${isMammoth
      ? `.mammoth-page {
          background: #fff;
          border-radius: 6px;
          box-shadow: 0 2px 8px rgba(16, 24, 40, 0.08);
          padding: 18px 20px;
          font-size: 13.5px;
          line-height: 1.6;
          overflow-x: auto;
        }
        .mammoth-page table { border-collapse: collapse; width: 100%; margin: 8px 0; }
        .mammoth-page td, .mammoth-page th { border: 1px solid #d5dbe8; padding: 6px 8px; }
        .mammoth-page img { max-width: 100%; height: auto; }`
      : ''
    }
</style>
</head>
<body>
  <div class="doc-stage">
    ${isMammoth ? `<div class="mammoth-page">${bodyHtml}</div>` : bodyHtml}
  </div>
</body>
</html>`;
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileKind(fileName) {
  if (/\.(png|jpg|jpeg|gif|webp)$/i.test(fileName)) return { key: 'img', label: 'ẢNH' };
  if (/\.pdf$/i.test(fileName)) return { key: 'pdf', label: 'PDF' };
  if (/\.pptx$/i.test(fileName)) return { key: 'ppt', label: 'PPTX' };
  if (/\.ppt$/i.test(fileName)) return { key: 'ppt', label: 'PPT' };
  if (/\.docx$/i.test(fileName)) return { key: 'doc', label: 'DOCX' };
  if (/\.doc$/i.test(fileName)) return { key: 'doc', label: 'DOC' };
  if (/\.xlsx?$/i.test(fileName)) return { key: 'xls', label: 'XLS' };
  return { key: 'file', label: 'TỆP' };
}

function FileKindIcon({ kindKey, size = 20 }) {
  if (kindKey === 'img') return <FileImage size={size} />;
  if (kindKey === 'ppt') return <Presentation size={size} />;
  if (kindKey === 'pdf' || kindKey === 'xls') return <FileSpreadsheet size={size} />;
  return <FileText size={size} />;
}

export default function InlineDocumentViewer({
  material,
  onLoadMaterialFile,
  onClose,
}) {
  const fileName = material.fileName || material.name || 'Tài liệu đính kèm';
  const kind = getFileKind(fileName);

  // Chỉ dựa vào tên file để tránh effect bị chạy lại do mimeType đổi
  const isDocx = /\.docx$/i.test(fileName);
  const isPdf = kind.key === 'pdf';
  const isImage = kind.key === 'img';
  const isUnsupportedInline = !isDocx && !isPdf && !isImage;

  const [blobUrl, setBlobUrl] = useState('');
  const [loadedFile, setLoadedFile] = useState(null);
  const [docxSrcDoc, setDocxSrcDoc] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPdfRendering, setIsPdfRendering] = useState(false);
  const [usePdfIframeFallback, setUsePdfIframeFallback] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const pdfCanvasContainerRef = useRef(null);

  // Giữ hàm tải file mới nhất mà không làm effect chạy lại khi component cha render
  const loadFileRef = useRef(onLoadMaterialFile);
  loadFileRef.current = onLoadMaterialFile;

  // 1. Đọc file đã lưu, tạo blob URL, vẽ DOCX
  useEffect(() => {
    let cancelled = false;
    let createdUrl = '';

    setIsLoading(true);
    setErrorMsg('');
    setBlobUrl('');
    setLoadedFile(null);
    setDocxSrcDoc('');
    setIsPdfRendering(false);
    setUsePdfIframeFallback(false);

    const loadAndRender = async () => {
      try {
        if (!loadFileRef.current) {
          throw new Error('Không hỗ trợ đọc tệp');
        }
        const file = await loadFileRef.current(material.id);
        if (cancelled) return;
        if (!file) {
          setErrorMsg('Không thể hiển thị tài liệu này');
          return;
        }

        setLoadedFile(file);

        // Ép đúng MIME cho PDF để tải xuống/mở tab mới hoạt động đúng
        const blobForUrl =
          isPdf && file.type !== 'application/pdf'
            ? new Blob([await file.arrayBuffer()], { type: 'application/pdf' })
            : file;

        if (cancelled) return;
        createdUrl = URL.createObjectURL(blobForUrl);
        setBlobUrl(createdUrl);

        if (isDocx) {
          const cachedSrcDoc = docxHtmlCache.get(material.id);
          if (cachedSrcDoc) {
            setDocxSrcDoc(cachedSrcDoc);
            return;
          }

          const arrayBuffer = await file.arrayBuffer();
          if (cancelled) return;

          try {
            const docxPreviewMod = await import('docx-preview');
            const renderAsync =
              docxPreviewMod.renderAsync || docxPreviewMod.default?.renderAsync;
            if (typeof renderAsync !== 'function') {
              throw new Error('renderAsync unavailable');
            }
            if (cancelled) return;

            const styleContainer = document.createElement('div');
            const bodyContainer = document.createElement('div');

            await renderAsync(arrayBuffer, bodyContainer, styleContainer, {
              inWrapper: true,
              ignoreWidth: true,
              ignoreHeight: true,
              breakPages: true,
              useBase64URL: true,
            });

            if (cancelled) return;
            if (!bodyContainer.innerHTML.trim()) {
              throw new Error('Empty docx-preview output');
            }

            const srcDoc = buildDocxSrcDoc(
              styleContainer.innerHTML,
              bodyContainer.innerHTML,
              false,
            );
            docxHtmlCache.set(material.id, srcDoc);
            setDocxSrcDoc(srcDoc);
          } catch {
            // Dự phòng: mammoth + làm sạch HTML
            const mammothMod = await import('mammoth/mammoth.browser');
            const mammoth = mammothMod.default || mammothMod;
            const convertToHtml = mammoth.convertToHtml;
            if (typeof convertToHtml !== 'function') {
              throw new Error('mammoth unavailable');
            }
            const result = await convertToHtml({ arrayBuffer });
            if (cancelled) return;

            const safeHtml = sanitizeHtml(result.value || '');
            const srcDoc = buildDocxSrcDoc(
              '',
              safeHtml || '<p>(Tài liệu trống)</p>',
              true,
            );
            docxHtmlCache.set(material.id, srcDoc);
            setDocxSrcDoc(srcDoc);
          }
        }
      } catch (err) {
        console.warn('PDF.js render failed, falling back to iframe:', err);
        if (!cancelled) {
          setUsePdfIframeFallback(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadAndRender();

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [material.id, isDocx, isPdf]);

  // 2. Vẽ PDF bằng pdf.js
  useEffect(() => {
    if (!isPdf || isLoading || errorMsg || !loadedFile) return undefined;

    let cancelled = false;
    let pdfDoc = null;

    const renderPdfPages = async () => {
      try {
        setIsPdfRendering(true);

        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

        const arrayBuffer = await loadedFile.arrayBuffer();
        if (cancelled) return;

        pdfDoc = await pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer),
        }).promise;
        if (!pdfDoc || pdfDoc.numPages < 1) {
          throw new Error('Empty PDF');
        }
        const container = pdfCanvasContainerRef.current;
        if (!container || cancelled) return;
        container.innerHTML = '';

        const dpr = window.devicePixelRatio || 1;
        const containerWidth = container.clientWidth || 280;
        const targetWidth = Math.max(160, containerWidth - 24);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const cssScale = Math.min(1.8, targetWidth / baseViewport.width);
          const renderViewport = page.getViewport({ scale: cssScale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(renderViewport.width);
          canvas.height = Math.round(renderViewport.height);
          canvas.className = 'inline-pdf-canvas-page';
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
          if (cancelled) return;
          container.appendChild(canvas);
        }
      } catch (err) {
        console.warn('PDF.js render failed, falling back to object/iframe:', err);
        if (!cancelled) {
          setUsePdfIframeFallback(true);
        }
      } finally {
        if (!cancelled) setIsPdfRendering(false);
      }
    };

    renderPdfPages();
    return () => {
      cancelled = true;
      if (pdfDoc) pdfDoc.destroy();
    };
  }, [isPdf, isLoading, errorMsg, loadedFile, material.id]);

  return (
    <div
      className="inline-file-preview"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="inline-preview-header">
        <div className="inline-preview-title">
          <span className={`file-preview-kind-pill kind-${kind.key}`}>
            {kind.label}
          </span>
          <strong title={fileName}>{fileName}</strong>
        </div>
        <button
          type="button"
          className="inline-preview-close"
          onClick={onClose}
          aria-label="Đóng khung xem tệp"
          title="Đóng"
        >
          <X size={14} />
        </button>
      </div>

      <div className="inline-preview-body">
        {(isLoading || isPdfRendering) && (
          <div className="inline-preview-state">
            <Loader2 size={18} className="material-thumb-spinner" />
            <span>Đang tải tài liệu...</span>
          </div>
        )}

        {!isLoading && errorMsg && (
          <div className="inline-preview-state is-error">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
            {blobUrl && (
              <a
                href={blobUrl}
                download={fileName}
                className="inline-preview-primary-btn"
              >
                <Download size={14} /> Tải xuống
              </a>
            )}
          </div>
        )}

        {!isLoading && !errorMsg && isDocx && docxSrcDoc && (
          <iframe
            srcDoc={docxSrcDoc}
            title={fileName}
            sandbox="allow-same-origin"
            className="inline-docx-iframe"
          />
        )}

        {!isLoading && !errorMsg && isImage && blobUrl && (
          <div className="inline-preview-image-box">
            <img src={blobUrl} alt={fileName} className="inline-preview-image" />
          </div>
        )}

        {!isLoading && !errorMsg && isPdf && !usePdfIframeFallback && (
          <div ref={pdfCanvasContainerRef} className="inline-pdf-canvas-list" />
        )}

        {!isLoading && !errorMsg && isPdf && usePdfIframeFallback && blobUrl && (
          <object
            data={blobUrl}
            type="application/pdf"
            aria-label={fileName}
            className="inline-preview-pdf"
          >
            <iframe
              src={blobUrl}
              title={fileName}
              className="inline-preview-pdf"
            />
          </object>
        )}

        {!isLoading && !errorMsg && isUnsupportedInline && (
          <div className="inline-preview-doc">
            <div className="inline-preview-doc-row">
              <span className={`inline-preview-doc-icon kind-${kind.key}`}>
                <FileKindIcon kindKey={kind.key} size={22} />
              </span>
              <div className="inline-preview-doc-meta">
                <strong title={fileName}>{fileName}</strong>
                <span>
                  {kind.label}
                  {material.size ? ` · ${formatFileSize(material.size)}` : ''}
                </span>
                <small className="inline-preview-unsupported-note">
                  {kind.key === 'ppt'
                    ? 'Chưa hỗ trợ xem trực tiếp tệp PPTX'
                    : 'Chưa hỗ trợ xem trực tiếp định dạng tệp này'}
                </small>
              </div>
            </div>
          </div>
        )}
      </div>

      {blobUrl && !errorMsg && (
        <div className="inline-preview-footer">
          <a
            href={blobUrl}
            download={fileName}
            className="inline-preview-primary-btn"
          >
            <Download size={13} /> Tải xuống
          </a>
          <button
            type="button"
            className="inline-preview-secondary-btn"
            onClick={() =>
              window.open(blobUrl, '_blank', 'noopener,noreferrer')
            }
          >
            <ExternalLink size={13} /> Mở trong tab mới
          </button>
        </div>
      )}
    </div>
  );
}
