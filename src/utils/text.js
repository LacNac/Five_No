/**
 * Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không phân biệt dấu và chữ hoa/thường.
 */
export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Kiểm tra chuỗi đích có chứa tất cả từ khóa trong truy vấn (không cần đúng thứ tự).
 */
export function matchesAllKeywords(haystack, query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return true;

  const normalizedHaystack = normalizeText(haystack);
  return tokens.every((token) => normalizedHaystack.includes(token));
}
