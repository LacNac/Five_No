import { useEffect, useRef, useState } from 'react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FileText,
  Presentation,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

function sanitizeHtml(dirtyHtml) {
  const doc = new DOMParser().parseFromString(dirtyHtml, 'text/html');
  const blockedTags = doc.querySelectorAll('script, style, iframe, object, embed, link, meta');
  blockedTags.forEach((el) => el.remove());
  doc.body.querySelectorAll('*').forEach((el) => {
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

function buildDocxSrcDoc(styleHtml, bodyHtml, isMammoth) {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${styleHtml || ''}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #eef0f5;
      color: #111827;
      font-family: 'Google Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .doc-stage { padding: 20px 16px; display: flex; justify-content: center; }
    .docx-wrapper {
      background: transparent !important;
      padding: 0 !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      width: 100%;
    }
    .docx-wrapper > section.docx {
      max-width: 100% !important;
      background: #ffffff !important;
      border-radius: 6px !important;
      box-shadow: 0 2px 10px rgba(16, 24, 40, 0.08) !important;
      overflow-x: auto !important;
    }
    .mammoth-page {
      width: min(780px, 100%);
      background: #ffffff;
      border-radius: 6px;
      box-shadow: 0 2px 10px rgba(16, 24, 40, 0.08);
      padding: 24px 28px;
      font-size: 14px;
      line-height: 1.65;
      overflow-x: auto;
    }
    .mammoth-page table, .docx-wrapper table { border-collapse: collapse; max-width: 100% !important; }
    .mammoth-page td, .mammoth-page th { border: 1px solid #d1d5db; padding: 6px 8px; }
    .mammoth-page img, .docx-wrapper img { max-width: 100% !important; height: auto !important; }
    @media (max-width: 640px) {
      .doc-stage {
        padding: 6px !important;
      }
      .docx-wrapper > section.docx {
        width: 100% !important;
        min-width: 0 !important;
        min-height: auto !important;
        padding: 14px 10px !important;
        margin: 0 !important;
      }
      .mammoth-page {
        padding: 14px 12px !important;
        font-size: 12.5px !important;
        line-height: 1.5 !important;
      }
      .docx-wrapper p,
      .docx-wrapper span,
      .docx-wrapper li {
        max-width: 100% !important;
        font-size: 12.5px !important;
        line-height: 1.45 !important;
        overflow-wrap: anywhere !important;
      }
      .docx-wrapper section.docx > p:first-child span,
      .docx-wrapper h1,
      .docx-wrapper h1 span,
      .mammoth-page h1 {
        font-size: 15px !important;
        line-height: 1.35 !important;
      }
      .docx-wrapper section.docx > p:nth-child(2) span,
      .docx-wrapper h2,
      .docx-wrapper h2 span,
      .mammoth-page h2 {
        font-size: 13.5px !important;
        line-height: 1.35 !important;
      }
      .docx-wrapper table,
      .mammoth-page table {
        width: 100% !important;
        table-layout: fixed !important;
      }
      .docx-wrapper td,
      .docx-wrapper th,
      .mammoth-page td,
      .mammoth-page th {
        width: auto !important;
        min-width: 0 !important;
        padding: 5px 6px !important;
        font-size: 12px !important;
        line-height: 1.4 !important;
        word-break: break-word !important;
        overflow-wrap: anywhere !important;
      }
      .docx-wrapper td span,
      .docx-wrapper td p,
      .docx-wrapper th span,
      .docx-wrapper th p {
        font-size: 12px !important;
        line-height: 1.4 !important;
      }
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

function DocxViewer({ file, fileName, onError }) {
  const [srcDoc, setSrcDoc] = useState('');
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    setSrcDoc('');

    (async () => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        if (cancelled) return;
        try {
          const docxMod = await import('docx-preview');
          const renderAsync = docxMod.renderAsync || docxMod.default?.renderAsync;
          if (typeof renderAsync !== 'function') throw new Error('renderAsync unavailable');
          const styleBox = document.createElement('div');
          const bodyBox = document.createElement('div');
          await renderAsync(arrayBuffer, bodyBox, styleBox, {
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: true,
            breakPages: true,
            useBase64URL: true,
          });
          if (cancelled) return;
          if (!bodyBox.innerHTML.trim()) throw new Error('Empty DOCX');
          setSrcDoc(buildDocxSrcDoc(styleBox.innerHTML, bodyBox.innerHTML, false));
        } catch {
          const mammothMod = await import('mammoth');
          const mammoth = mammothMod.default || mammothMod;
          const convertToHtml = mammoth.convertToHtml || mammothMod.convertToHtml;
          if (typeof convertToHtml !== 'function') throw new Error('mammoth unavailable');
          const res = await convertToHtml({ arrayBuffer });
          if (cancelled) return;
          const safe = sanitizeHtml(res.value || '');
          setSrcDoc(buildDocxSrcDoc('', safe || '<p>(Tài liệu trống)</p>', true));
        }
      } catch (err) {
        if (!cancelled) onError?.(err);
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file, onError]);

  if (rendering) {
    return <div className="doc-viewer-skeleton" aria-label="Đang vẽ tài liệu DOCX" />;
  }

  return (
    <iframe
      srcDoc={srcDoc}
      title={fileName}
      sandbox="allow-same-origin"
      className="doc-page-iframe"
    />
  );
}

function PdfViewer({ file, fileName, blobUrl, onError }) {
  const containerRef = useRef(null);
  const [rendering, setRendering] = useState(true);
  const [useIframeFallback, setUseIframeFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let pdfDoc = null;
    setRendering(true);
    setUseIframeFallback(false);

    (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        const arrayBuffer = await file.arrayBuffer();
        if (cancelled) return;

        pdfDoc = await pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer),
        }).promise;
        if (!pdfDoc || pdfDoc.numPages < 1) throw new Error('Empty PDF');

        const container = containerRef.current;
        if (!container || cancelled) return;
        container.innerHTML = '';

        const dpr = window.devicePixelRatio || 1;
        const targetWidth = Math.max(260, (container.clientWidth || 760) - 32);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const base = page.getViewport({ scale: 1 });
          const cssScale = Math.min(2, targetWidth / base.width);
          const renderViewport = page.getViewport({ scale: cssScale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(renderViewport.width);
          canvas.height = Math.round(renderViewport.height);
          canvas.className = 'doc-page-pdf-canvas';
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
          if (cancelled) return;
          container.appendChild(canvas);
        }
      } catch (err) {
        console.warn('PDF.js fallback to iframe:', err);
        if (!cancelled) {
          if (blobUrl) setUseIframeFallback(true);
          else onError?.(err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
      if (pdfDoc) pdfDoc.destroy();
    };
  }, [file, blobUrl, onError]);

  if (useIframeFallback && blobUrl) {
    return (
      <iframe
        src={blobUrl}
        title={fileName}
        className="doc-page-iframe"
      />
    );
  }

  return (
    <div className="doc-page-pdf-wrap">
      {rendering && (
        <div className="doc-viewer-skeleton" aria-label="Đang tải các trang PDF" />
      )}
      <div ref={containerRef} className="doc-page-pdf-list" />
    </div>
  );
}

function TextViewer({ file, onError }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    file
      .text()
      .then((content) => {
        if (!cancelled) setText(content);
      })
      .catch((err) => {
        if (!cancelled) onError?.(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [file, onError]);

  if (loading) {
    return <div className="doc-viewer-skeleton" aria-label="Đang đọc văn bản" />;
  }

  return (
    <pre className="doc-page-text-pre">
      {text || '(Tệp văn bản trống)'}
    </pre>
  );
}

function ImageViewer({ fileName, blobUrl }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <div className="doc-page-image-wrap">
      <div className="doc-page-image-toolbar">
        <button
          type="button"
          className="secondary-button doc-zoom-btn"
          onClick={() => setZoomed((z) => !z)}
        >
          {zoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
          <span>{zoomed ? 'Thu nhỏ vừa khung' : 'Phóng to 100%'}</span>
        </button>
      </div>
      <div className={`doc-page-image-stage${zoomed ? ' is-zoomed' : ''}`}>
        <img
          src={blobUrl}
          alt={fileName}
          className={`doc-page-image${zoomed ? ' is-zoomed' : ''}`}
          onClick={() => setZoomed((z) => !z)}
        />
      </div>
    </div>
  );
}

function UnsupportedViewer({ fileName, ext, blobUrl }) {
  const isPpt = ext === 'ppt' || ext === 'pptx';
  const isSheet = ext === 'xls' || ext === 'xlsx';
  const Icon = isPpt ? Presentation : isSheet ? FileSpreadsheet : FileText;

  return (
    <div className="doc-page-unsupported">
      <span className="doc-page-unsupported-icon">
        <Icon size={32} />
      </span>
      <h3>Chưa hỗ trợ xem trực tiếp định dạng này</h3>
      <p>
        Định dạng <strong>.{ext || 'tệp'}</strong> ({fileName}) hiện chưa thể hiển thị trực tiếp trên trình duyệt. Bạn có thể tải xuống để mở bằng ứng dụng trên máy.
      </p>
      {blobUrl && (
        <a href={blobUrl} download={fileName} className="primary-button">
          <Download size={15} /> Tải xuống tệp
        </a>
      )}
    </div>
  );
}

// Registry ánh xạ đuôi tệp / MIME -> component trình xem
const VIEWER_REGISTRY = {
  docx: DocxViewer,
  pdf: PdfViewer,
  txt: TextViewer,
  md: TextViewer,
  png: ImageViewer,
  jpg: ImageViewer,
  jpeg: ImageViewer,
  webp: ImageViewer,
  gif: ImageViewer,
};

const MIME_TO_EXT = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function resolveFileExtension(fileName = '', mimeType = '') {
  const match = String(fileName).toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match) return match[1];
  return MIME_TO_EXT[String(mimeType).toLowerCase()] || '';
}

export function getViewerComponent(fileName = '', mimeType = '') {
  const ext = resolveFileExtension(fileName, mimeType);
  return {
    ext,
    Viewer: VIEWER_REGISTRY[ext] || UnsupportedViewer,
  };
}

export { AlertCircle };
