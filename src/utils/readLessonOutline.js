function getExplicitDuration(text) {
  return /(?:\d+(?:[.,]\d+)?\s*(?:phút|phut|minutes?|mins?))/i.test(text);
}

function getStandaloneDuration(text) {
  const match = text.match(/^\s*(\d+(?:[.,]\d+)?\s*(?:phút|phut|minutes?|mins?))\s*$/i);
  return match ? match[1] : '';
}

function buildOutlineFromHeadings(headings) {
  const outline = [];
  const stack = [];

  headings.forEach(({ title, level, hasDuration, durationSuffix = '' }) => {
    while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
    const parent = stack[stack.length - 1];
    const entry = { title, durationSuffix, level, root: parent?.root || null };
    if (!parent) {
      entry.root = { title, durationSuffix: entry.durationSuffix, activities: [] };
      outline.push(entry.root);
    } else if (hasDuration && entry.root) {
      entry.root.activities.push({ title, durationSuffix: entry.durationSuffix });
    }
    stack.push(entry);
  });

  return outline;
}

async function readDocxOutline(file) {
  const { default: mammoth } = await import('mammoth');
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const document = new DOMParser().parseFromString(html, 'text/html');
  const blocks = Array.from(document.body.children);
  const headings = blocks
    .map((element, index) => {
      if (!/^H[1-6]$/.test(element.tagName)) return null;
      const title = element.textContent.trim();
      const durationSuffix = getExplicitDuration(title)
        ? ''
        : getStandaloneDuration(blocks[index + 1]?.textContent || '');
      return {
        title,
        level: Number(element.tagName.slice(1)),
        durationSuffix,
        hasDuration: getExplicitDuration(title) || Boolean(durationSuffix),
      };
    })
    .filter((heading) => heading?.title);
  return buildOutlineFromHeadings(headings);
}

function readPdfOutlineItems(items, level = 1, headings = []) {
  items.forEach((item) => {
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (title) headings.push({ title, durationSuffix: '', level, hasDuration: getExplicitDuration(title) });
    if (Array.isArray(item.items) && item.items.length) {
      readPdfOutlineItems(item.items, level + 1, headings);
    }
  });
  return headings;
}

function getTaggedPdfHeadingText(node, textById) {
  if (node.type === 'content') return textById.get(node.id) || '';
  return node.children.map((child) => {
    if (child.type !== 'content' && /^H[1-6]?$/.test(child.role || '')) return '';
    return getTaggedPdfHeadingText(child, textById);
  }).join('');
}

function collectTaggedPdfHeadings(node, textById, headings) {
  if (node.type === 'content') return;
  const role = node.role || '';
  const headingMatch = role.match(/^H([1-6])$/);
  if (headingMatch || role === 'H') {
    const title = getTaggedPdfHeadingText(node, textById).trim();
    if (title) {
      headings.push({
        title,
        durationSuffix: '',
        level: headingMatch ? Number(headingMatch[1]) : 1,
        hasDuration: getExplicitDuration(title),
      });
    }
  }
  node.children.forEach((child) => collectTaggedPdfHeadings(child, textById, headings));
}

async function readPdfOutline(file) {
  const [pdfjsLib, workerModule] = await Promise.all([
    import('pdfjs-dist/build/pdf.mjs'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const items = await pdf.getOutline();
    const bookmarks = readPdfOutlineItems(items || []);
    if (bookmarks.length) return buildOutlineFromHeadings(bookmarks);

    const headings = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const [structure, textContent] = await Promise.all([
        page.getStructTree(),
        page.getTextContent({ includeMarkedContent: true }),
      ]);
      if (!structure) continue;

      const textById = new Map();
      const activeIds = [];
      textContent.items.forEach((item) => {
        if (!('str' in item)) {
          if (item.type === 'beginMarkedContentProps') activeIds.push(item.id);
          if (item.type === 'endMarkedContent') activeIds.pop();
          return;
        }
        activeIds.forEach((id) => {
          textById.set(id, `${textById.get(id) || ''}${item.str}`);
        });
      });
      collectTaggedPdfHeadings(structure, textById, headings);
    }
    return buildOutlineFromHeadings(headings);
  } finally {
    await pdf.destroy();
  }
}

export async function readLessonOutline(file, fileName) {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'docx') return readDocxOutline(file);
  if (extension === 'pdf') return readPdfOutline(file);
  return [];
}
