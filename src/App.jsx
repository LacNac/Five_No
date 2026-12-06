import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock3,
  Eye,
  FileText,
  History,
  Info,
  PackageCheck,
  Pencil,
  Search,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { sampleLessons } from './data/sampleLessons.ts';
import LessonSwitcher from './components/LessonSwitcher.jsx';
import MaterialChecklist from './components/MaterialChecklist.jsx';
import ReviewConfirmationRail from './components/ReviewConfirmationRail.jsx';
import TeachingTimeEstimate from './components/TeachingTimeEstimate.jsx';
import ConfirmDeleteDialog from './components/ConfirmDeleteDialog.jsx';
import AppHeader from './components/AppHeader.jsx';
import LessonDocumentPage from './components/LessonDocumentPage.jsx';
import LessonHistoryPage from './components/LessonHistoryPage.jsx';
import LessonMeta from './components/LessonMeta.jsx';
import ScheduleFields from './components/ScheduleFields.jsx';
import DateInputVi from './components/DateInputVi.jsx';
import NdaConfirmModal from './components/NdaConfirmModal.jsx';
import { matchesAllKeywords } from './utils/text.js';
import { openMaterialInNewTab } from './utils/openMaterialTab.js';
import { extractTextFromLessonFile } from './utils/extractDocumentText.js';
import { isMaterialInLesson } from './utils/materialAvailability.js';
import {
  formatIsoToDisplay,
  getNextWeekRange,
  getThisMonthRange,
  getTodayIsoLocal,
  getWeekRangeMondayToSunday,
  isValidIsoDate,
  normalizeStoredDate,
  normalizeStoredWeek,
  parseUserDateInput,
  readSchoolYearStartDate,
  saveSchoolYearStartDate,
  suggestScheduleFromText,
  validateWeekInput,
} from './utils/lessonSchedule.js';
import { analyzeLessonWithGemini } from './services/geminiClient.js';
import { submitLessonWithNda } from './services/lessonSubmitClient.js';
import {
  getActivityLogs,
  getLessonVersions,
  logActivity,
  restoreLessonVersion,
  saveLessonVersion,
} from './utils/lessonHistory.js';
import appLogo from '../logo/logolessonova.png';

const STORAGE_KEY = 'checklist-hoc-lieu-da-chuan-bi-v1';
const UPLOADS_STORAGE_KEY = 'checklist-hoc-lieu-tai-len-v1';
const MANUAL_MATERIALS_STORAGE_KEY = 'checklist-hoc-lieu-them-thu-cong-v1';
const DELETED_MATERIALS_STORAGE_KEY = 'checklist-hoc-lieu-da-xoa-v1';
const USER_LESSONS_STORAGE_KEY = 'checklist-giao-an-da-tai-len-v1';
const DELETED_SAMPLE_LESSONS_STORAGE_KEY = 'checklist-giao-an-mau-da-xoa-v1';
const REVIEW_CONFIRMATION_STORAGE_KEY = 'lessonova-review-confirmations-v1';
const LESSON_EDITS_STORAGE_KEY = 'lessonova_lesson_edits_v1';
const MATERIAL_DATABASE = 'checklist-hoc-lieu-local-files-v1';
const MAX_LESSON_FILE_SIZE = 20 * 1024 * 1024;
const SUBJECT_OPTIONS = [
  'Toán',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lí',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lí',
  'Khác',
];
const EMPTY_LESSON = {
  id: 'empty-lesson',
  subject: '',
  grade: '',
  title: 'Chưa có giáo án',
  duration: 45,
  plannedMinutes: 45,
  description: '',
  materials: [],
  outline: [],
};

const navigation = [
  { id: 'lesson-picker', label: 'Giáo án của tôi', icon: BookOpen },
  { id: 'history', label: 'Lịch sử thay đổi', icon: History },
];

function readSavedLessonEdits() {
  try {
    const saved = window.localStorage.getItem(LESSON_EDITS_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    console.error('Không thể đọc bản chỉnh sửa giáo án:', error);
    return {};
  }
}

function readSavedPreparations() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([lessonId, items]) => typeof lessonId === 'string' && Array.isArray(items))
        .map(([lessonId, items]) => [lessonId, items.map(Boolean)]),
    );
  } catch (error) {
    console.error('Không thể đọc trạng thái học liệu đã lưu:', error);
    return {};
  }
}

function readSavedReviewConfirmations() {
  try {
    const saved = window.localStorage.getItem(REVIEW_CONFIRMATION_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([lessonId, entry]) => typeof lessonId === 'string' && entry && typeof entry === 'object')
        .map(([lessonId, entry]) => [
          lessonId,
          {
            reviewed: Boolean(entry.reviewed),
            reviewedAt: typeof entry.reviewedAt === 'string' ? entry.reviewedAt : null,
            checkedDuration: Boolean(entry.checkedDuration),
            checkedTeachingInfo: Boolean(entry.checkedTeachingInfo),
            checkedObjectives: Boolean(entry.checkedObjectives),
            checkedMaterialsWhenEmpty: Boolean(entry.checkedMaterialsWhenEmpty),
          },
        ]),
    );
  } catch (error) {
    console.error('Không thể đọc trạng thái xác nhận đã kiểm tra:', error);
    return {};
  }
}

function readSavedUploads() {
  try {
    const saved = window.localStorage.getItem(UPLOADS_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([lessonId, materials]) => typeof lessonId === 'string' && Array.isArray(materials))
        .map(([lessonId, materials]) => [
          lessonId,
          materials.filter(
            (material) =>
              material &&
              typeof material.id === 'string' &&
              typeof material.name === 'string',
          ),
        ]),
    );
  } catch (error) {
    console.error('Không thể đọc danh sách học liệu đã thêm:', error);
    return {};
  }
}

function readSavedManualMaterials() {
  try {
    const saved = window.localStorage.getItem(MANUAL_MATERIALS_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([lessonId, materials]) => typeof lessonId === 'string' && Array.isArray(materials))
        .map(([lessonId, materials]) => [
          lessonId,
          materials.filter(
            (material) =>
              material &&
              typeof material.id === 'string' &&
              typeof material.name === 'string' &&
              typeof material.type === 'string',
          ),
        ]),
    );
  } catch (error) {
    console.error('Không thể đọc danh sách học liệu thêm thủ công:', error);
    return {};
  }
}

function readDeletedMaterials() {
  try {
    const saved = window.localStorage.getItem(DELETED_MATERIALS_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([lessonId, materialIds]) =>
          typeof lessonId === 'string' &&
          Array.isArray(materialIds) &&
          materialIds.every((materialId) => typeof materialId === 'string'),
        ),
    );
  } catch (error) {
    console.error('Không thể đọc danh sách học liệu đã xóa:', error);
    return {};
  }
}

function readSavedUserLessons() {
  try {
    const saved = window.localStorage.getItem(USER_LESSONS_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (lesson) =>
        lesson &&
        typeof lesson.id === 'string' &&
        typeof lesson.subject === 'string' &&
        typeof lesson.grade === 'string' &&
        typeof lesson.title === 'string' &&
        (Number.isFinite(lesson.duration) && lesson.duration > 0 ||
          Number.isFinite(lesson.plannedMinutes) && lesson.plannedMinutes > 0) &&
        typeof lesson.fileId === 'string' &&
        typeof lesson.fileName === 'string' &&
        Number.isFinite(lesson.fileSize) &&
        typeof lesson.note === 'string',
    ).map((lesson) => {
      const plannedMinutes = Number.isFinite(lesson.plannedMinutes)
        ? lesson.plannedMinutes
        : lesson.duration;
      const periods = Number.isInteger(lesson.periods) && lesson.periods >= 1
        ? lesson.periods
        : 1;
      const minutesPerPeriod = Number.isInteger(lesson.minutesPerPeriod) && lesson.minutesPerPeriod >= 1
        ? lesson.minutesPerPeriod
        : (periods > 1 ? Math.round(plannedMinutes / periods) : plannedMinutes);
      return {
        ...lesson,
        periods,
        minutesPerPeriod,
        duration: periods * minutesPerPeriod,
        plannedMinutes: periods * minutesPerPeriod,
        week: normalizeStoredWeek(lesson.week),
        teachingDate: normalizeStoredDate(lesson.teachingDate),
      };
    });
  } catch (error) {
    console.error('Không thể đọc danh sách giáo án đã tải lên:', error);
    return [];
  }
}

function readDeletedSampleLessonIds() {
  try {
    const saved = window.localStorage.getItem(DELETED_SAMPLE_LESSONS_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const sampleIds = new Set(sampleLessons.map((lesson) => lesson.id));
    return parsed.filter((lessonId) => typeof lessonId === 'string' && sampleIds.has(lessonId));
  } catch (error) {
    console.error('Không thể đọc danh sách giáo án mẫu đã xóa:', error);
    return [];
  }
}

function getPlannedMinutes(lesson) {
  const periods = getPeriodCount(lesson);
  const minutesPerPeriod = getMinutesPerPeriod(lesson);
  if (periods > 0 && minutesPerPeriod > 0) return periods * minutesPerPeriod;
  return lesson.plannedMinutes ?? lesson.duration ?? 0;
}

function getPeriodCount(lesson) {
  return Number.isInteger(lesson?.periods) && lesson.periods >= 1
    ? lesson.periods
    : 1;
}

function getMinutesPerPeriod(lesson) {
  if (Number.isInteger(lesson?.minutesPerPeriod) && lesson.minutesPerPeriod >= 1) {
    return lesson.minutesPerPeriod;
  }
  const plannedMinutes = lesson?.plannedMinutes ?? lesson?.duration;
  const periods = getPeriodCount(lesson);
  if (!Number.isFinite(plannedMinutes) || plannedMinutes <= 0) return 0;
  return periods > 1 ? Math.round(plannedMinutes / periods) : plannedMinutes;
}

function formatLessonPeriodInfo(lesson) {
  const periods = getPeriodCount(lesson);
  const minutesPerPeriod = getMinutesPerPeriod(lesson);
  if (periods === 1) return `1 tiết × ${minutesPerPeriod} phút`;
  return `${periods} tiết × ${minutesPerPeriod} phút`;
}

function persistLocalStorageUpdates(updates) {
  const previousValues = new Map(
    updates.map(([key]) => [key, window.localStorage.getItem(key)]),
  );
  const restorePreviousValues = () => {
    previousValues.forEach((value, key) => {
      try {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
      } catch (rollbackError) {
        console.error('Không thể khôi phục dữ liệu cục bộ sau lỗi lưu:', rollbackError);
      }
    });
  };
  try {
    updates.forEach(([key, value]) => {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    });
  } catch (error) {
    restorePreviousValues();
    throw error;
  }
  return restorePreviousValues;
}

function openMaterialDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('Trình duyệt này không hỗ trợ lưu tệp cục bộ.'));
      return;
    }

    const request = window.indexedDB.open(MATERIAL_DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('files')) {
        request.result.createObjectStore('files');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Không mở được kho lưu tệp.'));
  });
}

async function getFileLocally(fileId) {
  const database = await openMaterialDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('files', 'readonly');
    const request = transaction.objectStore('files').get(fileId);
    request.onsuccess = () => {
      database.close();
      resolve(request.result || null);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error('Không đọc được tệp đã lưu.'));
    };
  });
}

async function saveFilesLocally(files) {
  const database = await openMaterialDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('files', 'readwrite');
    const store = transaction.objectStore('files');
    files.forEach(({ id, file }) => store.put(file, id));
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Không lưu được tệp trên thiết bị.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Lưu tệp đã bị hủy.'));
    };
  });
}

async function removeFilesLocally(fileIds) {
  const database = await openMaterialDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('files', 'readwrite');
    const store = transaction.objectStore('files');
    fileIds.forEach((id) => store.delete(id));
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Không xóa được tệp khỏi thiết bị.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Xóa tệp đã bị hủy.'));
    };
  });
}

function getLessonFileError(file) {
  if (!file) return 'Vui lòng chọn tệp giáo án.';
  if (!/\.(docx|pdf|txt|md|png|jpg|jpeg|webp|gif|pptx|ppt|xlsx|xls|doc)$/i.test(file.name)) {
    return 'Định dạng tệp chưa được hỗ trợ.';
  }
  if (file.size > MAX_LESSON_FILE_SIZE) return 'Tệp vượt quá giới hạn 20 MB.';
  return '';
}

