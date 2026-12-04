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

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDocxPageHtml({ title, downloadUrl, styleHtml, bodyHtml, isMammoth }) {
  const safeTitle = escapeHtml(title);
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  ${styleHtml || ''}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #eef0f5;
      color: #1e2433;
      font-family: 'Google Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .viewer-topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: #ffffff;
      border-bottom: 1px solid #e4e8f1;
    }
    .viewer-title {
      font-size: 14px;
      font-weight: 600;
      color: #1e2433;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .viewer-download {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      padding: 7px 14px;
      border-radius: 6px;
      background: #586eb6;
      color: #ffffff;
      font-size: 13px;
      font-weight: 500;
      text-decoration: none;
    }
    .viewer-download:hover { background: #485ca0; }
    .viewer-stage {
      padding: 24px 16px 40px;
      display: flex;
      justify-content: center;
    }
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
      box-shadow: 0 2px 12px rgba(16, 24, 40, 0.08) !important;
      overflow-x: auto !important;
    }
    .mammoth-page {
      width: min(820px, 100%);
      background: #ffffff;
      border-radius: 6px;
      box-shadow: 0 2px 12px rgba(16, 24, 40, 0.08);
      padding: 28px 32px;
      font-size: 14px;
      line-height: 1.65;
      overflow-x: auto;
    }
    .mammoth-page table { border-collapse: collapse; width: 100%; margin: 10px 0; }
    .mammoth-page td, .mammoth-page th { border: 1px solid #d5dbe8; padding: 6px 8px; }
    .mammoth-page img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <header class="viewer-topbar">
    <span class="viewer-title" title="${safeTitle}">${safeTitle}</span>
    <a class="viewer-download" href="${downloadUrl}" download="${safeTitle}">Tải xuống</a>
  </header>
  <main class="viewer-stage">
    ${isMammoth ? `<div class="mammoth-page">${bodyHtml}</div>` : bodyHtml}
  </main>
</body>
</html>`;
}

/**
 * Mở học liệu ở một tab/trang mới của trình duyệt.
 */
export async function openMaterialInNewTab({
  material,
  getFileLocally,
  objectUrlsSet,
}) {
  const fileName = material.fileName || material.name || 'Tài liệu';
  const documentTab = window.open('', '_blank');
  if (!documentTab) {
    throw new Error('Trình duyệt đã chặn cửa sổ xem tài liệu. Hãy cho phép mở cửa sổ bật lên rồi thử lại.');
  }

  documentTab.opener = null;
  documentTab.document.title = fileName;
  documentTab.document.body.innerHTML =
    '<p style="font-family:\'Google Sans\',sans-serif;padding:24px;color:#4a566c;">Đang mở tài liệu...</p>';

  try {
    const file = await getFileLocally(material.id);
    if (!file) {
      throw new Error('Không tìm thấy tệp đã lưu trên thiết bị.');
    }

    const isPdf = /\.pdf$/i.test(fileName) || file.type === 'application/pdf';
    const isImage = /\.(png|jpg|jpeg|gif|webp)$/i.test(fileName) || (file.type || '').startsWith('image/');
    const isDocx = /\.docx$/i.test(fileName);

    if (isPdf) {
      const pdfBlob =
        file.type === 'application/pdf'
          ? file
          : new Blob([await file.arrayBuffer()], { type: 'application/pdf' });
      const url = URL.createObjectURL(pdfBlob);
      objectUrlsSet?.add(url);
      if (!documentTab.closed) documentTab.location.replace(url);
      return;
    }

    if (isImage) {
      const url = URL.createObjectURL(file);
      objectUrlsSet?.add(url);
      if (!documentTab.closed) documentTab.location.replace(url);
      return;
    }

    const downloadUrl = URL.createObjectURL(file);
    objectUrlsSet?.add(downloadUrl);

    if (isDocx) {
      const arrayBuffer = await file.arrayBuffer();
      let html = '';
      try {
        const docxPreviewMod = await import('docx-preview');
        const renderAsync =
          docxPreviewMod.renderAsync || docxPreviewMod.default?.renderAsync;
        if (typeof renderAsync !== 'function') {
          throw new Error('renderAsync unavailable');
        }
        const styleContainer = document.createElement('div');
        const bodyContainer = document.createElement('div');
        await renderAsync(arrayBuffer, bodyContainer, styleContainer, {
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: true,
          breakPages: true,
          useBase64URL: true,
        });
        if (!bodyContainer.innerHTML.trim()) {
          throw new Error('Empty output');
        }
        html = buildDocxPageHtml({
          title: fileName,
          downloadUrl,
          styleHtml: styleContainer.innerHTML,
          bodyHtml: bodyContainer.innerHTML,
          isMammoth: false,
        });
      } catch {
        const mammothMod = await import('mammoth');
        const mammoth = mammothMod.default || mammothMod;
        const convertToHtml = mammoth.convertToHtml || mammothMod.convertToHtml;
        if (typeof convertToHtml !== 'function') {
          throw new Error('Không thể hiển thị tệp DOCX');
        }
        const result = await convertToHtml({ arrayBuffer });
        const safeBody = sanitizeHtml(result.value || '');
        html = buildDocxPageHtml({
          title: fileName,
          downloadUrl,
          styleHtml: '',
          bodyHtml: safeBody || '<p>(Tài liệu trống)</p>',
          isMammoth: true,
        });
      }

      if (!documentTab.closed) {
        documentTab.document.open();
        documentTab.document.write(html);
        documentTab.document.close();
      }
      return;
    }

    // Các định dạng khác (PPTX, DOC, XLS...) -> hiển thị trang thông tin + nút tải xuống
    const safeTitle = escapeHtml(fileName);
    const fallbackHtml = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #eef0f5; font-family: 'Google Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e2433; }
    .card { background: #fff; padding: 28px 32px; border-radius: 10px; box-shadow: 0 4px 20px rgba(16,24,40,.08); text-align: center; max-width: 420px; width: calc(100vw - 32px); }
    h1 { font-size: 16px; margin: 0 0 8px; word-break: break-word; }
    p { font-size: 13px; color: #68748a; margin: 0 0 18px; }
    a { display: inline-block; padding: 9px 16px; border-radius: 6px; background: #586eb6; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeTitle}</h1>
    <p>Trình duyệt chưa hỗ trợ xem trực tiếp định dạng tệp này. Bạn có thể tải xuống để mở trên máy.</p>
    <a href="${downloadUrl}" download="${safeTitle}">Tải xuống tệp</a>
  </div>
</body>
</html>`;
    if (!documentTab.closed) {
      documentTab.document.open();
      documentTab.document.write(fallbackHtml);
      documentTab.document.close();
    }
  } catch (error) {
    if (!documentTab.closed) documentTab.close();
    throw error;
  }
}
