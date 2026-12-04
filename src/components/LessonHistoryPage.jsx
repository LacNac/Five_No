import { useMemo, useState } from 'react';
import {
  Clock,
  Filter,
  History,
  RotateCcw,
  Search,
  User,
  X,
} from 'lucide-react';
import { ACTION_TYPE_META } from '../utils/lessonHistory.js';

function formatDateTime(isoString) {
  if (!isoString) return 'Không rõ thời gian';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Không rõ thời gian';
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function matchesTimeRange(isoString, range) {
  if (range === 'all') return true;
  const time = new Date(isoString).getTime();
  if (Number.isNaN(time)) return false;
  const now = new Date();
  if (range === 'today') {
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return time >= startOfDay;
  }
  const days = range === '7d' ? 7 : 30;
  return time >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function getActionMeta(actionType) {
  return ACTION_TYPE_META[actionType] || { label: actionType || 'Cập nhật', tone: 'edit' };
}

export default function LessonHistoryPage({
  logs,
  lessons,
  onRestoreDeletedLesson,
  onOpenLesson,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [timeRange, setTimeRange] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [selectedLessonFilter, setSelectedLessonFilter] = useState('ALL');

  const [selectedLog, setSelectedLog] = useState(null);
  const [restoreTargetLog, setRestoreTargetLog] = useState(null);

  const activeLessonIds = useMemo(
    () => new Set(lessons.map((l) => l.id)),
    [lessons],
  );

  const lessonOptions = useMemo(() => {
    const map = new Map();
    lessons.forEach((l) => map.set(l.id, l.title));
    logs.forEach((log) => {
      if (log.lessonId && log.lessonTitle && !map.has(log.lessonId)) {
        map.set(log.lessonId, log.lessonTitle);
      }
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [lessons, logs]);

  const deletedRestorableCount = useMemo(() => {
    const seenDeleted = new Set();
    logs.forEach((log) => {
      if (
        log.actionType === 'DELETE' &&
        log.lessonId &&
        !activeLessonIds.has(log.lessonId)
      ) {
        seenDeleted.add(log.lessonId);
      }
    });
    return seenDeleted.size;
  }, [logs, activeLessonIds]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = logs.filter((log) => {
      if (selectedLessonFilter !== 'ALL' && log.lessonId !== selectedLessonFilter) return false;
      if (actionFilter !== 'ALL' && log.actionType !== actionFilter) return false;
      if (!matchesTimeRange(log.createdAt, timeRange)) return false;
      if (q) {
        const hay = `${log.lessonTitle || ''} ${log.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
  }, [logs, selectedLessonFilter, actionFilter, timeRange, searchQuery, sortOrder]);

  return (
    <div className="history-page">
      <header className="page-heading history-page-heading">
        <div className="page-title-wrap">
          <h1>Lịch sử thay đổi</h1>
          <p>Theo dõi các hoạt động và khôi phục giáo án đã xóa khi cần.</p>
        </div>
        <div className="history-summary-pills">
          <span className="history-summary-pill">
            <History size={15} />
            <strong>{logs.length}</strong> hoạt động
          </span>
          {deletedRestorableCount > 0 && (
            <span className="history-summary-pill">
              <RotateCcw size={15} />
              <strong>{deletedRestorableCount}</strong> giáo án có thể khôi phục
            </span>
          )}
        </div>
      </header>

      <section className="history-filters-card" aria-label="Bộ lọc và tìm kiếm lịch sử">
        <div className="history-search-box">
          <Search size={16} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên giáo án hoặc nội dung thay đổi..."
            aria-label="Tìm kiếm theo tên giáo án"
          />
          {searchQuery && (
            <button
              type="button"
              className="history-clear-search"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="history-filter-controls">
          <label className="history-filter-field">
            <span><Filter size={13} /> Giáo án</span>
            <select
              value={selectedLessonFilter}
              onChange={(e) => setSelectedLessonFilter(e.target.value)}
            >
              <option value="ALL">Tất cả giáo án</option>
              {lessonOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.title}</option>
              ))}
            </select>
          </label>

          <label className="history-filter-field">
            <span>Loại hoạt động</span>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="ALL">Tất cả hoạt động</option>
              {Object.entries(ACTION_TYPE_META).map(([key, meta]) => (
                <option key={key} value={key}>{meta.label}</option>
              ))}
            </select>
          </label>

          <label className="history-filter-field">
            <span>Khoảng thời gian</span>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <option value="all">Tất cả thời gian</option>
              <option value="today">Hôm nay</option>
              <option value="7d">7 ngày qua</option>
              <option value="30d">30 ngày qua</option>
            </select>
          </label>

          <label className="history-filter-field">
            <span>Sắp xếp</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="newest">Mới nhất trước</option>
              <option value="oldest">Cũ nhất trước</option>
            </select>
          </label>
        </div>
      </section>

      <section className="history-list-card" aria-label="Danh sách lịch sử hoạt động">
        {filteredLogs.length === 0 ? (
          <div className="history-empty-state">
            <History size={28} />
            <strong>Chưa có lịch sử hoạt động phù hợp</strong>
            <p>Các thao tác tạo, chỉnh sửa, tải lên, rà soát, xóa hoặc khôi phục giáo án sẽ được ghi nhận tại đây.</p>
          </div>
        ) : (
          <div className="history-log-list">
            {filteredLogs.map((log) => {
              const meta = getActionMeta(log.actionType);
              const isSelected = selectedLog?.id === log.id;
              const isDeletedLesson =
                log.actionType === 'DELETE' && !activeLessonIds.has(log.lessonId);
              const canRestoreDeleted =
                isDeletedLesson && Boolean(log.details?.snapshot || log.lessonId);

              return (
                <article
                  key={log.id}
                  className={`history-log-item${isSelected ? ' is-selected' : ''}`}
                >
                  <div className="history-log-row-wrap">
                    <button
                      type="button"
                      className="history-log-trigger"
                      onClick={() => setSelectedLog(isSelected ? null : log)}
                      aria-expanded={isSelected}
                    >
                      <div className="history-log-main">
                        <div className="history-log-top">
                          <span className={`history-action-badge tone-${meta.tone}`}>
                            {meta.label}
                          </span>
                          <strong className="history-log-lesson">{log.lessonTitle}</strong>
                        </div>
                        <p className="history-log-desc">{log.description}</p>
                        <div className="history-log-meta">
                          <span><Clock size={13} /> {formatDateTime(log.createdAt)}</span>
                          <span><User size={13} /> {log.userName || 'Giáo viên'}</span>
                        </div>
                      </div>
                    </button>

                    {canRestoreDeleted && (
                      <div className="history-log-row-actions">
                        <button
                          type="button"
                          className="history-btn history-btn-restore"
                          onClick={() => setRestoreTargetLog(log)}
                        >
                          <RotateCcw size={14} /> Khôi phục giáo án
                        </button>
                      </div>
                    )}
                  </div>

                  {isSelected && (
                    <div className="history-log-detail">
                      <div className="history-log-detail-grid">
                        <div><small>Mã bản ghi:</small> <code>{log.id}</code></div>
                        <div><small>Mã giáo án:</small> <code>{log.lessonId}</code></div>
                        <div><small>Thời gian:</small> <span>{formatDateTime(log.createdAt)}</span></div>
                        <div><small>Người thực hiện:</small> <span>{log.userName || 'Giáo viên'}</span></div>
                      </div>
                      <div className="history-log-detail-actions">
                        {canRestoreDeleted && (
                          <button
                            type="button"
                            className="history-btn history-btn-restore"
                            onClick={() => setRestoreTargetLog(log)}
                          >
                            <RotateCcw size={14} /> Khôi phục giáo án này
                          </button>
                        )}
                        {activeLessonIds.has(log.lessonId) && (
                          <button
                            type="button"
                            className="history-btn history-btn-primary"
                            onClick={() => onOpenLesson(log.lessonId)}
                          >
                            Mở giáo án hiện tại
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {restoreTargetLog && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRestoreTargetLog(null);
          }}
        >
          <section
            className="history-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-deleted-title"
          >
            <h2 id="restore-deleted-title">Khôi phục giáo án đã xóa</h2>
            <p>
              Bạn có chắc chắn muốn khôi phục giáo án{' '}
              <strong>"{restoreTargetLog.lessonTitle}"</strong> không? Giáo án sẽ được đưa trở lại
              danh sách <strong>Giáo án của tôi</strong>.
            </p>
            <div className="history-confirm-actions">
              <button
                type="button"
                className="history-btn history-btn-secondary"
                onClick={() => setRestoreTargetLog(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="history-btn history-btn-restore-confirm"
                onClick={() => {
                  onRestoreDeletedLesson(restoreTargetLog);
                  setRestoreTargetLog(null);
                }}
              >
                <RotateCcw size={14} /> Xác nhận khôi phục
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
