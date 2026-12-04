export const ACTIVITY_LOGS_STORAGE_KEY = 'lessonova_activity_logs';
export const LESSON_VERSIONS_STORAGE_KEY = 'lessonova_lesson_versions';

export const ACTION_TYPE_META = {
  CREATE: { label: 'Tạo giáo án', tone: 'create' },
  EDIT: { label: 'Chỉnh sửa giáo án', tone: 'edit' },
  DELETE: { label: 'Xóa giáo án', tone: 'delete' },
  UPLOAD: { label: 'Tải giáo án lên', tone: 'upload' },
  REVIEW_STATUS: { label: 'Thay đổi trạng thái rà soát', tone: 'review' },
  CHECKLIST: { label: 'Cập nhật checklist', tone: 'checklist' },
  RESTORE: { label: 'Khôi phục phiên bản', tone: 'restore' },
};

export function deepClone(value) {
  if (value === undefined || value === null) return value;
  if (typeof window !== 'undefined' && typeof window.structuredClone === 'function') {
    try {
      return window.structuredClone(value);
    } catch {
      // Fallback to JSON clone below
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function safeReadArray(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Không thể đọc dữ liệu ${key} từ localStorage:`, error);
    return [];
  }
}

function safeWriteArray(key, data) {
  if (typeof window === 'undefined') return { ok: false, error: 'Không có trình duyệt.' };
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
    return { ok: true };
  } catch (error) {
    console.error(`Không thể lưu dữ liệu ${key} vào localStorage:`, error);
    return {
      ok: false,
      error: 'Bộ nhớ trình duyệt đã đầy hoặc không thể ghi dữ liệu.',
    };
  }
}

export function getActivityLogs(lessonId) {
  const logs = safeReadArray(ACTIVITY_LOGS_STORAGE_KEY).filter(
    (item) => item && typeof item === 'object' && typeof item.id === 'string',
  );
  if (!lessonId) return logs;
  return logs.filter((item) => item.lessonId === lessonId);
}

export function getLessonVersions(lessonId) {
  const versions = safeReadArray(LESSON_VERSIONS_STORAGE_KEY).filter(
    (item) => item && typeof item === 'object' && typeof item.id === 'string',
  );
  const filtered = lessonId
    ? versions.filter((item) => item.lessonId === lessonId)
    : versions;
  return filtered.sort((a, b) => {
    if (a.lessonId === b.lessonId) {
      return (a.versionNumber || 0) - (b.versionNumber || 0);
    }
    return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
  });
}

export function logActivity({
  lessonId,
  lessonTitle,
  actionType,
  description,
  userName = 'Giáo viên',
  versionId = null,
  versionNumber = null,
  details = null,
}) {
  const logs = getActivityLogs();
  const entry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    lessonId,
    lessonTitle: lessonTitle || 'Giáo án chưa đặt tên',
    actionType: ACTION_TYPE_META[actionType] ? actionType : 'EDIT',
    description: description || 'Cập nhật giáo án',
    createdAt: new Date().toISOString(),
    userName,
    ...(versionId ? { versionId } : {}),
    ...(Number.isInteger(versionNumber) ? { versionNumber } : {}),
    ...(details ? { details: deepClone(details) } : {}),
  };
  const nextLogs = [entry, ...logs];
  const writeResult = safeWriteArray(ACTIVITY_LOGS_STORAGE_KEY, nextLogs);
  return { ...writeResult, log: entry, logs: nextLogs };
}

export function saveLessonVersion(
  lessonId,
  snapshotData,
  description,
  actionType = 'EDIT',
  userName = 'Giáo viên',
) {
  if (!lessonId || !snapshotData) {
    return { ok: false, skipped: true };
  }

  const allVersions = getLessonVersions();
  const lessonVersions = allVersions.filter((v) => v.lessonId === lessonId);
  const latestVersion = lessonVersions[lessonVersions.length - 1] || null;
  const clonedSnapshot = deepClone(snapshotData);

  if (
    latestVersion &&
    actionType !== 'CREATE' &&
    actionType !== 'RESTORE' &&
    JSON.stringify(latestVersion.contentSnapshot) === JSON.stringify(clonedSnapshot)
  ) {
    return { ok: true, skipped: true, version: latestVersion, versions: allVersions };
  }

  const nextVersionNumber = lessonVersions.reduce(
    (max, item) => Math.max(max, Number(item.versionNumber) || 0),
    0,
  ) + 1;

  const newVersion = {
    id: `version_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    lessonId,
    versionNumber: nextVersionNumber,
    contentSnapshot: clonedSnapshot,
    changeDescription: description || 'Cập nhật giáo án',
    actionType: ACTION_TYPE_META[actionType] ? actionType : 'EDIT',
    createdAt: new Date().toISOString(),
    createdBy: userName,
  };

  const nextVersions = [...allVersions, newVersion];
  const writeVersionResult = safeWriteArray(LESSON_VERSIONS_STORAGE_KEY, nextVersions);
  if (!writeVersionResult.ok) {
    return writeVersionResult;
  }

  const lessonTitle = clonedSnapshot?.lesson?.title || 'Giáo án chưa đặt tên';
  const logResult = logActivity({
    lessonId,
    lessonTitle,
    actionType,
    description: newVersion.changeDescription,
    userName,
    versionId: newVersion.id,
    versionNumber: newVersion.versionNumber,
  });

  return {
    ok: logResult.ok,
    error: logResult.error,
    skipped: false,
    version: newVersion,
    versions: nextVersions,
    log: logResult.log,
    logs: logResult.logs,
  };
}

export function restoreLessonVersion(lessonId, versionId, userName = 'Giáo viên') {
  const allVersions = getLessonVersions();
  const targetVersion = allVersions.find(
    (item) => item.lessonId === lessonId && item.id === versionId,
  );
  if (!targetVersion) {
    return { ok: false, error: 'Không tìm thấy phiên bản cần khôi phục.' };
  }

  const restoredSnapshot = deepClone(targetVersion.contentSnapshot);
  const saveResult = saveLessonVersion(
    lessonId,
    restoredSnapshot,
    `Đã khôi phục giáo án về phiên bản ${targetVersion.versionNumber}`,
    'RESTORE',
    userName,
  );

  if (!saveResult.ok) {
    return saveResult;
  }

  return {
    ok: true,
    targetVersion,
    restoredSnapshot,
    newVersion: saveResult.version,
    versions: saveResult.versions,
    log: saveResult.log,
    logs: saveResult.logs,
  };
}

function getMaterialsListFromSnapshot(snapshot) {
  if (!snapshot || !snapshot.lesson) return [];
  const deletedSet = new Set(snapshot.deletedMaterialIds || []);
  const base = (snapshot.lesson.materials || []).filter((m) => !deletedSet.has(m.id));
  const added = snapshot.addedMaterials || [];
  const manual = snapshot.manualMaterials || [];
  const combined = [...base, ...added, ...manual];
  const prepared = snapshot.preparedItems || [];
  return combined.map((item, idx) => ({
    id: item.id || item.name,
    name: item.name || '',
    type: item.type || '',
    checked: Boolean(prepared[idx]),
    fileName: item.fileName || '',
  }));
}

export function compareLessonVersions(versionA, versionB) {
  const snapA = versionA?.contentSnapshot || {};
  const snapB = versionB?.contentSnapshot || {};
  const lessonA = snapA.lesson || {};
  const lessonB = snapB.lesson || {};

  const fields = [
    { key: 'title', label: 'Tên giáo án', before: lessonA.title || '', after: lessonB.title || '' },
    { key: 'subject', label: 'Môn học', before: lessonA.subject || '', after: lessonB.subject || '' },
    {
      key: 'grade',
      label: 'Lớp',
      before: lessonA.grade ? `Lớp ${lessonA.grade}` : '',
      after: lessonB.grade ? `Lớp ${lessonB.grade}` : '',
    },
    {
      key: 'duration',
      label: 'Thời lượng',
      before: `${lessonA.plannedMinutes ?? lessonA.duration ?? 0} phút (${lessonA.periods || 1} tiết)`,
      after: `${lessonB.plannedMinutes ?? lessonB.duration ?? 0} phút (${lessonB.periods || 1} tiết)`,
    },
    {
      key: 'description',
      label: 'Mục tiêu bài học',
      before: lessonA.description || '',
      after: lessonB.description || '',
    },
    {
      key: 'note',
      label: 'Ghi chú cho người rà soát',
      before: lessonA.note || '',
      after: lessonB.note || '',
    },
    {
      key: 'fileName',
      label: 'Tệp giáo án',
      before: lessonA.fileName || '',
      after: lessonB.fileName || '',
    },
    {
      key: 'reviewStatus',
      label: 'Trạng thái rà soát',
      before: snapA.reviewConfirmation?.reviewed ? 'Đã kiểm tra' : 'Chưa kiểm tra',
      after: snapB.reviewConfirmation?.reviewed ? 'Đã kiểm tra' : 'Chưa kiểm tra',
    },
  ];

  const fieldDiffs = fields.map((field) => {
    if (!field.before && field.after) return { ...field, status: 'added' };
    if (field.before && !field.after) return { ...field, status: 'removed' };
    if (field.before !== field.after) return { ...field, status: 'modified' };
    return { ...field, status: 'unchanged' };
  });

  const matsA = getMaterialsListFromSnapshot(snapA);
  const matsB = getMaterialsListFromSnapshot(snapB);
  const mapA = new Map(matsA.map((m) => [m.id, m]));
  const mapB = new Map(matsB.map((m) => [m.id, m]));
  const allMaterialIds = Array.from(new Set([...mapA.keys(), ...mapB.keys()]));

  const materialDiffs = allMaterialIds.map((id) => {
    const a = mapA.get(id);
    const b = mapB.get(id);
    if (!a && b) {
      return {
        id,
        label: b.name,
        before: '',
        after: `${b.name} (${b.type || 'Học liệu'}) · ${b.checked ? 'Đã có' : 'Chưa có'}`,
        status: 'added',
      };
    }
    if (a && !b) {
      return {
        id,
        label: a.name,
        before: `${a.name} (${a.type || 'Học liệu'}) · ${a.checked ? 'Đã có' : 'Chưa có'}`,
        after: '',
        status: 'removed',
      };
    }
    const textA = `${a.name} (${a.type || 'Học liệu'}) · ${a.checked ? 'Đã có' : 'Chưa có'}`;
    const textB = `${b.name} (${b.type || 'Học liệu'}) · ${b.checked ? 'Đã có' : 'Chưa có'}`;
    return {
      id,
      label: b.name,
      before: textA,
      after: textB,
      status: textA !== textB ? 'modified' : 'unchanged',
    };
  });

  return {
    fieldDiffs,
    materialDiffs,
    hasChanges:
      fieldDiffs.some((d) => d.status !== 'unchanged') ||
      materialDiffs.some((d) => d.status !== 'unchanged'),
  };
}
