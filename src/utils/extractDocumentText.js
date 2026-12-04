import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

/**
 * Trích xuất toàn văn từ tệp .docx hoặc .pdf ngay trên trình duyệt.
 */
export async function extractTextFromLessonFile(file) {
  if (!file) return '';
  const name = file.name || '';
  const arrayBuffer = await file.arrayBuffer();

  if (/\.docx$/i.test(name)) {
    const mammothMod = await import('mammoth');
    const mammoth = mammothMod.default || mammothMod;
    const extractRawText = mammoth.extractRawText || mammothMod.extractRawText;
    if (typeof extractRawText !== 'function') {
      throw new Error('Không thể khởi tạo trình đọc file DOCX.');
    }
    const result = await extractRawText({ arrayBuffer });
    return (result.value || '').trim().slice(0, 25000);
  }

  if (/\.pdf$/i.test(name) || file.type === 'application/pdf') {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    const pdfDoc = await pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
    }).promise;

    const pagesText = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageStr = textContent.items
        .map((item) => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageStr) pagesText.push(pageStr);
    }
    await pdfDoc.destroy();
    return pagesText.join('\n\n').slice(0, 25000);
  }

  return '';
}