function beautifyFileNameTitle(fileName = '') {
  const base = String(fileName)
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Giáo án chưa đặt tên';
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function validateNewLessonForm(form, file) {
  const errors = {};
  const fileError = getLessonFileError(file);
  if (fileError) errors.file = fileError;
  if (!SUBJECT_OPTIONS.includes(form.subject)) errors.subject = 'Vui lòng chọn môn học.';
  if (!/^(?:[1-9]|1[0-2])$/.test(form.grade)) errors.grade = 'Vui lòng chọn lớp từ 1 đến 12.';
  if (!form.title.trim()) errors.title = 'Vui lòng nhập tên bài dạy.';
  const periods = Number(form.periods);
  if (!/^\d+$/.test(String(form.periods)) || !Number.isInteger(periods) || periods < 1 || periods > 10) {
    errors.periods = 'Số tiết phải từ 1 đến 10';
  }
  const minutesPerPeriod = Number(form.minutesPerPeriod);
  if (!/^\d+$/.test(String(form.minutesPerPeriod)) || !Number.isInteger(minutesPerPeriod) || minutesPerPeriod < 1 || minutesPerPeriod > 120) {
    errors.minutesPerPeriod = 'Thời lượng mỗi tiết phải từ 1 đến 120 phút';
  }
  const weekCheck = validateWeekInput(form.week);
  if (!weekCheck.ok) errors.week = weekCheck.error;
  const dateCheck = parseUserDateInput(form.teachingDateInput);
  if (!dateCheck.ok) errors.teachingDate = dateCheck.error;
  return errors;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseListFiltersFromSearch(search = '') {
  const params = new URLSearchParams(search);
  const rawWeek = params.get('week') || 'all';
  const week =
    rawWeek === 'none' || (/^\d+$/.test(rawWeek) && Number(rawWeek) >= 1 && Number(rawWeek) <= 35)
      ? rawWeek
      : 'all';
  const rawDateFrom = params.get('dateFrom') || '';
  const rawDateTo = params.get('dateTo') || '';
  const dateFrom = isValidIsoDate(rawDateFrom) ? rawDateFrom : '';
  const dateTo = isValidIsoDate(rawDateTo) ? rawDateTo : '';
  const dateMissing = params.get('dateMissing') === '1';
  const rawSort = params.get('sort') || 'newest';
  const sort = ['newest', 'teachingDate', 'week'].includes(rawSort) ? rawSort : 'newest';
  return { week, dateFrom, dateTo, dateMissing, sort, quickChip: '' };
}

function buildLessonsListUrl(filters) {
  const params = new URLSearchParams();
  if (filters.week && filters.week !== 'all') params.set('week', filters.week);
  if (!filters.dateMissing) {
    if (filters.dateFrom && (!filters.dateTo || filters.dateFrom <= filters.dateTo)) {
      params.set('dateFrom', filters.dateFrom);
    }
    if (filters.dateTo && (!filters.dateFrom || filters.dateFrom <= filters.dateTo)) {
      params.set('dateTo', filters.dateTo);
    }
  } else {
    params.set('dateMissing', '1');
  }
  if (filters.sort && filters.sort !== 'newest') params.set('sort', filters.sort);
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

function parseRouteFromLocation() {
  if (typeof window === 'undefined') {
    return {
      page: 'lessons',
      from: 'lessons',
      lessonId: null,
      listFilters: parseListFiltersFromSearch(''),
    };
  }
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const fromParam = params.get('from') === 'overview' ? 'overview' : 'lessons';

  if (/^\/history\/?$/.test(pathname)) {
    return { page: 'history', from: 'history', lessonId: null, listFilters: null };
  }

  const docMatch = pathname.match(/^\/lessons\/([^/]+)\/document\/?$/);
  if (docMatch) {
    return {
      page: 'document',
      from: fromParam,
      lessonId: decodeURIComponent(docMatch[1]),
      listFilters: null,
    };
  }

  const match = pathname.match(/^\/lessons\/([^/]+)\/readiness\/?$/);
  if (match) {
    return {
      page: 'review',
      from: fromParam,
      lessonId: decodeURIComponent(match[1]),
      listFilters: null,
    };
  }
  return {
    page: 'lessons',
    from: 'lessons',
    lessonId: null,
    listFilters: parseListFiltersFromSearch(search),
  };
}

function buildReadinessPath(lessonId) {
  return `/lessons/${encodeURIComponent(lessonId)}/readiness`;
}

function buildDocumentPath(lessonId) {
  return `/lessons/${encodeURIComponent(lessonId)}/document`;
}

export default function App() {
  const initialRoute = parseRouteFromLocation();
  const [activeLessonId, setActiveLessonId] = useState(
    initialRoute.lessonId || sampleLessons[0]?.id || EMPTY_LESSON.id,
  );
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [lessonOrigin, setLessonOrigin] = useState(initialRoute.from);
  const [uploadedLessons, setUploadedLessons] = useState(readSavedUserLessons);
  const [lessonEditsByLesson, setLessonEditsByLesson] = useState(readSavedLessonEdits);
  const [activityLogs, setActivityLogs] = useState(getActivityLogs);
  const [lessonVersions, setLessonVersions] = useState(getLessonVersions);
  const [deletedSampleLessonIds, setDeletedSampleLessonIds] = useState(readDeletedSampleLessonIds);
  const [preparationsByLesson, setPreparationsByLesson] = useState(readSavedPreparations);
  const [reviewConfirmationsByLesson, setReviewConfirmationsByLesson] = useState(
    readSavedReviewConfirmations,
  );
  const [reviewConfirmationSaveError, setReviewConfirmationSaveError] = useState(false);
  const [addedMaterialsByLesson, setAddedMaterialsByLesson] = useState(readSavedUploads);
  const [manualMaterialsByLesson, setManualMaterialsByLesson] = useState(readSavedManualMaterials);
  const [deletedMaterialsByLesson, setDeletedMaterialsByLesson] = useState(readDeletedMaterials);
  const [saveError, setSaveError] = useState(false);
  const [metadataSaveError, setMetadataSaveError] = useState(false);
  const [materialDeleteError, setMaterialDeleteError] = useState('');
  const [materialPendingDeletion, setMaterialPendingDeletion] = useState(null);
  const [isDeletingMaterial, setIsDeletingMaterial] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [lessonDeleteError, setLessonDeleteError] = useState('');
  const [lessonPendingDeletion, setLessonPendingDeletion] = useState(null);
  const [isDeletingLesson, setIsDeletingLesson] = useState(false);
  const [lessonSearchQuery, setLessonSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [listFilters, setListFilters] = useState(
    () => initialRoute.listFilters || parseListFiltersFromSearch(''),
  );
  const [dateFilterError, setDateFilterError] = useState('');
  const [schoolYearStartDate, setSchoolYearStartDate] = useState(readSchoolYearStartDate);
  const [isSchoolYearModalOpen, setIsSchoolYearModalOpen] = useState(false);
  const [schoolYearInput, setSchoolYearInput] = useState('');
  const [schoolYearError, setSchoolYearError] = useState('');
  const [fileScheduleSuggestion, setFileScheduleSuggestion] = useState(null);

  useEffect(() => {
    if (!lessonSearchQuery.trim()) {
      setDebouncedSearchQuery('');
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(lessonSearchQuery);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [lessonSearchQuery]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTargetLessonId, setUploadTargetLessonId] = useState(null);
  const [isNewLessonModalOpen, setIsNewLessonModalOpen] = useState(false);
  const [isNdaModalOpen, setIsNdaModalOpen] = useState(false);
  const [ndaSubmitError, setNdaSubmitError] = useState('');
  const [isEditLessonModalOpen, setIsEditLessonModalOpen] = useState(false);
  const [editLessonForm, setEditLessonForm] = useState({
    title: '',
    subject: '',
    grade: '',
    periods: '1',
    minutesPerPeriod: '45',
    week: '',
    teachingDateInput: '',
    description: '',
    note: '',
  });
  const [editLessonErrors, setEditLessonErrors] = useState({});
  const [newLessonFile, setNewLessonFile] = useState(null);
  const [newLessonForm, setNewLessonForm] = useState({
    subject: '',
    grade: '',
    title: '',
    periods: '1',
    minutesPerPeriod: '45',
    week: '',
    teachingDateInput: '',
    note: '',
  });
  const [newLessonErrors, setNewLessonErrors] = useState({});
  const [newLessonSubmitError, setNewLessonSubmitError] = useState('');
  const [isSubmittingNewLesson, setIsSubmittingNewLesson] = useState(false);
  const [isLessonFileDragging, setIsLessonFileDragging] = useState(false);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [documentError, setDocumentError] = useState('');
  const uploadInputRef = useRef(null);
  const sentLessonsHeadingRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const documentObjectUrlsRef = useRef(new Set());

  const deletedSampleIds = new Set(deletedSampleLessonIds);
  const allLessons = [
    ...uploadedLessons,
    ...sampleLessons.filter((lesson) => !deletedSampleIds.has(lesson.id)),
  ].map((lesson) =>
    lessonEditsByLesson[lesson.id] ? { ...lesson, ...lessonEditsByLesson[lesson.id] } : lesson,
  );

  const availableWeekCounts = (() => {
    const counts = new Map();
    allLessons.forEach((lesson) => {
      const w = normalizeStoredWeek(lesson.week);
      if (w !== null) counts.set(w, (counts.get(w) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([week, count]) => ({ week, count }));
  })();

  const dateRangeInvalid = Boolean(
    !listFilters.dateMissing &&
      listFilters.dateFrom &&
      listFilters.dateTo &&
      listFilters.dateFrom > listFilters.dateTo,
  );

  const filteredLessons = allLessons
    .filter((lesson) => {
      if (debouncedSearchQuery.trim()) {
        const hiddenMaterialIds = new Set(deletedMaterialsByLesson[lesson.id] || []);
        const lessonMaterials = [
          ...(lesson.materials || []).filter((material) => !hiddenMaterialIds.has(material.id)),
          ...(addedMaterialsByLesson[lesson.id] || []),
          ...(manualMaterialsByLesson[lesson.id] || []),
        ];
        const materialSearchText = lessonMaterials
          .map((material) => `${material.name || ''} ${material.type || ''}`)
          .join(' ');
        const searchableText = [
          lesson.title,
          lesson.subject,
          lesson.grade ? `Lớp ${lesson.grade}` : '',
          lesson.grade,
          materialSearchText,
        ]
          .filter(Boolean)
          .join(' ');
        if (!matchesAllKeywords(searchableText, debouncedSearchQuery)) return false;
      }

      const lessonWeek = normalizeStoredWeek(lesson.week);
      if (listFilters.week === 'none') {
        if (lessonWeek !== null) return false;
      } else if (listFilters.week !== 'all') {
        if (lessonWeek !== Number(listFilters.week)) return false;
      }

      const lessonDate = normalizeStoredDate(lesson.teachingDate);
      if (listFilters.dateMissing) {
        if (lessonDate !== null) return false;
      } else if (!dateRangeInvalid) {
        if (listFilters.dateFrom) {
          if (!lessonDate || lessonDate < listFilters.dateFrom) return false;
        }
        if (listFilters.dateTo) {
          if (!lessonDate || lessonDate > listFilters.dateTo) return false;
        }
      }

      return true;
    })
    .map((lesson, idx) => ({ lesson, idx }))
    .sort((a, b) => {
      if (listFilters.sort === 'teachingDate') {
        const da = normalizeStoredDate(a.lesson.teachingDate);
        const db = normalizeStoredDate(b.lesson.teachingDate);
        if (da && db) {
          if (da !== db) return da < db ? -1 : 1;
          return a.idx - b.idx;
        }
        if (da && !db) return -1;
        if (!da && db) return 1;
        return a.idx - b.idx;
      }
      if (listFilters.sort === 'week') {
        const wa = normalizeStoredWeek(a.lesson.week);
        const wb = normalizeStoredWeek(b.lesson.week);
        if (wa !== null && wb !== null) {
          if (wa !== wb) return wa - wb;
          return a.idx - b.idx;
        }
        if (wa !== null && wb === null) return -1;
        if (wa === null && wb !== null) return 1;
        return a.idx - b.idx;
      }
      return a.idx - b.idx;
    })
    .map(({ lesson }) => lesson);
  const activeLesson = allLessons.find((lesson) => lesson.id === activeLessonId) || allLessons[0] || EMPTY_LESSON;
  const addedMaterials = addedMaterialsByLesson[activeLesson.id] || [];
  const manualMaterials = manualMaterialsByLesson[activeLesson.id] || [];
  const deletedMaterialIds = new Set(deletedMaterialsByLesson[activeLesson.id] || []);
  const allMaterials = [
    ...activeLesson.materials.filter((material) => !deletedMaterialIds.has(material.id)),
    ...addedMaterials,
    ...manualMaterials,
  ];
  const preparedItems = preparationsByLesson[activeLesson.id] || [];
  const totalCount = allMaterials.length;
  const checkedCount = preparedItems.slice(0, totalCount).filter(Boolean).length;
  const progress = totalCount ? Math.round((checkedCount / totalCount) * 100) : 0;
  const materialsSummary = {
    available: allMaterials.filter(isMaterialInLesson).length,
    total: allMaterials.length,
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preparationsByLesson));
      setSaveError(false);
    } catch (error) {
      console.error('Không thể lưu trạng thái học liệu:', error);
      setSaveError(true);
    }
  }, [preparationsByLesson]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        REVIEW_CONFIRMATION_STORAGE_KEY,
        JSON.stringify(reviewConfirmationsByLesson),
      );
      setReviewConfirmationSaveError(false);
    } catch (error) {
      console.error('Không thể lưu trạng thái xác nhận đã kiểm tra:', error);
      setReviewConfirmationSaveError(true);
    }
  }, [reviewConfirmationsByLesson]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LESSON_EDITS_STORAGE_KEY,
        JSON.stringify(lessonEditsByLesson),
      );
    } catch (error) {
      console.error('Không thể lưu bản chỉnh sửa giáo án:', error);
    }
  }, [lessonEditsByLesson]);

  useEffect(() => {
    try {
      persistLocalStorageUpdates([
        [UPLOADS_STORAGE_KEY, JSON.stringify(addedMaterialsByLesson)],
        [MANUAL_MATERIALS_STORAGE_KEY, JSON.stringify(manualMaterialsByLesson)],
        [DELETED_MATERIALS_STORAGE_KEY, JSON.stringify(deletedMaterialsByLesson)],
      ]);
      setMetadataSaveError(false);
    } catch (error) {
      console.error('Không thể lưu danh sách học liệu đã thêm:', error);
      setMetadataSaveError(true);
    }
  }, [addedMaterialsByLesson, manualMaterialsByLesson, deletedMaterialsByLesson]);

  useEffect(() => {
    if (!isNewLessonModalOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !isSubmittingNewLesson && !isNdaModalOpen) {
        setIsNewLessonModalOpen(false);
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isNewLessonModalOpen, isSubmittingNewLesson, isNdaModalOpen]);

  useEffect(
    () => () => {
      window.clearTimeout(toastTimeoutRef.current);
      documentObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    if (activePage !== 'lessons') return;
    const targetUrl = buildLessonsListUrl(listFilters);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, [activePage, listFilters]);

  useEffect(() => {
    setDocumentError('');
  }, [activeLesson.id]);

  function openNewLessonModal() {
    setNewLessonForm({
      subject: '',
      grade: '',
      title: '',
      periods: '1',
      minutesPerPeriod: '45',
      week: '',
      teachingDateInput: '',
      note: '',
    });
    setNewLessonFile(null);
    setNewLessonErrors({});
    setNewLessonSubmitError('');
    setFileScheduleSuggestion(null);
    setIsNdaModalOpen(false);
    setNdaSubmitError('');
    setIsNewLessonModalOpen(true);
  }

  function updateNewLessonForm(field, value) {
    if (field === 'periods' || field === 'minutesPerPeriod') {
      if (value !== '' && !/^\d+$/.test(value)) return;
    }
    setNewLessonForm((current) => ({ ...current, [field]: value }));
    const errKey = field === 'teachingDateInput' ? 'teachingDate' : field;
    setNewLessonErrors((current) => ({ ...current, [errKey]: '' }));
    setNewLessonSubmitError('');
  }

  function validateNewLessonField(field) {
    const errors = validateNewLessonForm(newLessonForm, newLessonFile);
    const errKey = field === 'teachingDateInput' ? 'teachingDate' : field;
    setNewLessonErrors((current) => ({ ...current, [errKey]: errors[errKey] || '' }));
  }

  async function handleNewLessonFile(file) {
    const fileError = getLessonFileError(file);
    setNewLessonErrors((current) => ({ ...current, file: fileError }));
    setNewLessonSubmitError('');
    setFileScheduleSuggestion(null);
    if (fileError || !file) {
      setNewLessonFile(null);
      return;
    }

    setNewLessonFile(file);
    const fallbackTitle = beautifyFileNameTitle(file.name);
    setNewLessonForm((current) => ({
      ...current,
      title: current.title || fallbackTitle,
    }));

    // Ưu tiên trích dòng tiêu đề đầu tiên và gợi ý Tuần/Ngày từ nội dung tệp
    try {
      const text = await extractTextFromLessonFile(file);
      const firstLine = (text || '')
        .split(/\r?\n/)
        .map((line) => line.replace(/^#+\s*/, '').trim())
        .find((line) => line.length >= 4 && line.length <= 120);
      if (firstLine) {
        setNewLessonForm((current) => ({
          ...current,
          title:
            !current.title || current.title === fallbackTitle
              ? firstLine
              : current.title,
        }));
      }
      const suggestion = suggestScheduleFromText(file.name, text);
      if (suggestion.suggestedWeek !== null || suggestion.suggestedDate !== null) {
        setFileScheduleSuggestion(suggestion);
      }
    } catch {
      const suggestion = suggestScheduleFromText(file.name, '');
      if (suggestion.suggestedWeek !== null || suggestion.suggestedDate !== null) {
        setFileScheduleSuggestion(suggestion);
      }
    }
  }

  function showToast(message, duration = 4000) {
    window.clearTimeout(toastTimeoutRef.current);
    setToastMessage(message);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(''), duration);
  }

  function submitNewLesson(event) {
    event.preventDefault();
    const errors = validateNewLessonForm(newLessonForm, newLessonFile);
    setNewLessonErrors(errors);
    if (Object.keys(errors).length) return;
    setNdaSubmitError('');
    setIsNdaModalOpen(true);
  }

  async function confirmSubmitNewLessonWithNda({ ndaAccepted, ndaVersion }) {
    if (isSubmittingNewLesson) return;

    const lessonId = `uploaded-lesson-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fileId = `lesson-file-${lessonId}`;
    const periods = Number(newLessonForm.periods);
    const minutesPerPeriod = Number(newLessonForm.minutesPerPeriod);
    const weekCheck = validateWeekInput(newLessonForm.week);
    const dateCheck = parseUserDateInput(newLessonForm.teachingDateInput);

    setIsSubmittingNewLesson(true);
    setNdaSubmitError('');
    setNewLessonSubmitError('');

    let ndaConsent;
    try {
      const submitRes = await submitLessonWithNda({
        ndaAccepted,
        ndaVersion,
        lessonMeta: {
          subject: newLessonForm.subject,
          grade: newLessonForm.grade,
          title: newLessonForm.title.trim(),
          periods,
          minutesPerPeriod,
          week: weekCheck.week,
          teachingDate: dateCheck.iso,
          note: newLessonForm.note.trim(),
        },
      });
      ndaConsent = submitRes?.ndaConsent;
    } catch (ndaError) {
      setNdaSubmitError(
        ndaError?.message || 'Không thể xác nhận cam kết bảo mật. Vui lòng thử lại.',
      );
      setIsSubmittingNewLesson(false);
      return;
    }

    setIsAnalyzingAi(true);
    let aiResult = null;
    try {
      const extractedText = await extractTextFromLessonFile(newLessonFile);
      aiResult = await analyzeLessonWithGemini({
        model: 'gemini-3.5-flash-lite',
        lessonMeta: {
          subject: newLessonForm.subject,
          grade: newLessonForm.grade,
          title: newLessonForm.title.trim(),
          periods,
          minutesPerPeriod,
          note: newLessonForm.note.trim(),
        },
        extractedText,
      });
    } catch (aiError) {
      console.warn('Không thể phân tích tự động bằng AI, tiếp tục lưu giáo án cục bộ:', aiError);
      aiResult = null;
    } finally {
      setIsAnalyzingAi(false);
    }

    const uploadedLesson = {
      id: lessonId,
      subject: newLessonForm.subject,
      grade: newLessonForm.grade,
      title: newLessonForm.title.trim(),
      periods,
      minutesPerPeriod,
      duration: periods * minutesPerPeriod,
      plannedMinutes: periods * minutesPerPeriod,
      week: weekCheck.week,
      teachingDate: dateCheck.iso,
      description: aiResult
        ? aiResult.description
        : 'Tệp được lưu cục bộ trên thiết bị. Nội dung chưa được ứng dụng tự động phân tích.',
      outline: aiResult ? aiResult.outline : [],
      materials: aiResult ? aiResult.materials : [],
      timeEstimate: aiResult ? aiResult.timeEstimate : undefined,
      analyzedByAi: Boolean(aiResult),
      ndaConsent,
      note: newLessonForm.note.trim(),
      fileId,
      fileName: newLessonFile.name,
      fileSize: newLessonFile.size,
      fileMime: newLessonFile.type || '',
      uploadedAt: new Date().toISOString(),
    };
    const nextUploadedLessons = [uploadedLesson, ...uploadedLessons];

    try {
      await saveFilesLocally([{ id: fileId, file: newLessonFile }]);
      try {
        window.localStorage.setItem(USER_LESSONS_STORAGE_KEY, JSON.stringify(nextUploadedLessons));
      } catch (error) {
        try {
          await removeFilesLocally([fileId]);
        } catch (cleanupError) {
          console.error('Không thể dọn tệp giáo án chưa lưu:', cleanupError);
        }
        throw error;
      }
      setUploadedLessons(nextUploadedLessons);
      const initialPrepared = aiResult && aiResult.materials.length > 0
        ? aiResult.materials.map(() => false)
        : [];
      if (aiResult && aiResult.materials.length > 0) {
        setPreparationsByLesson((current) => ({
          ...current,
          [lessonId]: initialPrepared,
        }));
      }
      recordLessonChange(
        uploadedLesson,
        {
          preparedItems: initialPrepared,
          addedMaterials: [],
          manualMaterials: [],
          deletedMaterialIds: [],
          reviewConfirmation: {
            reviewed: false,
            reviewedAt: null,
            checkedDuration: false,
            checkedObjectives: false,
            checkedMaterialsWhenEmpty: false,
          },
        },
        `Đã tạo giáo án "${uploadedLesson.title}"`,
        'CREATE',
      );
      setIsNdaModalOpen(false);
      setIsNewLessonModalOpen(false);
      showToast(
        aiResult
          ? `AI đã phân tích xong '${uploadedLesson.title}'`
          : `Đã gửi giáo án '${uploadedLesson.title}' để rà soát`,
      );
    } catch (error) {
      console.error('Không thể lưu giáo án đã tải lên:', error);
      setNdaSubmitError('Không thể lưu giáo án trên thiết bị. Vui lòng kiểm tra dung lượng hoặc cài đặt trình duyệt.');
    } finally {
      setIsSubmittingNewLesson(false);
      setIsAnalyzingAi(false);
    }
  }

  useEffect(() => {
    const handlePopState = () => {
      const route = parseRouteFromLocation();
      setActivePage(route.page);
      setLessonOrigin(route.from);
      if (route.lessonId) {
        setActiveLessonId(route.lessonId);
      }
      if (route.listFilters) {
        setListFilters(route.listFilters);
      }
      setDocumentError('');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const activeSidebarId = activePage === 'history' ? 'history' : 'lesson-picker';

  function buildLessonSnapshot(lesson, overrides = {}) {
    if (!lesson || lesson.id === EMPTY_LESSON.id) return null;
    const lessonId = lesson.id;
    return {
      lesson: overrides.lesson || lesson,
      preparedItems: overrides.preparedItems ?? (preparationsByLesson[lessonId] || []),
      addedMaterials: overrides.addedMaterials ?? (addedMaterialsByLesson[lessonId] || []),
      manualMaterials: overrides.manualMaterials ?? (manualMaterialsByLesson[lessonId] || []),
      deletedMaterialIds:
        overrides.deletedMaterialIds ?? (deletedMaterialsByLesson[lessonId] || []),
      reviewConfirmation: overrides.reviewConfirmation ?? (
        reviewConfirmationsByLesson[lessonId] || {
          reviewed: false,
          reviewedAt: null,
          checkedDuration: false,
          checkedObjectives: false,
          checkedMaterialsWhenEmpty: false,
        }
      ),
    };
  }

  function recordLessonChange(lesson, overrides, description, actionType = 'EDIT') {
    const snapshot = buildLessonSnapshot(lesson, overrides);
    if (!snapshot) return;
    const result = saveLessonVersion(lesson.id, snapshot, description, actionType);
    if (result.versions) setLessonVersions(result.versions);
    if (result.logs) setActivityLogs(result.logs);
  }

  function handleRestoreDeletedLesson(log) {
    if (!log?.lessonId) return;
    const lessonId = log.lessonId;
    const snap = log.details?.snapshot || null;
    const isSample = sampleLessons.some((item) => item.id === lessonId);

    if (isSample) {
      const nextDeletedSampleLessonIds = deletedSampleLessonIds.filter((id) => id !== lessonId);
      try {
        window.localStorage.setItem(
          DELETED_SAMPLE_LESSONS_STORAGE_KEY,
          JSON.stringify(nextDeletedSampleLessonIds),
        );
      } catch (error) {
        console.error('Không thể khôi phục giáo án mẫu đã xóa:', error);
      }
      setDeletedSampleLessonIds(nextDeletedSampleLessonIds);
      if (snap?.lesson) {
        setLessonEditsByLesson((current) => ({
          ...current,
          [lessonId]: snap.lesson,
        }));
      }
    } else if (snap?.lesson) {
      const nextUploaded = [
        snap.lesson,
        ...uploadedLessons.filter((item) => item.id !== lessonId),
      ];
      try {
        window.localStorage.setItem(USER_LESSONS_STORAGE_KEY, JSON.stringify(nextUploaded));
      } catch (error) {
        console.error('Không thể khôi phục giáo án đã xóa:', error);
        showToast('Không thể khôi phục giáo án trên thiết bị này.');
        return;
      }
      setUploadedLessons(nextUploaded);
    } else {
      showToast('Không tìm thấy dữ liệu để khôi phục giáo án này.');
      return;
    }

    if (snap) {
      setPreparationsByLesson((current) => ({
        ...current,
        [lessonId]: Array.isArray(snap.preparedItems) ? snap.preparedItems.map(Boolean) : [],
      }));
      setAddedMaterialsByLesson((current) => ({
        ...current,
        [lessonId]: Array.isArray(snap.addedMaterials) ? snap.addedMaterials : [],
      }));
      setManualMaterialsByLesson((current) => ({
        ...current,
        [lessonId]: Array.isArray(snap.manualMaterials) ? snap.manualMaterials : [],
      }));
      setDeletedMaterialsByLesson((current) => ({
        ...current,
        [lessonId]: Array.isArray(snap.deletedMaterialIds) ? snap.deletedMaterialIds : [],
      }));
      if (snap.reviewConfirmation) {
        setReviewConfirmationsByLesson((current) => ({
          ...current,
          [lessonId]: snap.reviewConfirmation,
        }));
      }
    }

    const lessonTitle = snap?.lesson?.title || log.lessonTitle || 'Giáo án';
    const logRes = logActivity({
      lessonId,
      lessonTitle,
      actionType: 'RESTORE',
      description: `Đã khôi phục giáo án đã xóa "${lessonTitle}"`,
    });
    if (logRes.logs) setActivityLogs(logRes.logs);
    showToast(`Đã khôi phục giáo án '${lessonTitle}'`);
  }

  function handleRestoreLessonVersion(lessonId, versionId) {
    const result = restoreLessonVersion(lessonId, versionId);
    if (!result.ok) {
      showToast(result.error || 'Không thể khôi phục phiên bản.');
      return;
    }

    const snap = result.restoredSnapshot || {};
    const restoredLesson = snap.lesson;
    if (restoredLesson) {
      const isUserLesson = uploadedLessons.some((l) => l.id === lessonId);
      if (isUserLesson) {
        const nextUploaded = uploadedLessons.map((l) =>
          l.id === lessonId ? { ...l, ...restoredLesson } : l,
        );
        try {
          window.localStorage.setItem(USER_LESSONS_STORAGE_KEY, JSON.stringify(nextUploaded));
        } catch (error) {
          console.error('Không thể lưu giáo án đã khôi phục:', error);
        }
        setUploadedLessons(nextUploaded);
      } else {
        setLessonEditsByLesson((current) => ({
          ...current,
          [lessonId]: restoredLesson,
        }));
      }
      if (deletedSampleLessonIds.includes(lessonId)) {
        const nextDeleted = deletedSampleLessonIds.filter((id) => id !== lessonId);
        try {
          window.localStorage.setItem(
            DELETED_SAMPLE_LESSONS_STORAGE_KEY,
            JSON.stringify(nextDeleted),
          );
        } catch (error) {
          console.error('Không thể khôi phục giáo án mẫu đã xóa:', error);
        }
        setDeletedSampleLessonIds(nextDeleted);
      }
    }

    setPreparationsByLesson((current) => ({
      ...current,
      [lessonId]: Array.isArray(snap.preparedItems) ? snap.preparedItems.map(Boolean) : [],
    }));
    setAddedMaterialsByLesson((current) => ({
      ...current,
      [lessonId]: Array.isArray(snap.addedMaterials) ? snap.addedMaterials : [],
    }));
    setManualMaterialsByLesson((current) => ({
      ...current,
      [lessonId]: Array.isArray(snap.manualMaterials) ? snap.manualMaterials : [],
    }));
    setDeletedMaterialsByLesson((current) => ({
      ...current,
      [lessonId]: Array.isArray(snap.deletedMaterialIds) ? snap.deletedMaterialIds : [],
    }));
    if (snap.reviewConfirmation) {
      setReviewConfirmationsByLesson((current) => ({
        ...current,
        [lessonId]: snap.reviewConfirmation,
      }));
    }

    if (result.versions) setLessonVersions(result.versions);
    if (result.logs) setActivityLogs(result.logs);
    showToast(`Đã khôi phục giáo án về Phiên bản ${result.targetVersion.versionNumber}`);
  }

  function openEditLessonModal() {
    const existingWeek = normalizeStoredWeek(activeLesson.week);
    const existingDate = normalizeStoredDate(activeLesson.teachingDate);
    setEditLessonForm({
      title: activeLesson.title || '',
      subject: activeLesson.subject || '',
      grade: String(activeLesson.grade || ''),
      periods: String(getPeriodCount(activeLesson)),
      minutesPerPeriod: String(getMinutesPerPeriod(activeLesson) || 45),
      week: existingWeek !== null ? String(existingWeek) : '',
      teachingDateInput: existingDate ? formatIsoToDisplay(existingDate) : '',
      description: activeLesson.description || '',
      note: activeLesson.note || '',
    });
    setEditLessonErrors({});
    setIsEditLessonModalOpen(true);
  }

  function submitEditLesson(event) {
    event.preventDefault();
    const trimmedTitle = editLessonForm.title.trim();
    const weekCheck = validateWeekInput(editLessonForm.week);
    const dateCheck = parseUserDateInput(editLessonForm.teachingDateInput);
    const nextErrors = {};
    if (!trimmedTitle) nextErrors.title = 'Vui lòng nhập tên giáo án.';
    if (!weekCheck.ok) nextErrors.week = weekCheck.error;
    if (!dateCheck.ok) nextErrors.teachingDate = dateCheck.error;
    setEditLessonErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const periods = Math.max(1, Math.min(10, Number(editLessonForm.periods) || 1));
    const minutesPerPeriod = Math.max(
      1,
      Math.min(120, Number(editLessonForm.minutesPerPeriod) || 45),
    );
    const updatedLesson = {
      ...activeLesson,
      title: trimmedTitle,
      subject: editLessonForm.subject || activeLesson.subject,
      grade: editLessonForm.grade || activeLesson.grade,
      periods,
      minutesPerPeriod,
      duration: periods * minutesPerPeriod,
      plannedMinutes: periods * minutesPerPeriod,
      week: weekCheck.week,
      teachingDate: dateCheck.iso,
      description: editLessonForm.description.trim(),
      note: editLessonForm.note.trim(),
    };

    const isUserLesson = uploadedLessons.some((l) => l.id === activeLesson.id);
    if (isUserLesson) {
      const nextUploaded = uploadedLessons.map((l) =>
        l.id === activeLesson.id ? updatedLesson : l,
      );
      try {
        window.localStorage.setItem(USER_LESSONS_STORAGE_KEY, JSON.stringify(nextUploaded));
      } catch (error) {
        console.error('Không thể lưu chỉnh sửa giáo án:', error);
      }
      setUploadedLessons(nextUploaded);
    } else {
      setLessonEditsByLesson((current) => ({
        ...current,
        [activeLesson.id]: updatedLesson,
      }));
    }

    const changes = [];
    if (activeLesson.title !== updatedLesson.title) changes.push('tên giáo án');
    if ((activeLesson.description || '') !== updatedLesson.description) {
      changes.push('mục tiêu bài học');
    }
    if ((activeLesson.note || '') !== updatedLesson.note) changes.push('ghi chú');
    if (
      activeLesson.subject !== updatedLesson.subject ||
      String(activeLesson.grade) !== String(updatedLesson.grade)
    ) {
      changes.push('môn/lớp');
    }
    if (getPlannedMinutes(activeLesson) !== updatedLesson.plannedMinutes) {
      changes.push('thời lượng');
    }
    const desc = changes.length
      ? `Đã chỉnh sửa ${changes.join(', ')} của giáo án "${updatedLesson.title}"`
      : `Đã chỉnh sửa giáo án "${updatedLesson.title}"`;

    recordLessonChange(updatedLesson, { lesson: updatedLesson }, desc, 'EDIT');
    setIsEditLessonModalOpen(false);
    showToast('Đã lưu chỉnh sửa giáo án');
  }

  function navigateToSection() {
    setDocumentError('');
    setActivePage('lessons');
    setLessonOrigin('lessons');
    const targetUrl = buildLessonsListUrl(listFilters);
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  }

  function navigateToHistory() {
    setDocumentError('');
    setActivePage('history');
    setLessonOrigin('history');
    if (window.location.pathname !== '/history') {
      window.history.pushState(null, '', '/history');
    }
  }

  function openLesson(lessonId) {
    setActiveLessonId(lessonId);
    setActivePage('review');
    setLessonOrigin('lessons');
    setDocumentError('');
    const targetUrl = buildReadinessPath(lessonId);
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  }

  function openLessonDocument(lessonId) {
    setActiveLessonId(lessonId);
    setActivePage('document');
    setLessonOrigin('lessons');
    setDocumentError('');
    const targetUrl = buildDocumentPath(lessonId);
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  }

  async function loadLessonDocumentFile(lessonId) {
    const targetLesson = allLessons.find((l) => l.id === lessonId);
    const storageKey = targetLesson?.fileId || lessonId;
    const localFile = await getFileLocally(storageKey);
    if (localFile) return localFile;

    // Nếu là giáo án mẫu chưa có tệp thay thế trong IndexedDB -> tải file DOCX/PDF thật từ public/samples
    const sample = sampleLessons.find((s) => s.id === lessonId);
    if (!sample) return null;

    if (sample.documentUrl) {
      const response = await fetch(sample.documentUrl);
      if (response.ok) {
        const blob = await response.blob();
        const fileName = sample.fileName || `${sample.id}.pdf`;
        const mimeType = sample.fileMime || blob.type || 'application/octet-stream';
        return new File([blob], fileName, { type: mimeType });
      }
    }
    return null;
  }

  async function handleReplaceLessonFile(lessonId, newFile) {
    const targetLesson = allLessons.find((l) => l.id === lessonId);
    const storageKey = targetLesson?.fileId || lessonId;
    await saveFilesLocally([{ id: storageKey, file: newFile }]);

    const nowIso = new Date().toISOString();
    const isUserLesson = uploadedLessons.some((l) => l.id === lessonId);
    if (isUserLesson) {
      const nextUploaded = uploadedLessons.map((l) =>
        l.id === lessonId
          ? {
            ...l,
            fileId: storageKey,
            fileName: newFile.name,
            fileSize: newFile.size,
            fileMime: newFile.type || '',
            uploadedAt: nowIso,
          }
          : l,
      );
      window.localStorage.setItem(
        USER_LESSONS_STORAGE_KEY,
        JSON.stringify(nextUploaded),
      );
      setUploadedLessons(nextUploaded);
      const updated = nextUploaded.find((l) => l.id === lessonId);
      if (updated) {
        recordLessonChange(updated, { lesson: updated }, `Đã tải lên tệp mới "${newFile.name}"`, 'UPLOAD');
      }
    } else if (targetLesson) {
      const updated = {
        ...targetLesson,
        fileId: storageKey,
        fileName: newFile.name,
        fileSize: newFile.size,
        fileMime: newFile.type || '',
        uploadedAt: nowIso,
      };
      setLessonEditsByLesson((current) => ({ ...current, [lessonId]: updated }));
      recordLessonChange(updated, { lesson: updated }, `Đã tải lên tệp mới "${newFile.name}"`, 'UPLOAD');
    }
    showToast(`Đã cập nhật tệp '${newFile.name}'`);
  }

  async function openSubmittedDocument() {
    setDocumentError('');
    if (activeLesson.documentUrl) {
      const documentTab = window.open(activeLesson.documentUrl, '_blank');
      if (!documentTab) setDocumentError('Trình duyệt đã chặn cửa sổ xem tài liệu. Hãy cho phép mở cửa sổ bật lên rồi thử lại.');
      else documentTab.opener = null;
      return;
    }

    if (!activeLesson.fileId) return;
    const documentTab = window.open('', '_blank');
    if (!documentTab) {
      setDocumentError('Trình duyệt đã chặn cửa sổ xem tài liệu. Hãy cho phép mở cửa sổ bật lên rồi thử lại.');
      return;
    }
    documentTab.opener = null;
    documentTab.document.title = activeLesson.fileName || 'Tài liệu giáo án';
    documentTab.document.body.textContent = 'Đang mở tài liệu...';

    try {
      const file = await getFileLocally(activeLesson.fileId);
      if (!file) throw new Error('Không tìm thấy tệp giáo án đã lưu trên thiết bị.');
      const url = URL.createObjectURL(file);
      documentObjectUrlsRef.current.add(url);
      if (!documentTab.closed) documentTab.location.replace(url);
    } catch (error) {
      console.error('Không thể mở tài liệu giáo án:', error);
      documentTab.close();
      setDocumentError('Không mở được tài liệu đã gửi trên thiết bị này. Vui lòng kiểm tra bộ nhớ trình duyệt.');
    }
  }

  async function deleteLesson(lesson) {
    setLessonDeleteError('');
    setIsDeletingLesson(true);
    const nextUploadedLessons = uploadedLessons.filter((item) => item.id !== lesson.id);
    const nextDeletedSampleLessonIds = lesson.fileId
      ? deletedSampleLessonIds
      : [...new Set([...deletedSampleLessonIds, lesson.id])];
    const nextPreparations = { ...preparationsByLesson };
    const nextAddedMaterials = { ...addedMaterialsByLesson };
    const nextManualMaterials = { ...manualMaterialsByLesson };
    const nextDeletedMaterials = { ...deletedMaterialsByLesson };
    const materialsToDelete = addedMaterialsByLesson[lesson.id] || [];
    delete nextPreparations[lesson.id];
    delete nextAddedMaterials[lesson.id];
    delete nextManualMaterials[lesson.id];
    delete nextDeletedMaterials[lesson.id];
    const filesToDelete = [
      ...(lesson.fileId ? [lesson.fileId] : []),
      ...materialsToDelete.map((material) => material.id),
    ];
    const storageUpdates = [
      [USER_LESSONS_STORAGE_KEY, JSON.stringify(nextUploadedLessons)],
      [DELETED_SAMPLE_LESSONS_STORAGE_KEY, JSON.stringify(nextDeletedSampleLessonIds)],
      [STORAGE_KEY, JSON.stringify(nextPreparations)],
      [UPLOADS_STORAGE_KEY, JSON.stringify(nextAddedMaterials)],
      [MANUAL_MATERIALS_STORAGE_KEY, JSON.stringify(nextManualMaterials)],
      [DELETED_MATERIALS_STORAGE_KEY, JSON.stringify(nextDeletedMaterials)],
    ];

    const deletedSnapshot = buildLessonSnapshot(lesson);

    let restoreStorage;
    try {
      restoreStorage = persistLocalStorageUpdates(storageUpdates);
      setUploadedLessons(nextUploadedLessons);
      setDeletedSampleLessonIds(nextDeletedSampleLessonIds);
      setPreparationsByLesson(nextPreparations);
      setAddedMaterialsByLesson(nextAddedMaterials);
      setManualMaterialsByLesson(nextManualMaterials);
      setDeletedMaterialsByLesson(nextDeletedMaterials);
      if (activeLessonId === lesson.id) {
        const remainingLessons = [
          ...nextUploadedLessons,
          ...sampleLessons.filter((item) => !nextDeletedSampleLessonIds.includes(item.id)),
        ];
        setActiveLessonId(remainingLessons[0]?.id || EMPTY_LESSON.id);
      }
      setLessonPendingDeletion(null);
      const logRes = logActivity({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        actionType: 'DELETE',
        description: `Đã xóa giáo án "${lesson.title}"`,
        details: deletedSnapshot ? { snapshot: deletedSnapshot } : null,
      });
      if (logRes.logs) setActivityLogs(logRes.logs);
      showToast('Đã xóa giáo án', 3000);
    } catch (error) {
      restoreStorage?.();
      console.error('Không thể xóa giáo án:', error);
      setLessonDeleteError('Không thể xóa, vui lòng thử lại.');
    } finally {
      setIsDeletingLesson(false);
    }
  }

  function requestLessonDeletion(lesson) {
    setLessonDeleteError('');
    setLessonPendingDeletion(lesson);
  }

  function cancelLessonDeletion() {
    if (isDeletingLesson) return;
    setLessonDeleteError('');
    setLessonPendingDeletion(null);
  }

  function togglePreparedMaterial(index) {
    const currentItems = preparationsByLesson[activeLesson.id] || [];
    const nextItems = Array.from({ length: totalCount }, (_, itemIndex) =>
      itemIndex === index
        ? !Boolean(currentItems[itemIndex])
        : Boolean(currentItems[itemIndex]),
    );
    const prevChecked = currentItems.slice(0, totalCount).filter(Boolean).length;
    const nextChecked = nextItems.slice(0, totalCount).filter(Boolean).length;
    const targetName = allMaterials[index]?.name || 'học liệu';

    setPreparationsByLesson((current) => ({
      ...current,
      [activeLesson.id]: nextItems,
    }));

    const prevConfirm = reviewConfirmationsByLesson[activeLesson.id];
    let nextConfirmOverride;
    if (totalCount > 0 && nextChecked < totalCount && prevConfirm?.reviewed) {
      nextConfirmOverride = { ...prevConfirm, reviewed: false, reviewedAt: null };
      setReviewConfirmationsByLesson((current) => ({
        ...current,
        [activeLesson.id]: nextConfirmOverride,
      }));
    }

    recordLessonChange(
      activeLesson,
      {
        preparedItems: nextItems,
        ...(nextConfirmOverride ? { reviewConfirmation: nextConfirmOverride } : {}),
      },
      `Đã cập nhật checklist từ ${prevChecked}/${totalCount} lên ${nextChecked}/${totalCount} (${targetName})`,
      'CHECKLIST',
    );
  }

  async function addManualMaterial({ name, type, file }) {
    const id = file
      ? `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (file) {
      setUploadError('');
      setIsUploading(true);
      try {
        await saveFilesLocally([{ id, file }]);
      } catch (error) {
        console.error('Không thể thêm học liệu:', error);
        setUploadError('Không thể lưu tệp trên thiết bị. Hãy thử lại hoặc chọn tệp nhỏ hơn.');
        setIsUploading(false);
        return false;
      } finally {
        setIsUploading(false);
      }
    }

    const material = {
      id,
      name,
      type,
      owner: 'teacher',
      available: Boolean(file),
      status: file ? 'available' : 'missing',
      checked: Boolean(file),
      source: 'manual',
      hasLocalFile: Boolean(file),
      fileName: file ? file.name : '',
      size: file ? file.size : 0,
      uploadedAt: file ? new Date().toISOString() : '',
    };
    const nextManual = [...(manualMaterialsByLesson[activeLesson.id] || []), material];
    const currentItems = preparationsByLesson[activeLesson.id] || [];
    const alignedItems = Array.from({ length: totalCount }, (_, index) =>
      Boolean(currentItems[index]),
    );
    const nextPrepared = [...alignedItems, Boolean(file)];

    setManualMaterialsByLesson((current) => ({
      ...current,
      [activeLesson.id]: nextManual,
    }));
    setPreparationsByLesson((current) => ({
      ...current,
      [activeLesson.id]: nextPrepared,
    }));
    recordLessonChange(
      activeLesson,
      { manualMaterials: nextManual, preparedItems: nextPrepared },
      `Đã thêm học liệu "${name}" vào checklist`,
      'CHECKLIST',
    );
    return true;
  }

  async function handleOpenMaterialInNewTab(material) {
    setUploadError('');
    try {
      await openMaterialInNewTab({
        material,
        getFileLocally,
        objectUrlsSet: documentObjectUrlsRef.current,
      });
    } catch (error) {
      console.error('Không thể mở học liệu ở trang mới:', error);
      setUploadError(
        error?.message || 'Không thể mở tệp này ở trang mới. Vui lòng thử lại.',
      );
    }
  }

  function requestMaterialDeletion(material, index) {
    setMaterialDeleteError('');
    setMaterialPendingDeletion({
      ...material,
      index,
    });
  }

  function cancelMaterialDeletion() {
    if (isDeletingMaterial) return;
    setMaterialPendingDeletion(null);
    setMaterialDeleteError('');
  }

  async function confirmDeleteMaterial() {
    if (!materialPendingDeletion || isDeletingMaterial) return;

    const targetId = materialPendingDeletion.id;
    const foundIndex = allMaterials.findIndex((material) =>
      targetId !== undefined && targetId !== null
        ? String(material.id) === String(targetId)
        : false,
    );
    const materialIndex =
      foundIndex >= 0 ? foundIndex : materialPendingDeletion.index;

    if (materialIndex < 0 || materialIndex >= allMaterials.length) {
      setMaterialPendingDeletion(null);
      return;
    }

    const lessonId = activeLesson.id;
    const materialCount = totalCount;
    const material = allMaterials[materialIndex];
    const resolvedId = material.id;

    setIsDeletingMaterial(true);
    setMaterialDeleteError('');
    try {
      let nextAdded = addedMaterialsByLesson[lessonId] || [];
      let nextManual = manualMaterialsByLesson[lessonId] || [];
      let nextDeleted = deletedMaterialsByLesson[lessonId] || [];

      if (material.source === 'device') {
        await removeFilesLocally([resolvedId]);
        nextAdded = nextAdded.filter((item) => String(item.id) !== String(resolvedId));
        setAddedMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: nextAdded,
        }));
      } else if (material.source === 'manual') {
        if (material.hasLocalFile) {
          await removeFilesLocally([resolvedId]);
        }
        nextManual = nextManual.filter((item) => String(item.id) !== String(resolvedId));
        setManualMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: nextManual,
        }));
      } else {
        nextDeleted = [...new Set([...nextDeleted, resolvedId])];
        setDeletedMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: nextDeleted,
        }));
      }

      const currentItems = preparationsByLesson[lessonId] || [];
      const nextPrepared = Array.from({ length: materialCount }, (_, index) =>
        Boolean(currentItems[index]),
      ).filter((_, index) => index !== materialIndex);
      setPreparationsByLesson((current) => ({
        ...current,
        [lessonId]: nextPrepared,
      }));

      recordLessonChange(
        activeLesson,
        {
          addedMaterials: nextAdded,
          manualMaterials: nextManual,
          deletedMaterialIds: nextDeleted,
          preparedItems: nextPrepared,
        },
        `Đã xóa học liệu "${material.name}" khỏi checklist`,
        'CHECKLIST',
      );

      setMaterialPendingDeletion(null);
      showToast('Đã xóa học liệu');
    } catch (error) {
      console.error('Không thể xóa học liệu:', error);
      setMaterialDeleteError('Không thể xóa học liệu, vui lòng thử lại');
    } finally {
      setIsDeletingMaterial(false);
    }
  }

  function requestMaterialUpload(lessonId) {
    setUploadTargetLessonId(lessonId);
    setUploadError('');
    uploadInputRef.current?.click();
  }

  async function handleUploadMaterials(event) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) {
      setUploadTargetLessonId(null);
      return;
    }

    const lessonId = uploadTargetLessonId || activeLesson.id;
    const targetLesson = allLessons.find((lesson) => lesson.id === lessonId) || EMPTY_LESSON;
    const existingUploads = addedMaterialsByLesson[lessonId] || [];
    const existingManualMaterials = manualMaterialsByLesson[lessonId] || [];
    const insertionIndex = targetLesson.materials.length + existingUploads.length;
    const currentMaterialCount = insertionIndex + existingManualMaterials.length;
    const newMaterials = files.map((file) => {
      const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const extension = file.name.includes('.')
        ? file.name.split('.').pop().toUpperCase()
        : 'TÀI LIỆU';
      return {
        id,
        file,
        metadata: {
          id,
          name: file.name,
          type: `${extension} · Tài liệu`,
          size: file.size,
          source: 'device',
          available: true,
          status: 'available',
          uploadedAt: new Date().toISOString(),
        },
      };
    });

    setUploadError('');
    setIsUploading(true);
    try {
      await saveFilesLocally(newMaterials);
      const nextAdded = [
        ...existingUploads,
        ...newMaterials.map(({ metadata }) => metadata),
      ];
      const alignedItems = Array.from({ length: currentMaterialCount }, (_, index) =>
        Boolean(preparationsByLesson[lessonId]?.[index]),
      );
      alignedItems.splice(insertionIndex, 0, ...newMaterials.map(() => true));

      setAddedMaterialsByLesson((current) => ({
        ...current,
        [lessonId]: nextAdded,
      }));
      setPreparationsByLesson((current) => ({
        ...current,
        [lessonId]: alignedItems,
      }));
      recordLessonChange(
        targetLesson,
        { addedMaterials: nextAdded, preparedItems: alignedItems },
        `Đã tải lên ${newMaterials.length} học liệu mới`,
        'CHECKLIST',
      );
    } catch (error) {
      console.error('Không thể thêm học liệu:', error);
      setUploadError('Không thể lưu tệp trên thiết bị. Hãy thử lại hoặc chọn tệp nhỏ hơn.');
    } finally {
      setIsUploading(false);
      setUploadTargetLessonId(null);
      input.value = '';
    }
  }

  const canSubmitNewLesson = Object.keys(
    validateNewLessonForm(newLessonForm, newLessonFile),
  ).length === 0;
  const periodsPreview = Number.isInteger(Number(newLessonForm.periods)) ? Number(newLessonForm.periods) : 0;
  const minutesPerPeriodPreview = Number.isInteger(Number(newLessonForm.minutesPerPeriod))
    ? Number(newLessonForm.minutesPerPeriod)
    : 0;
  const plannedMinutesPreview =
    periodsPreview >= 1 && minutesPerPeriodPreview >= 1
      ? periodsPreview * minutesPerPeriodPreview
      : 0;
  const isSampleLesson = sampleLessons.some((lesson) => lesson.id === activeLesson.id);
  const isListPage = activePage === 'lessons';
  const isHistoryPage = activePage === 'history';

  const breadcrumbItems =
    activePage === 'lessons' || activePage === 'history'
      ? [
        {
          label: 'Không gian cá nhân',
          href: '/',
          onClick: () => navigateToSection(),
        },
      ]
      : activePage === 'document'
        ? [
          {
            label: 'Không gian cá nhân',
            href: '/',
            onClick: () => navigateToSection(),
          },
          {
            label: 'Giáo án của tôi',
            href: '/',
            onClick: () => navigateToSection(),
          },
          {
            label: activeLesson.title,
            href: buildReadinessPath(activeLesson.id),
            onClick: () => openLesson(activeLesson.id),
          },
        ]
        : [
          {
            label: 'Không gian cá nhân',
            href: '/',
            onClick: () => navigateToSection(),
          },
          {
            label: 'Giáo án của tôi',
            href: '/',
            onClick: () => navigateToSection(),
          },
        ];

  const breadcrumbCurrentLabel =
    activePage === 'lessons'
      ? 'Giáo án của tôi'
      : activePage === 'history'
        ? 'Lịch sử thay đổi'
        : activePage === 'document'
          ? 'Tài liệu'
          : activeLesson.title;

  const headerBackAction =
    activePage === 'review' || activePage === 'document'
      ? {
        label: 'Quay lại Giáo án của tôi',
        href: '/',
        onClick: () => navigateToSection(),
      }
      : null;

  return (
    <div className={`app-frame${isListPage || isHistoryPage || activePage === 'document' ? ' overview-mode' : ''}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href="/"
          aria-label="lessonova - Checklist giáo án"
          onClick={(event) => {
            event.preventDefault();
            navigateToSection();
          }}
        >
          <span className="brand-mark">
            <img src={appLogo} alt="Logo lessonova" className="brand-logo-img" />
          </span>
          <span>lessonova</span>
        </a>

        <div className="sidebar-caption">KHÔNG GIAN CÁ NHÂN</div>
        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          {navigation.map(({ id, label, icon: Icon }) => (
            <a
              className={`nav-link${activeSidebarId === id ? ' active' : ''}`}
              href={id === 'history' ? '/history' : '/'}
              key={id}
              onClick={(event) => {
                event.preventDefault();
                if (id === 'history') navigateToHistory();
                else navigateToSection();
              }}
            >
              <Icon size={16} strokeWidth={1.8} />
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-checkmark"><Check size={15} /></div>
          <strong>Soạn kỹ càng, giảng dễ dàng.</strong>
          <p>Rà soát nhanh việc chuẩn bị trước mỗi tiết dạy.</p>
        </div>
        <div className="sidebar-account">
          <span className="account-avatar">GV</span>
          <span><strong>Giáo viên</strong><small>Không gian cá nhân</small></span>
        </div>
      </aside>

      <main className="main-column">
        <AppHeader
          items={breadcrumbItems}
          currentLabel={breadcrumbCurrentLabel}
          backAction={headerBackAction}
          dataBadgeLabel={activeLesson.fileId ? 'Tệp lưu cục bộ' : 'Dữ liệu mẫu'}
        />

        <div className="main-content">
          {isListPage ? (
            <div className="overview-dashboard">
              <header className="page-heading overview-page-heading">
                <div className="page-title-wrap">
                  <span className="section-index">KHÔNG GIAN CÁ NHÂN</span>
                  <h1>Giáo án của tôi</h1>
                  <p>Xem các bài đã gửi rà soát và tiếp tục chuẩn bị cho tiết dạy.</p>
                </div>
                <span className="overview-total"><BookOpen size={15} /> {allLessons.length} bài đã gửi</span>
              </header>

              <section className="sent-lessons-card">
                <div className="sent-lessons-heading">
                  <div>
                    <span className="section-index">DANH SÁCH RÀ SOÁT</span>
                    <h2 ref={sentLessonsHeadingRef} tabIndex="-1">Các bài đã gửi rà soát</h2>
                    <p>Chọn một bài để xem học liệu và checklist chuẩn bị.</p>
                  </div>
                  <div className="sent-lessons-heading-actions">
                    <button
                      type="button"
                      className="secondary-button school-year-setting-btn"
                      onClick={() => {
                        setSchoolYearInput(
                          schoolYearStartDate ? formatIsoToDisplay(schoolYearStartDate) : '',
                        );
                        setSchoolYearError('');
                        setIsSchoolYearModalOpen(true);
                      }}
                      title="Cài đặt ngày bắt đầu năm học để gợi ý tuần"
                    >
                      <Calendar size={15} />
                      <span>
                        {schoolYearStartDate
                          ? `Năm học: ${formatIsoToDisplay(schoolYearStartDate)}`
                          : 'Ngày bắt đầu năm học'}
                      </span>
                    </button>
                    <button type="button" className="primary-button" onClick={openNewLessonModal}>
                      <Upload size={15} /> Tải giáo án lên
                    </button>
                    <span className="lesson-total" aria-live="polite">{filteredLessons.length} bài</span>
                  </div>
                </div>
                {(() => {
                  const hasActiveFilters =
                    Boolean(lessonSearchQuery.trim()) ||
                    listFilters.week !== 'all' ||
                    Boolean(listFilters.dateFrom) ||
                    Boolean(listFilters.dateTo) ||
                    listFilters.dateMissing ||
                    listFilters.sort !== 'newest';
                  const todayIso = getTodayIsoLocal();
                  const thisWeekRange = getWeekRangeMondayToSunday(todayIso);
                  const nextWeekRange = getNextWeekRange(todayIso);
                  const thisMonthRange = getThisMonthRange(todayIso);

                  const toggleQuickChip = (chipKey, range) => {
                    setListFilters((cur) => {
                      if (cur.quickChip === chipKey) {
                        return { ...cur, dateFrom: '', dateTo: '', dateMissing: false, quickChip: '' };
                      }
                      return {
                        ...cur,
                        dateFrom: range.from,
                        dateTo: range.to,
                        dateMissing: false,
                        quickChip: chipKey,
                      };
                    });
                  };

                  const clearAllFilters = () => {
                    setLessonSearchQuery('');
                    setDateFilterError('');
                    setListFilters({
                      week: 'all',
                      dateFrom: '',
                      dateTo: '',
                      dateMissing: false,
                      sort: 'newest',
                      quickChip: '',
                    });
                  };

                  return (
                    <div className="lesson-filters-wrap">
                      <div className="lesson-filters-main-row">
                        <label className="lesson-search">
                          <Search size={15} aria-hidden="true" />
                          <input
                            type="search"
                            value={lessonSearchQuery}
                            onChange={(event) => setLessonSearchQuery(event.target.value)}
                            placeholder="Tìm theo tên giáo án"
                            aria-label="Tìm theo tên giáo án"
                          />
                          {lessonSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setLessonSearchQuery('')}
                              aria-label="Xóa nội dung tìm kiếm"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </label>

                        <select
                          className="lesson-filter-select"
                          aria-label="Lọc theo tuần"
                          value={listFilters.week}
                          onChange={(e) =>
                            setListFilters((cur) => ({ ...cur, week: e.target.value }))
                          }
                        >
                          <option value="all">Tất cả tuần</option>
                          {availableWeekCounts.map(({ week, count }) => (
                            <option key={week} value={String(week)}>
                              Tuần {week} ({count})
                            </option>
                          ))}
                          <option value="none">Chưa gán tuần</option>
                        </select>

                        <div className="lesson-date-range-group" role="group" aria-label="Lọc theo khoảng ngày">
                          <DateInputVi
                            label="Từ ngày"
                            ariaLabel="Từ ngày"
                            isoValue={listFilters.dateFrom}
                            onInvalidError={setDateFilterError}
                            onChangeIso={(nextIso) =>
                              setListFilters((cur) => ({
                                ...cur,
                                dateFrom: nextIso,
                                dateMissing: false,
                                quickChip: '',
                              }))
                            }
                          />
                          <DateInputVi
                            label="Đến ngày"
                            ariaLabel="Đến ngày"
                            isoValue={listFilters.dateTo}
                            onInvalidError={setDateFilterError}
                            onChangeIso={(nextIso) =>
                              setListFilters((cur) => ({
                                ...cur,
                                dateTo: nextIso,
                                dateMissing: false,
                                quickChip: '',
                              }))
                            }
                          />
                        </div>

                        <select
                          className="lesson-filter-select"
                          aria-label="Sắp xếp giáo án"
                          value={listFilters.sort}
                          onChange={(e) =>
                            setListFilters((cur) => ({ ...cur, sort: e.target.value }))
                          }
                        >
                          <option value="newest">Sắp xếp: Mới tải lên</option>
                          <option value="teachingDate">Sắp xếp: Theo ngày dạy</option>
                          <option value="week">Sắp xếp: Theo tuần</option>
                        </select>
                      </div>

                      <div className="lesson-filter-chips-row">
                        <button
                          type="button"
                          className={`filter-chip${listFilters.quickChip === 'today' ? ' active' : ''}`}
                          onClick={() => toggleQuickChip('today', { from: todayIso, to: todayIso })}
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          className={`filter-chip${listFilters.quickChip === 'thisWeek' ? ' active' : ''}`}
                          onClick={() => toggleQuickChip('thisWeek', thisWeekRange)}
                        >
                          Tuần này
                        </button>
                        <button
                          type="button"
                          className={`filter-chip${listFilters.quickChip === 'nextWeek' ? ' active' : ''}`}
                          onClick={() => toggleQuickChip('nextWeek', nextWeekRange)}
                        >
                          Tuần sau
                        </button>
                        <button
                          type="button"
                          className={`filter-chip${listFilters.quickChip === 'thisMonth' ? ' active' : ''}`}
                          onClick={() => toggleQuickChip('thisMonth', thisMonthRange)}
                        >
                          Tháng này
                        </button>
                        <button
                          type="button"
                          className={`filter-chip${listFilters.dateMissing ? ' active' : ''}`}
                          onClick={() =>
                            setListFilters((cur) => ({
                              ...cur,
                              dateMissing: !cur.dateMissing,
                              dateFrom: !cur.dateMissing ? '' : cur.dateFrom,
                              dateTo: !cur.dateMissing ? '' : cur.dateTo,
                              quickChip: '',
                            }))
                          }
                        >
                          Chưa có ngày dạy
                        </button>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            className="filter-clear-btn"
                            onClick={clearAllFilters}
                          >
                            <X size={13} /> Xóa bộ lọc
                          </button>
                        )}
                      </div>

                      {(dateFilterError || dateRangeInvalid) && (
                        <p className="field-error" role="alert">
                          {dateFilterError || 'Ngày bắt đầu không được lớn hơn ngày kết thúc.'}
                        </p>
                      )}
                    </div>
                  );
                })()}
                {allLessons.length === 0 ? (
                  <div className="sent-lessons-empty">
                    <BookOpen size={25} />
                    <strong>Chưa có giáo án nào được gửi rà soát</strong>
                    <span>Tải lên giáo án đầu tiên để bắt đầu.</span>
                    <button type="button" className="primary-button" onClick={openNewLessonModal}>
                      <Upload size={15} /> Tải giáo án lên
                    </button>
                  </div>
                ) : filteredLessons.length === 0 ? (
                  <div className="lesson-search-empty-box">
                    <p className="lesson-search-empty">Không có giáo án nào khớp bộ lọc.</p>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setLessonSearchQuery('');
                        setListFilters({
                          week: 'all',
                          dateFrom: '',
                          dateTo: '',
                          dateMissing: false,
                          sort: 'newest',
                          quickChip: '',
                        });
                      }}
                    >
                      Xóa bộ lọc
                    </button>
                  </div>
                ) : (
                  <div className="sent-lesson-list">
                    {filteredLessons.map((lesson) => {
                      const lessonPreparations = preparationsByLesson[lesson.id] || [];
                      const hiddenMaterialIds = new Set(deletedMaterialsByLesson[lesson.id] || []);
                      const lessonMaterials = [
                        ...(lesson.materials || []).filter((material) => !hiddenMaterialIds.has(material.id)),
                        ...(addedMaterialsByLesson[lesson.id] || []),
                        ...(manualMaterialsByLesson[lesson.id] || []),
                      ];
                      const completed = lessonPreparations.filter(Boolean).length;
                      const availableCount = lessonMaterials.filter(isMaterialInLesson).length;
                      const docHref = buildDocumentPath(lesson.id);
                      const isLessonReviewed = Boolean(reviewConfirmationsByLesson[lesson.id]?.reviewed);
                      return (
                        <article className="sent-lesson-row" key={lesson.id}>
                          <a
                            href={docHref}
                            className="sent-lesson-info sent-lesson-link"
                            onClick={(event) => {
                              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                              event.preventDefault();
                              openLessonDocument(lesson.id);
                            }}
                          >
                            <span className="sent-lesson-icon"><BookOpen size={19} /></span>
                            <span className="sent-lesson-copy">
                              <LessonMeta
                                lesson={lesson}
                                isIncomplete={lessonMaterials.length > 0 && completed < lessonMaterials.length}
                                className="sent-lesson-subject"
                              />
                              <strong title={lesson.title}>{lesson.title}</strong>
                              <span className="sent-lesson-meta">
                                <span className="sent-lesson-meta-item"><Clock3 size={13} /> {formatLessonPeriodInfo(lesson)}</span>
                                <span className="sent-lesson-meta-item"><ClipboardCheck size={13} /> {completed}/{lessonMaterials.length} đã chuẩn bị</span>
                              </span>
                            </span>
                          </a>
                          <div className="sent-lesson-actions">
                            <span className={`sent-lesson-status ${isLessonReviewed ? 'is-reviewed' : 'is-unreviewed'}`}>
                              {isLessonReviewed ? 'Đã được rà soát' : 'Chưa được rà soát lại'}
                            </span>
                            <div className="sent-lesson-button-row">
                              <a
                                href={docHref}
                                className="sent-document-action"
                                onClick={(event) => {
                                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                  event.preventDefault();
                                  openLessonDocument(lesson.id);
                                }}
                                aria-label="Xem tài liệu"
                                title="Xem tài liệu"
                              >
                                <Eye size={18} /> <span className="sent-action-label">Xem tài liệu</span>
                              </a>
                              <button
                                type="button"
                                className="delete-lesson-button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  requestLessonDeletion(lesson);
                                }}
                                aria-label={`Xóa giáo án ${lesson.title}`}
                                title={`Xóa giáo án ${lesson.title}`}
                              >
                                <Trash2 size={20} />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                <div className="overview-data-note">
                  <Info size={15} />
                  <span>Giáo án mẫu và tệp tải lên được lưu trong ứng dụng trên thiết bị này, không gửi lên dịch vụ bên ngoài.</span>
                </div>
              </section>
            </div>
          ) : isHistoryPage ? (
            <LessonHistoryPage
              logs={activityLogs}
              lessons={allLessons}
              onRestoreDeletedLesson={handleRestoreDeletedLesson}
              onOpenLesson={openLesson}
            />
          ) : activePage === 'document' ? (
            <LessonDocumentPage
              lesson={activeLesson}
              origin={lessonOrigin}
              onLoadFile={() => loadLessonDocumentFile(activeLesson.id)}
              onReplaceFile={handleReplaceLessonFile}
              onGoToReadiness={() => openLesson(activeLesson.id)}
              onGoBack={() => navigateToSection()}
            />
          ) : (
            <>
              <header className="page-heading">
                <div className="page-title-wrap">
                  <h1>Rà soát giáo án</h1>
                  <p>Sẵn sàng cho tiết dạy với một vài bước kiểm tra nhanh.</p>
                </div>
                <button
                  type="button"
                  className="edit-lesson-trigger"
                  onClick={openEditLessonModal}
                >
                  <Pencil size={15} /> Chỉnh sửa giáo án
                </button>
              </header>

              <section className="overview-card">
                <div className="overview-body">
                  <div className="overview-copy">
                    <h2>
                      <a
                        href={buildDocumentPath(activeLesson.id, lessonOrigin)}
                        className="overview-card-title-link"
                        onClick={(event) => {
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                          event.preventDefault();
                          openLessonDocument(activeLesson.id, lessonOrigin);
                        }}
                      >
                        {activeLesson.title}
                      </a>
                    </h2>
                    {documentError && <p className="document-open-error" role="alert">{documentError}</p>}
                    {activeLesson.note && (
                      <p className="reviewer-note"><strong>Ghi chú cho người rà soát:</strong> {activeLesson.note}</p>
                    )}
                    <div className="lesson-facts">
                      <LessonMeta
                        lesson={activeLesson}
                        isIncomplete={totalCount > 0 && checkedCount < totalCount}
                        showTeachingDatePrefix
                      />
                      <i>·</i>
                      <span>{activeLesson.periods > 1
                        ? `${getPlannedMinutes(activeLesson)} phút · ${activeLesson.periods} tiết`
                        : `${getPlannedMinutes(activeLesson)} phút · 1 tiết`}</span>
                    </div>
                  </div>
                  <a
                    href={buildDocumentPath(activeLesson.id, lessonOrigin)}
                    className="overview-illustration overview-illustration-link"
                    aria-label={`Mở tài liệu ${activeLesson.title}`}
                    title={`Mở tài liệu ${activeLesson.title}`}
                    onClick={(event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      openLessonDocument(activeLesson.id, lessonOrigin);
                    }}
                  >
                    <BookOpen size={43} strokeWidth={1.35} />
                    <span />
                  </a>
                </div>
              </section>

              <div className="summary-stats" aria-label="Tình trạng chuẩn bị giáo án">
                <div className="stat-card stat-blue">
                  <span><ClipboardCheck size={14} /> Học liệu trong checklist</span>
                  <strong>{totalCount}</strong>
                  <small>Tổng số mục cần chuẩn bị</small>
                </div>
                <div className={`stat-card ${checkedCount === totalCount ? 'stat-green' : 'stat-amber'}`}>
                  <span><PackageCheck size={14} /> Học liệu đã chuẩn bị</span>
                  <strong>{checkedCount}/{totalCount}</strong>
                  <small>
                    {materialsSummary.total === 0
                      ? 'Chưa có học liệu'
                      : `${materialsSummary.available} mẫu có sẵn · ${materialsSummary.total - materialsSummary.available} mẫu chưa có`}
                  </small>
                </div>
                <div className="stat-card stat-violet">
                  <span><Clock3 size={14} /> Thời lượng bài</span>
                  <strong>
                    {getPlannedMinutes(activeLesson)} phút
                    {` · ${getPeriodCount(activeLesson)} tiết`}
                  </strong>
                  <small>{activeLesson.fileId ? 'Thời lượng do giảng viên nhập' : 'Thời lượng ghi trong dữ liệu mẫu'}</small>
                </div>
              </div>

              {(() => {
                const objectiveOutline = (activeLesson.outline || []).find((item) =>
                  /mục tiêu|yêu cầu cần đạt/i.test(item.title || ''),
                );
                const objectivesList = Array.isArray(activeLesson.objectives)
                  ? activeLesson.objectives.filter(Boolean)
                  : [];
                const hasObjectiveContent =
                  objectivesList.length > 0 ||
                  Boolean(activeLesson.description?.trim()) ||
                  Boolean(objectiveOutline?.detail?.trim());

                return (
                  <section
                    className="review-data-card lesson-objectives-card"
                    aria-labelledby="lesson-objectives-title"
                  >
                    <div className="review-data-heading">
                      <span className="review-data-icon"><Target size={16} /></span>
                      <h2 id="lesson-objectives-title">Mục tiêu bài học</h2>
                    </div>
                    {!hasObjectiveContent ? (
                      <p className="review-data-empty">Chưa có thông tin mục tiêu bài học.</p>
                    ) : (
                      <div className="lesson-objectives-body">
                        {objectivesList.length > 0 ? (
                          <ul className="lesson-objectives-list">
                            {objectivesList.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          activeLesson.description?.trim() && (
                            <p className="lesson-objectives-summary">{activeLesson.description}</p>
                          )
                        )}
                      </div>
                    )}
                  </section>
                );
              })()}

              <TeachingTimeEstimate
                key={activeLesson.id}
                estimate={activeLesson.timeEstimate}
                plannedMinutes={getPlannedMinutes(activeLesson)}
                periods={activeLesson.periods || 1}
                minutesPerPeriod={getMinutesPerPeriod(activeLesson)}
              />

              <MaterialChecklist
                lesson={activeLesson}
                materials={allMaterials}
                preparedItems={preparedItems}
                checkedCount={checkedCount}
                totalCount={totalCount}
                progress={progress}
                saveError={saveError}
                metadataSaveError={metadataSaveError}
                materialDeleteError={materialDeleteError}
                onToggleMaterial={togglePreparedMaterial}
                onAddManualMaterial={addManualMaterial}
                onLoadMaterialFile={getFileLocally}
                onOpenMaterial={handleOpenMaterialInNewTab}
                isUploading={isUploading}
                uploadError={uploadError}
                deletingMaterialId={isDeletingMaterial ? materialPendingDeletion?.id : null}
                onRequestDeleteMaterial={requestMaterialDeletion}
              />

              <footer className="main-disclaimer">
                <Info size={14} />
                <span>Công cụ hỗ trợ rà soát việc chuẩn bị; không tự chấm mức độ tuân thủ chương trình và không thay thế đánh giá chuyên môn của giáo viên.</span>
              </footer>
            </>
          )}
        </div>
      </main>

      <input
        ref={uploadInputRef}
        className="visually-hidden-input"
        type="file"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
        multiple
        onChange={handleUploadMaterials}
        onCancel={() => setUploadTargetLessonId(null)}
        aria-label="Chọn tài liệu từ thiết bị"
      />

      {activePage === 'review' && (
        <ReviewConfirmationRail
          lesson={activeLesson}
          isReviewed={Boolean(reviewConfirmationsByLesson[activeLesson.id]?.reviewed)}
          reviewedAt={reviewConfirmationsByLesson[activeLesson.id]?.reviewedAt || null}
          checkedDuration={Boolean(reviewConfirmationsByLesson[activeLesson.id]?.checkedDuration)}
          checkedTeachingInfo={Boolean(
            reviewConfirmationsByLesson[activeLesson.id]?.checkedTeachingInfo,
          )}
          checkedObjectives={Boolean(reviewConfirmationsByLesson[activeLesson.id]?.checkedObjectives)}
          checkedMaterialsWhenEmpty={Boolean(
            reviewConfirmationsByLesson[activeLesson.id]?.checkedMaterialsWhenEmpty,
          )}
          checkedCount={checkedCount}
          totalCount={totalCount}
          onToggleTeachingInfo={() => {
            const prev = reviewConfirmationsByLesson[activeLesson.id] || {};
            const nextVal = !prev.checkedTeachingInfo;
            const nextEntry = {
              ...prev,
              checkedTeachingInfo: nextVal,
              reviewed: nextVal ? Boolean(prev.reviewed) : false,
              reviewedAt: nextVal ? prev.reviewedAt || null : null,
            };
            setReviewConfirmationsByLesson((current) => ({
              ...current,
              [activeLesson.id]: nextEntry,
            }));
            recordLessonChange(
              activeLesson,
              { reviewConfirmation: nextEntry },
              nextEntry.checkedTeachingInfo
                ? 'Đã đánh dấu đã đủ thông tin giảng dạy'
                : 'Đã bỏ đánh dấu đủ thông tin giảng dạy',
              'REVIEW_STATUS',
            );
          }}
          onToggleDuration={() => {
            const prev = reviewConfirmationsByLesson[activeLesson.id] || {};
            const nextVal = !prev.checkedDuration;
            const nextEntry = {
              ...prev,
              checkedDuration: nextVal,
              reviewed: nextVal ? Boolean(prev.reviewed) : false,
              reviewedAt: nextVal ? prev.reviewedAt || null : null,
            };
            setReviewConfirmationsByLesson((current) => ({
              ...current,
              [activeLesson.id]: nextEntry,
            }));
            recordLessonChange(
              activeLesson,
              { reviewConfirmation: nextEntry },
              nextEntry.checkedDuration
                ? 'Đã đánh dấu đã rà soát thời lượng'
                : 'Đã bỏ đánh dấu rà soát thời lượng',
              'REVIEW_STATUS',
            );
          }}
          onToggleObjectives={() => {
            const prev = reviewConfirmationsByLesson[activeLesson.id] || {};
            const nextVal = !prev.checkedObjectives;
            const nextEntry = {
              ...prev,
              checkedObjectives: nextVal,
              reviewed: nextVal ? Boolean(prev.reviewed) : false,
              reviewedAt: nextVal ? prev.reviewedAt || null : null,
            };
            setReviewConfirmationsByLesson((current) => ({
              ...current,
              [activeLesson.id]: nextEntry,
            }));
            recordLessonChange(
              activeLesson,
              { reviewConfirmation: nextEntry },
              nextEntry.checkedObjectives
                ? 'Đã đánh dấu đã xem mục tiêu bài học'
                : 'Đã bỏ đánh dấu đã xem mục tiêu bài học',
              'REVIEW_STATUS',
            );
          }}
          onToggleMaterialsWhenEmpty={() => {
            const prev = reviewConfirmationsByLesson[activeLesson.id] || {};
            const nextVal = !prev.checkedMaterialsWhenEmpty;
            const nextEntry = {
              ...prev,
              checkedMaterialsWhenEmpty: nextVal,
              reviewed: nextVal ? Boolean(prev.reviewed) : false,
              reviewedAt: nextVal ? prev.reviewedAt || null : null,
            };
            setReviewConfirmationsByLesson((current) => ({
              ...current,
              [activeLesson.id]: nextEntry,
            }));
            recordLessonChange(
              activeLesson,
              { reviewConfirmation: nextEntry },
              nextEntry.checkedMaterialsWhenEmpty
                ? 'Đã đánh dấu đã chuẩn bị đủ học liệu'
                : 'Đã bỏ đánh dấu chuẩn bị đủ học liệu',
              'REVIEW_STATUS',
            );
          }}
          onToggleReviewed={() => {
            const prev = reviewConfirmationsByLesson[activeLesson.id] || {};
            const allMaterialsReady =
              totalCount > 0 ? checkedCount >= totalCount : Boolean(prev.checkedMaterialsWhenEmpty);
            const canConfirm =
              Boolean(prev.checkedObjectives) &&
              Boolean(prev.checkedTeachingInfo) &&
              Boolean(prev.checkedDuration) &&
              allMaterialsReady;
            if (!canConfirm) return;
            const wasReviewed = Boolean(prev.reviewed);
            const nextEntry = {
              ...prev,
              reviewed: !wasReviewed,
              reviewedAt: !wasReviewed ? new Date().toISOString() : null,
            };
            setReviewConfirmationsByLesson((current) => ({
              ...current,
              [activeLesson.id]: nextEntry,
            }));
            recordLessonChange(
              activeLesson,
              { reviewConfirmation: nextEntry },
              !wasReviewed
                ? `Đã xác nhận "Đã kiểm tra" cho giáo án "${activeLesson.title}"`
                : `Đã chuyển trạng thái giáo án "${activeLesson.title}" về "Chưa kiểm tra"`,
              'REVIEW_STATUS',
            );
          }}
          saveError={reviewConfirmationSaveError}
        />
      )}

      {isNewLessonModalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSubmittingNewLesson) {
              setIsNewLessonModalOpen(false);
            }
          }}
        >
          <section
            className="new-lesson-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lesson-modal-title"
          >
            <header className="new-lesson-modal-heading">
              <div>
                <span className="section-index">GỬI GIÁO ÁN</span>
                <h2 id="new-lesson-modal-title">Tải giáo án lên để rà soát</h2>
                <p>Tệp chỉ được lưu trên thiết bị này, không tải lên máy chủ.</p>
              </div>
              <button
                type="button"
                className="modal-close-button"
                aria-label="Đóng cửa sổ"
                onClick={() => setIsNewLessonModalOpen(false)}
                disabled={isSubmittingNewLesson}
              >
                <X size={18} />
              </button>
            </header>

            <form className="new-lesson-form" onSubmit={submitNewLesson} noValidate>
              <div className="form-field">
                <label className="form-label" htmlFor="new-lesson-file">Tệp giáo án <span>*</span></label>
                <div
                  className={`lesson-file-dropzone${isLessonFileDragging ? ' dragging' : ''}${newLessonFile ? ' has-file' : ''}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsLessonFileDragging(true);
                  }}
                  onDragLeave={() => setIsLessonFileDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsLessonFileDragging(false);
                    handleNewLessonFile(event.dataTransfer.files[0] || null);
                  }}
                >
                  <input
                    className="visually-hidden-input"
                    id="new-lesson-file"
                    type="file"
                    accept=".docx,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.pptx,.ppt,.xlsx,.xls,.doc"
                    onChange={(event) => {
                      handleNewLessonFile(event.currentTarget.files[0] || null);
                      event.currentTarget.value = '';
                    }}
                    aria-describedby={newLessonErrors.file ? 'new-lesson-file-error' : undefined}
                  />
                  <label className="lesson-file-pick-area" htmlFor="new-lesson-file">
                    {newLessonFile ? (
                      <>
                        <span className="lesson-file-icon"><FileText size={19} /></span>
                        <span className="lesson-file-description">
                          <strong>{newLessonFile.name}</strong>
                          <small>{formatFileSize(newLessonFile.size)} · Bấm để chọn tệp khác</small>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="lesson-file-icon"><Upload size={19} /></span>
                        <span className="lesson-file-description">
                          <strong>Kéo thả tệp vào đây hoặc bấm để chọn</strong>
                          <small>Hỗ trợ .docx, .pdf, .txt, .md, ảnh, .pptx, .xlsx · Tối đa 20MB</small>
                        </span>
                      </>
                    )}
                  </label>
                  {newLessonFile && (
                    <button
                      type="button"
                      className="remove-lesson-file"
                      onClick={() => {
                        setNewLessonFile(null);
                        setNewLessonErrors((current) => ({ ...current, file: 'Vui lòng chọn tệp giáo án.' }));
                      }}
                    >
                      Xóa tệp
                    </button>
                  )}
                </div>
                {newLessonErrors.file && <span className="field-error" id="new-lesson-file-error">{newLessonErrors.file}</span>}
              </div>

              <div className="new-lesson-fields-grid">
                <div className="form-field">
                  <label className="form-label" htmlFor="new-lesson-subject">Môn học <span>*</span></label>
                  <select
                    id="new-lesson-subject"
                    value={newLessonForm.subject}
                    onChange={(event) => updateNewLessonForm('subject', event.target.value)}
                    onBlur={() => validateNewLessonField('subject')}
                    aria-invalid={Boolean(newLessonErrors.subject)}
                    aria-describedby={newLessonErrors.subject ? 'new-lesson-subject-error' : undefined}
                  >
                    <option value="">Chọn môn học</option>
                    {SUBJECT_OPTIONS.map((subject) => <option value={subject} key={subject}>{subject}</option>)}
                  </select>
                  {newLessonErrors.subject && <span className="field-error" id="new-lesson-subject-error">{newLessonErrors.subject}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="new-lesson-grade">Lớp <span>*</span></label>
                  <select
                    id="new-lesson-grade"
                    value={newLessonForm.grade}
                    onChange={(event) => updateNewLessonForm('grade', event.target.value)}
                    onBlur={() => validateNewLessonField('grade')}
                    aria-invalid={Boolean(newLessonErrors.grade)}
                    aria-describedby={newLessonErrors.grade ? 'new-lesson-grade-error' : undefined}
                  >
                    <option value="">Chọn lớp</option>
                    {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((grade) => (
                      <option value={grade} key={grade}>Lớp {grade}</option>
                    ))}
                  </select>
                  {newLessonErrors.grade && <span className="field-error" id="new-lesson-grade-error">{newLessonErrors.grade}</span>}
                </div>

              </div>

              {fileScheduleSuggestion && (
                <div className="file-schedule-suggestion">
                  <span>
                    Gợi ý từ tệp:
                    {fileScheduleSuggestion.suggestedWeek !== null && ` Tuần ${fileScheduleSuggestion.suggestedWeek}`}
                    {fileScheduleSuggestion.suggestedDate && ` · ${formatIsoToDisplay(fileScheduleSuggestion.suggestedDate)}`}
                  </span>
                  <button
                    type="button"
                    className="ai-inline-config-btn"
                    onClick={() => {
                      setNewLessonForm((cur) => ({
                        ...cur,
                        week:
                          fileScheduleSuggestion.suggestedWeek !== null
                            ? String(fileScheduleSuggestion.suggestedWeek)
                            : cur.week,
                        teachingDateInput: fileScheduleSuggestion.suggestedDate
                          ? formatIsoToDisplay(fileScheduleSuggestion.suggestedDate)
                          : cur.teachingDateInput,
                      }));
                      setFileScheduleSuggestion(null);
                    }}
                  >
                    Áp dụng
                  </button>
                </div>
              )}

              <ScheduleFields
                weekValue={newLessonForm.week}
                teachingDateInput={newLessonForm.teachingDateInput}
                weekError={newLessonErrors.week}
                dateError={newLessonErrors.teachingDate}
                schoolYearStartDate={schoolYearStartDate}
                disabled={isSubmittingNewLesson}
                onChangeWeek={(val) => updateNewLessonForm('week', val)}
                onChangeTeachingDateInput={(val) => updateNewLessonForm('teachingDateInput', val)}
              />

              <div className="form-field new-lesson-title-field">
                <label className="form-label" htmlFor="new-lesson-title">Tên bài dạy <span>*</span></label>
                <input
                  id="new-lesson-title"
                  type="text"
                  value={newLessonForm.title}
                  onChange={(event) => updateNewLessonForm('title', event.target.value)}
                  onBlur={() => validateNewLessonField('title')}
                  placeholder="Ví dụ: Phân số bằng nhau"
                  aria-invalid={Boolean(newLessonErrors.title)}
                  aria-describedby={newLessonErrors.title ? 'new-lesson-title-error' : undefined}
                />
                {newLessonErrors.title && <span className="field-error" id="new-lesson-title-error">{newLessonErrors.title}</span>}
              </div>

              <div className="new-lesson-duration-grid">
                <div className="form-field">
                  <label className="form-label" htmlFor="new-lesson-periods">Số tiết <span>*</span></label>
                  <input
                    id="new-lesson-periods"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="10"
                    step="1"
                    value={newLessonForm.periods}
                    onChange={(event) => updateNewLessonForm('periods', event.target.value)}
                    onBlur={() => {
                      if (newLessonForm.periods === '') {
                        setNewLessonForm((current) => ({ ...current, periods: '1' }));
                        setNewLessonErrors((current) => ({ ...current, periods: '' }));
                      } else {
                        validateNewLessonField('periods');
                      }
                    }}
                    placeholder="Ví dụ: 2"
                    aria-invalid={Boolean(newLessonErrors.periods)}
                    aria-describedby={newLessonErrors.periods ? 'new-lesson-periods-error' : undefined}
                  />
                  {newLessonErrors.periods && <span className="field-error" id="new-lesson-periods-error">{newLessonErrors.periods}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="new-lesson-minutes-per-period">Thời lượng mỗi tiết (phút) <span>*</span></label>
                  <input
                    id="new-lesson-minutes-per-period"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="120"
                    step="1"
                    value={newLessonForm.minutesPerPeriod}
                    onChange={(event) => updateNewLessonForm('minutesPerPeriod', event.target.value)}
                    onBlur={() => {
                      if (newLessonForm.minutesPerPeriod === '') {
                        setNewLessonForm((current) => ({ ...current, minutesPerPeriod: '45' }));
                        setNewLessonErrors((current) => ({ ...current, minutesPerPeriod: '' }));
                      } else {
                        validateNewLessonField('minutesPerPeriod');
                      }
                    }}
                    placeholder="Ví dụ: 45"
                    aria-invalid={Boolean(newLessonErrors.minutesPerPeriod)}
                    aria-describedby={newLessonErrors.minutesPerPeriod ? 'new-lesson-minutes-per-period-error' : undefined}
                  />
                  <div className="duration-suggestions" aria-label="Gợi ý thời lượng mỗi tiết">
                    <button type="button" onClick={() => updateNewLessonForm('minutesPerPeriod', '35')}>35 phút</button>
                    <button type="button" onClick={() => updateNewLessonForm('minutesPerPeriod', '45')}>45 phút</button>
                  </div>
                  {newLessonErrors.minutesPerPeriod && <span className="field-error" id="new-lesson-minutes-per-period-error">{newLessonErrors.minutesPerPeriod}</span>}
                </div>
              </div>

              <p className="planned-duration-summary" aria-live="polite">
                Tổng thời lượng: {plannedMinutesPreview} phút
              </p>

              <div className="form-field">
                <label className="form-label" htmlFor="new-lesson-note">Ghi chú cho người rà soát</label>
                <textarea
                  id="new-lesson-note"
                  rows="3"
                  value={newLessonForm.note}
                  onChange={(event) => updateNewLessonForm('note', event.target.value)}
                  placeholder="Thông tin giảng viên muốn lưu kèm giáo án"
                />
              </div>

              {newLessonSubmitError && <p className="form-submit-error" role="alert">{newLessonSubmitError}</p>}

              <footer className="new-lesson-modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setIsNewLessonModalOpen(false)}
                  disabled={isSubmittingNewLesson}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={isSubmittingNewLesson}
                >
                  <Upload size={15} />
                  Gửi rà soát
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      <NdaConfirmModal
        open={isNdaModalOpen}
        isSubmitting={isSubmittingNewLesson}
        errorMessage={ndaSubmitError}
        onCancel={() => {
          if (isSubmittingNewLesson) return;
          setIsNdaModalOpen(false);
          setNdaSubmitError('');
        }}
        onConfirm={confirmSubmitNewLessonWithNda}
      />

      {isEditLessonModalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsEditLessonModalOpen(false);
            }
          }}
        >
          <section
            className="new-lesson-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-lesson-modal-title"
          >
            <header className="new-lesson-modal-heading">
              <div>
                <span className="section-index">CHỈNH SỬA GIÁO ÁN</span>
                <h2 id="edit-lesson-modal-title">Cập nhật thông tin giáo án</h2>
                <p>Mỗi lần lưu sẽ tự động tạo một phiên bản mới trong Lịch sử thay đổi.</p>
              </div>
              <button
                type="button"
                className="modal-close-button"
                aria-label="Đóng cửa sổ"
                onClick={() => setIsEditLessonModalOpen(false)}
              >
                <X size={18} />
              </button>
            </header>

            <form className="new-lesson-form" onSubmit={submitEditLesson}>
              <label className="form-field">
                <span>Tên giáo án <b>*</b></span>
                <input
                  type="text"
                  value={editLessonForm.title}
                  onChange={(e) =>
                    setEditLessonForm((cur) => ({ ...cur, title: e.target.value }))
                  }
                  required
                />
              </label>

              <div className="form-grid-two">
                <label className="form-field">
                  <span>Môn học</span>
                  <select
                    value={editLessonForm.subject}
                    onChange={(e) =>
                      setEditLessonForm((cur) => ({ ...cur, subject: e.target.value }))
                    }
                  >
                    <option value="">Chọn môn học</option>
                    {SUBJECT_OPTIONS.map((subj) => (
                      <option key={subj} value={subj}>{subj}</option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Lớp</span>
                  <select
                    value={editLessonForm.grade}
                    onChange={(e) =>
                      setEditLessonForm((cur) => ({ ...cur, grade: e.target.value }))
                    }
                  >
                    <option value="">Chọn lớp</option>
                    {Array.from({ length: 12 }, (_, idx) => String(idx + 1)).map((g) => (
                      <option key={g} value={g}>Lớp {g}</option>
                    ))}
                  </select>
                </label>
              </div>

              <ScheduleFields
                weekValue={editLessonForm.week}
                teachingDateInput={editLessonForm.teachingDateInput}
                weekError={editLessonErrors.week}
                dateError={editLessonErrors.teachingDate}
                schoolYearStartDate={schoolYearStartDate}
                onChangeWeek={(val) => {
                  setEditLessonForm((cur) => ({ ...cur, week: val }));
                  setEditLessonErrors((cur) => ({ ...cur, week: '' }));
                }}
                onChangeTeachingDateInput={(val) => {
                  setEditLessonForm((cur) => ({ ...cur, teachingDateInput: val }));
                  setEditLessonErrors((cur) => ({ ...cur, teachingDate: '' }));
                }}
              />

              <div className="form-grid-two">
                <label className="form-field">
                  <span>Số tiết</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={editLessonForm.periods}
                    onChange={(e) =>
                      setEditLessonForm((cur) => ({ ...cur, periods: e.target.value }))
                    }
                  />
                </label>

                <label className="form-field">
                  <span>Phút mỗi tiết</span>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={editLessonForm.minutesPerPeriod}
                    onChange={(e) =>
                      setEditLessonForm((cur) => ({ ...cur, minutesPerPeriod: e.target.value }))
                    }
                  />
                </label>
              </div>

              <label className="form-field">
                <span>Mục tiêu bài học</span>
                <textarea
                  rows={3}
                  value={editLessonForm.description}
                  onChange={(e) =>
                    setEditLessonForm((cur) => ({ ...cur, description: e.target.value }))
                  }
                  placeholder="Nhập mục tiêu kiến thức, năng lực, phẩm chất..."
                />
              </label>

              <label className="form-field">
                <span>Ghi chú cho người rà soát</span>
                <textarea
                  rows={2}
                  value={editLessonForm.note}
                  onChange={(e) =>
                    setEditLessonForm((cur) => ({ ...cur, note: e.target.value }))
                  }
                  placeholder="Nhập ghi chú nếu có..."
                />
              </label>

              <footer className="new-lesson-modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setIsEditLessonModalOpen(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={!editLessonForm.title.trim()}
                >
                  <Check size={15} /> Lưu thay đổi
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {isSchoolYearModalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsSchoolYearModalOpen(false);
          }}
        >
          <section
            className="history-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="school-year-modal-title"
          >
            <h2 id="school-year-modal-title">Ngày bắt đầu năm học</h2>
            <p>
              Nhập ngày bắt đầu Tuần 1 của năm học (ví dụ <code>05/09/2026</code>) để hệ thống tự gợi ý tuần học khi bạn chọn ngày dạy. Để trống nếu không muốn dùng gợi ý.
            </p>
            <form
              className="new-lesson-form"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseUserDateInput(schoolYearInput);
                if (!parsed.ok) {
                  setSchoolYearError(parsed.error);
                  return;
                }
                saveSchoolYearStartDate(parsed.iso);
                setSchoolYearStartDate(parsed.iso);
                setIsSchoolYearModalOpen(false);
                showToast(
                  parsed.iso
                    ? `Đã lưu ngày bắt đầu năm học: ${formatIsoToDisplay(parsed.iso)}`
                    : 'Đã xóa cài đặt ngày bắt đầu năm học',
                );
              }}
            >
              <label className="form-field">
                <span>Ngày bắt đầu (dd/mm/yyyy)</span>
                <input
                  type="text"
                  value={schoolYearInput}
                  placeholder="05/09/2026"
                  onChange={(e) => {
                    setSchoolYearInput(e.target.value);
                    setSchoolYearError('');
                  }}
                />
                {schoolYearError && <span className="field-error" role="alert">{schoolYearError}</span>}
              </label>
              <div className="history-confirm-actions">
                {schoolYearStartDate && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      saveSchoolYearStartDate(null);
                      setSchoolYearStartDate(null);
                      setIsSchoolYearModalOpen(false);
                      showToast('Đã xóa cài đặt ngày bắt đầu năm học');
                    }}
                  >
                    Xóa cài đặt
                  </button>
                )}
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setIsSchoolYearModalOpen(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="primary-button">
                  <Check size={15} /> Lưu
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {toastMessage && (
        <div className="app-toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} />
          <span>{toastMessage}</span>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(lessonPendingDeletion)}
        itemName={lessonPendingDeletion?.title || ''}
        onConfirm={() => lessonPendingDeletion && deleteLesson(lessonPendingDeletion)}
        onCancel={cancelLessonDeletion}
        loading={isDeletingLesson}
        errorMessage={lessonDeleteError}
        fallbackFocusRef={sentLessonsHeadingRef}
      />

      <ConfirmDeleteDialog
        open={Boolean(materialPendingDeletion)}
        title="Xóa học liệu này?"
        itemDescription="học liệu"
        itemName={materialPendingDeletion?.name || ''}
        onConfirm={confirmDeleteMaterial}
        onCancel={cancelMaterialDeletion}
        loading={isDeletingMaterial}
        errorMessage={materialDeleteError}
      />

    </div>
  );
}
