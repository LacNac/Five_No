/**
 * Xác định học liệu đã có sẵn trong giáo án hay chưa:
 * - Có mẫu sẵn đi kèm trong dữ liệu giáo án (sampleAvailable / hasSample / available), HOẶC
 * - Người dùng đã đính kèm tệp cục bộ cho học liệu đó.
 * Độc lập hoàn toàn với trạng thái tick (preparedItems).
 */
export function isMaterialInLesson(material) {
  if (!material || typeof material !== 'object') return false;
  const hasLocalFile = Boolean(material.source === 'device' || material.hasLocalFile);
  if (hasLocalFile) return true;

  if (typeof material.sampleAvailable === 'boolean') return material.sampleAvailable;
  if (typeof material.hasSample === 'boolean') return material.hasSample;
  if (typeof material.available === 'boolean') return material.available;
  return material.status === 'available';
}
