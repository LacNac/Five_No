import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock3,
  Eye,
  FileText,
  Info,
  LayoutDashboard,
  PackageCheck,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { sampleLessons } from './data/sampleLessons.ts';
import LessonSwitcher from './components/LessonSwitcher.jsx';
import MaterialChecklist from './components/MaterialChecklist.jsx';
import TeachingTimeEstimate from './components/TeachingTimeEstimate.jsx';
import ConfirmDeleteDialog from './components/ConfirmDeleteDialog.jsx';
import AppHeader from './components/AppHeader.jsx';
import LessonDocumentPage from './components/LessonDocumentPage.jsx';
import { AiSettingsModal } from './components/AiSettingsModal.jsx';
import { matchesAllKeywords } from './utils/text.js';
import { openMaterialInNewTab } from './utils/openMaterialTab.js';
import { extractTextFromLessonFile } from './utils/extractDocumentText.js';
import { analyzeLessonWithGemini } from './services/geminiClient.js';
import appLogo from '../logo/logolessonova.png';

const STORAGE_KEY = 'checklist-hoc-lieu-da-chuan-bi-v1';
const UPLOADS_STORAGE_KEY = 'checklist-hoc-lieu-tai-len-v1';
const MANUAL_MATERIALS_STORAGE_KEY = 'checklist-hoc-lieu-them-thu-cong-v1';
const DELETED_MATERIALS_STORAGE_KEY = 'checklist-hoc-lieu-da-xoa-v1';
const USER_LESSONS_STORAGE_KEY = 'checklist-giao-an-da-tai-len-v1';
const DELETED_SAMPLE_LESSONS_STORAGE_KEY = 'checklist-giao-an-mau-da-xoa-v1';
const GEMINI_CONFIG_STORAGE_KEY = 'lessonova-gemini-config-v1';
const MATERIAL_DATABASE = 'checklist-hoc-lieu-local-files-v1';

const RETIRED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
]);

function readSavedGeminiConfig() {
  try {
    const saved = window.localStorage.getItem(GEMINI_CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const rawModel = typeof parsed.model === 'string' ? parsed.model.trim() : '';
        const migratedModel =
          !rawModel || RETIRED_GEMINI_MODELS.has(rawModel)
            ? 'gemini-3.5-flash-lite'
            : rawModel;
        return {
          provider: 'gemini',
          apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
          model: migratedModel,
        };
      }
    }
  } catch (error) {
    console.error('Không thể đọc cấu hình Gemini AI:', error);
  }
  return { provider: 'gemini', apiKey: '', model: 'gemini-3.5-flash-lite' };
}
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
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'lesson-picker', label: 'Giáo án của tôi', icon: BookOpen },
];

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

function isMaterialAvailable(material) {
  return typeof material.available === 'boolean'
    ? material.available
    : material.status === 'available';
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
  if (periods === 1) return `1 tiết · ${minutesPerPeriod} phút`;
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
  return errors;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseRouteFromLocation() {
  if (typeof window === 'undefined') {
    return { page: 'overview', from: 'overview', lessonId: null };
  }
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const fromParam = params.get('from');
  const from = fromParam === 'overview' ? 'overview' : 'lessons';

  const docMatch = pathname.match(/^\/lessons\/([^/]+)\/document\/?$/);
  if (docMatch) {
    return {
      page: 'document',
      from,
      lessonId: decodeURIComponent(docMatch[1]),
    };
  }

  const match = pathname.match(/^\/lessons\/([^/]+)\/readiness\/?$/);
  if (match) {
    return {
      page: 'review',
      from,
      lessonId: decodeURIComponent(match[1]),
    };
  }
  if (/^\/lessons\/?$/.test(pathname)) {
    return { page: 'lessons', from: 'lessons', lessonId: null };
  }
  return { page: 'overview', from: 'overview', lessonId: null };
}

function buildReadinessPath(lessonId, from = 'lessons') {
  const safeFrom = from === 'overview' ? 'overview' : 'lessons';
  return `/lessons/${encodeURIComponent(lessonId)}/readiness?from=${safeFrom}`;
}

function buildDocumentPath(lessonId, from = 'lessons') {
  const safeFrom = from === 'overview' ? 'overview' : 'lessons';
  return `/lessons/${encodeURIComponent(lessonId)}/document?from=${safeFrom}`;
}

export default function App() {
  const initialRoute = parseRouteFromLocation();
  const [activeLessonId, setActiveLessonId] = useState(
    initialRoute.lessonId || sampleLessons[0]?.id || EMPTY_LESSON.id,
  );
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [lessonOrigin, setLessonOrigin] = useState(initialRoute.from);
  const [uploadedLessons, setUploadedLessons] = useState(readSavedUserLessons);
  const [deletedSampleLessonIds, setDeletedSampleLessonIds] = useState(readDeletedSampleLessonIds);
  const [preparationsByLesson, setPreparationsByLesson] = useState(readSavedPreparations);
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
  const [newLessonFile, setNewLessonFile] = useState(null);
  const [newLessonForm, setNewLessonForm] = useState({
    subject: '',
    grade: '',
    title: '',
    periods: '1',
    minutesPerPeriod: '45',
    note: '',
  });
  const [newLessonErrors, setNewLessonErrors] = useState({});
  const [newLessonSubmitError, setNewLessonSubmitError] = useState('');
  const [isSubmittingNewLesson, setIsSubmittingNewLesson] = useState(false);
  const [isLessonFileDragging, setIsLessonFileDragging] = useState(false);
  const [geminiConfig, setGeminiConfig] = useState(readSavedGeminiConfig);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [useAiOnUpload, setUseAiOnUpload] = useState(() => Boolean(readSavedGeminiConfig().apiKey));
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
  ];
  const filteredLessons = allLessons.filter((lesson) => {
    if (!debouncedSearchQuery.trim()) return true;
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
    return matchesAllKeywords(searchableText, debouncedSearchQuery);
  });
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
    available: allMaterials.filter(isMaterialAvailable).length,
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
      if (event.key === 'Escape' && !isSubmittingNewLesson) {
        setIsNewLessonModalOpen(false);
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isNewLessonModalOpen, isSubmittingNewLesson]);

  useEffect(
    () => () => {
      window.clearTimeout(toastTimeoutRef.current);
      documentObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  useEffect(() => {
    setDocumentError('');
  }, [activeLesson.id]);

  function openNewLessonModal() {
    setNewLessonForm({ subject: '', grade: '', title: '', periods: '1', minutesPerPeriod: '45', note: '' });
    setNewLessonFile(null);
    setNewLessonErrors({});
    setNewLessonSubmitError('');
    setIsNewLessonModalOpen(true);
  }

  function updateNewLessonForm(field, value) {
    if (field === 'periods' || field === 'minutesPerPeriod') {
      if (value !== '' && !/^\d+$/.test(value)) return;
    }
    setNewLessonForm((current) => ({ ...current, [field]: value }));
    setNewLessonErrors((current) => ({ ...current, [field]: '' }));
    setNewLessonSubmitError('');
  }

  function validateNewLessonField(field) {
    const errors = validateNewLessonForm(newLessonForm, newLessonFile);
    setNewLessonErrors((current) => ({ ...current, [field]: errors[field] || '' }));
  }

  async function handleNewLessonFile(file) {
    const fileError = getLessonFileError(file);
    setNewLessonErrors((current) => ({ ...current, file: fileError }));
    setNewLessonSubmitError('');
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

    // Ưu tiên trích dòng tiêu đề đầu tiên từ nội dung tệp nếu có thể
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
    } catch {
      // Giữ tên tệp đã làm đẹp nếu không trích được văn bản
    }
  }

  function showToast(message, duration = 4000) {
    window.clearTimeout(toastTimeoutRef.current);
    setToastMessage(message);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(''), duration);
  }

  function handleSaveGeminiConfig(nextConfig) {
    setGeminiConfig(nextConfig);
    setUseAiOnUpload(Boolean(nextConfig?.apiKey?.trim()));
    try {
      window.localStorage.setItem(GEMINI_CONFIG_STORAGE_KEY, JSON.stringify(nextConfig));
      showToast(
        nextConfig?.apiKey?.trim()
          ? 'Đã lưu Gemini API Key trên trình duyệt'
          : 'Đã xóa Gemini API Key',
      );
    } catch (error) {
      console.error('Không thể lưu cấu hình Gemini AI:', error);
    }
  }

  async function submitNewLesson(event) {
    event.preventDefault();
    const errors = validateNewLessonForm(newLessonForm, newLessonFile);
    setNewLessonErrors(errors);
    if (Object.keys(errors).length) return;

    const lessonId = `uploaded-lesson-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fileId = `lesson-file-${lessonId}`;
    const periods = Number(newLessonForm.periods);
    const minutesPerPeriod = Number(newLessonForm.minutesPerPeriod);
    const hasKey = Boolean(geminiConfig?.apiKey?.trim());
    const shouldUseAi = useAiOnUpload && hasKey;

    setIsSubmittingNewLesson(true);
    setIsAnalyzingAi(shouldUseAi);
    setNewLessonSubmitError('');

    let aiResult = null;
    if (shouldUseAi) {
      try {
        const extractedText = await extractTextFromLessonFile(newLessonFile);
        aiResult = await analyzeLessonWithGemini({
          apiKey: geminiConfig.apiKey,
          model: geminiConfig.model,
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
        console.error('Lỗi phân tích giáo án bằng Gemini AI:', aiError);
        setNewLessonSubmitError(
          aiError?.message || 'Không thể phân tích giáo án bằng Gemini AI. Kiểm tra lại API Key hoặc bỏ chọn phân tích AI.',
        );
        setIsSubmittingNewLesson(false);
        setIsAnalyzingAi(false);
        return;
      }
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
      description: aiResult
        ? aiResult.description
        : 'Tệp được lưu cục bộ trên thiết bị. Nội dung chưa được ứng dụng tự động phân tích.',
      outline: aiResult ? aiResult.outline : [],
      materials: aiResult ? aiResult.materials : [],
      timeEstimate: aiResult ? aiResult.timeEstimate : undefined,
      analyzedByAi: Boolean(aiResult),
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
      if (aiResult && aiResult.materials.length > 0) {
        setPreparationsByLesson((current) => ({
          ...current,
          [lessonId]: aiResult.materials.map(() => false),
        }));
      }
      setIsNewLessonModalOpen(false);
      showToast(
        aiResult
          ? `AI đã phân tích xong '${uploadedLesson.title}'`
          : `Đã gửi giáo án '${uploadedLesson.title}' để rà soát`,
      );
    } catch (error) {
      console.error('Không thể lưu giáo án đã tải lên:', error);
      setNewLessonSubmitError('Không thể lưu giáo án trên thiết bị. Vui lòng kiểm tra dung lượng hoặc cài đặt trình duyệt.');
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
      setDocumentError('');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const activeSidebarId =
    activePage === 'overview'
      ? 'overview'
      : activePage === 'lessons'
        ? 'lesson-picker'
        : lessonOrigin === 'overview'
          ? 'overview'
          : 'lesson-picker';

  function navigateToSection(sectionId) {
    setDocumentError('');
    if (sectionId === 'overview') {
      setActivePage('overview');
      setLessonOrigin('overview');
      if (window.location.pathname !== '/') {
        window.history.pushState(null, '', '/');
      }
      return;
    }
    setActivePage('lessons');
    setLessonOrigin('lessons');
    if (window.location.pathname !== '/lessons') {
      window.history.pushState(null, '', '/lessons');
    }
  }

  function openLesson(lessonId, from = 'lessons') {
    const safeFrom = from === 'overview' ? 'overview' : 'lessons';
    setActiveLessonId(lessonId);
    setActivePage('review');
    setLessonOrigin(safeFrom);
    setDocumentError('');
    const targetUrl = buildReadinessPath(lessonId, safeFrom);
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  }

  function openLessonDocument(lessonId, from = 'lessons') {
    const safeFrom = from === 'overview' ? 'overview' : 'lessons';
    setActiveLessonId(lessonId);
    setActivePage('document');
    setLessonOrigin(safeFrom);
    setDocumentError('');
    const targetUrl = buildDocumentPath(lessonId, safeFrom);
    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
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

    let restoreStorage;
    try {
      restoreStorage = persistLocalStorageUpdates(storageUpdates);
      if (filesToDelete.length) await removeFilesLocally(filesToDelete);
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
    setPreparationsByLesson((current) => {
      const currentItems = current[activeLesson.id] || [];
      const nextItems = Array.from({ length: totalCount }, (_, itemIndex) =>
        itemIndex === index
          ? !Boolean(currentItems[itemIndex])
          : Boolean(currentItems[itemIndex]),
      );
      return { ...current, [activeLesson.id]: nextItems };
    });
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
    setManualMaterialsByLesson((current) => ({
      ...current,
      [activeLesson.id]: [...(current[activeLesson.id] || []), material],
    }));
    setPreparationsByLesson((current) => {
      const currentItems = current[activeLesson.id] || [];
      const alignedItems = Array.from({ length: totalCount }, (_, index) =>
        Boolean(currentItems[index]),
      );
      return {
        ...current,
        [activeLesson.id]: [...alignedItems, Boolean(file)],
      };
    });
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
      if (material.source === 'device') {
        await removeFilesLocally([resolvedId]);
        setAddedMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: (current[lessonId] || []).filter(
            (item) => String(item.id) !== String(resolvedId),
          ),
        }));
      } else if (material.source === 'manual') {
        if (material.hasLocalFile) {
          await removeFilesLocally([resolvedId]);
        }
        setManualMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: (current[lessonId] || []).filter(
            (item) => String(item.id) !== String(resolvedId),
          ),
        }));
      } else {
        setDeletedMaterialsByLesson((current) => ({
          ...current,
          [lessonId]: [
            ...new Set([...(current[lessonId] || []), resolvedId]),
          ],
        }));
      }

      setPreparationsByLesson((current) => {
        const currentItems = current[lessonId] || [];
        const alignedItems = Array.from({ length: materialCount }, (_, index) =>
          Boolean(currentItems[index]),
        ).filter((_, index) => index !== materialIndex);
        return { ...current, [lessonId]: alignedItems };
      });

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
      setAddedMaterialsByLesson((current) => ({
        ...current,
        [lessonId]: [
          ...existingUploads,
          ...newMaterials.map(({ metadata }) => metadata),
        ],
      }));
      setPreparationsByLesson((current) => {
        const alignedItems = Array.from({ length: currentMaterialCount }, (_, index) =>
          Boolean(current[lessonId]?.[index]),
        );
        alignedItems.splice(insertionIndex, 0, ...newMaterials.map(() => true));
        return { ...current, [lessonId]: alignedItems };
      });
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
  const isListPage = activePage === 'overview' || activePage === 'lessons';

  const breadcrumbItems =
    activePage === 'overview' || activePage === 'lessons'
      ? [
          {
            label: 'Không gian cá nhân',
            href: '/',
            onClick: () => navigateToSection('overview'),
          },
        ]
      : activePage === 'document'
        ? [
            {
              label: 'Không gian cá nhân',
              href: '/',
              onClick: () => navigateToSection('overview'),
            },
            lessonOrigin === 'overview'
              ? {
                  label: 'Tổng quan',
                  href: '/',
                  onClick: () => navigateToSection('overview'),
                }
              : {
                  label: 'Giáo án của tôi',
                  href: '/lessons',
                  onClick: () => navigateToSection('lesson-picker'),
                },
            {
              label: activeLesson.title,
              href: buildReadinessPath(activeLesson.id, lessonOrigin),
              onClick: () => openLesson(activeLesson.id, lessonOrigin),
            },
          ]
        : [
            {
              label: 'Không gian cá nhân',
              href: '/',
              onClick: () => navigateToSection('overview'),
            },
            lessonOrigin === 'overview'
              ? {
                  label: 'Tổng quan',
                  href: '/',
                  onClick: () => navigateToSection('overview'),
                }
              : {
                  label: 'Giáo án của tôi',
                  href: '/lessons',
                  onClick: () => navigateToSection('lesson-picker'),
                },
          ];

  const breadcrumbCurrentLabel =
    activePage === 'overview'
      ? 'Tổng quan'
      : activePage === 'lessons'
        ? 'Giáo án của tôi'
        : activePage === 'document'
          ? 'Tài liệu'
          : activeLesson.title;

  const headerBackAction =
    activePage === 'review' || activePage === 'document'
      ? lessonOrigin === 'overview'
        ? {
            label: 'Quay lại Tổng quan',
            href: '/',
            onClick: () => navigateToSection('overview'),
          }
        : {
            label: 'Quay lại Giáo án của tôi',
            href: '/lessons',
            onClick: () => navigateToSection('lesson-picker'),
          }
      : null;

  return (
    <div className={`app-frame${isListPage || activePage === 'document' ? ' overview-mode' : ''}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href="/"
          aria-label="lessonova - Checklist giáo án"
          onClick={(event) => {
            event.preventDefault();
            navigateToSection('overview');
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
              href={id === 'overview' ? '/' : '/lessons'}
              key={id}
              onClick={(event) => {
                event.preventDefault();
                navigateToSection(id);
              }}
            >
              <Icon size={16} strokeWidth={1.8} />
              <span>{label}</span>
            </a>
          ))}
          <button
            type="button"
            className="nav-link nav-link-button"
            onClick={() => setIsAiSettingsOpen(true)}
          >
            <Sparkles size={16} strokeWidth={1.8} />
            <span>{geminiConfig.apiKey ? 'Gemini AI (Đã gắn)' : 'Cấu hình AI'}</span>
          </button>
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
                  <h1>{activePage === 'lessons' ? 'Giáo án của tôi' : 'Tổng quan'}</h1>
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
                    <button type="button" className="primary-button" onClick={openNewLessonModal}>
                      <Upload size={15} /> Tải giáo án lên
                    </button>
                    <span className="lesson-total">{allLessons.length} bài</span>
                  </div>
                </div>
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
                  <p className="lesson-search-empty">Không tìm thấy giáo án phù hợp.</p>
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
                      const availableCount = lessonMaterials.filter(isMaterialAvailable).length;
                      const rowOrigin = activePage === 'lessons' ? 'lessons' : 'overview';
                      const docHref = buildDocumentPath(lesson.id, rowOrigin);
                      return (
                        <article className="sent-lesson-row" key={lesson.id}>
                          <a
                            href={docHref}
                            className="sent-lesson-info sent-lesson-link"
                            onClick={(event) => {
                              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                              event.preventDefault();
                              openLessonDocument(lesson.id, rowOrigin);
                            }}
                          >
                            <span className="sent-lesson-icon"><BookOpen size={19} /></span>
                            <span className="sent-lesson-copy">
                              <span className="sent-lesson-subject">
                                {lesson.subject || 'Chưa xác định'} &bull;{' '}
                                {lesson.grade ? `Lớp ${lesson.grade}` : 'Chưa xác định lớp'}
                              </span>
                              <strong title={lesson.title}>{lesson.title}</strong>
                              <span className="sent-lesson-meta">
                                <span className="sent-lesson-meta-item"><Clock3 size={13} /> {formatLessonPeriodInfo(lesson)}</span>
                                <span className="sent-lesson-meta-item"><PackageCheck size={13} /> {availableCount}/{lessonMaterials.length} mẫu có sẵn</span>
                                <span className="sent-lesson-meta-item"><ClipboardCheck size={13} /> {completed}/{lessonMaterials.length} đã chuẩn bị</span>
                              </span>
                            </span>
                          </a>
                          <div className="sent-lesson-actions">
                            <span className="sent-lesson-status">Đã gửi rà soát</span>
                            <div className="sent-lesson-button-row">
                              <a
                                href={docHref}
                                className="sent-document-action"
                                onClick={(event) => {
                                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                  event.preventDefault();
                                  openLessonDocument(lesson.id, rowOrigin);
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
          ) : activePage === 'document' ? (
            <LessonDocumentPage
              lesson={activeLesson}
              origin={lessonOrigin}
              onLoadFile={getFileLocally}
              onReplaceFile={handleReplaceLessonFile}
              onGoToReadiness={() => openLesson(activeLesson.id, lessonOrigin)}
              onGoBack={() =>
                navigateToSection(
                  lessonOrigin === 'overview' ? 'overview' : 'lesson-picker',
                )
              }
            />
          ) : (
            <>
              <header className="page-heading">
                <div className="page-title-wrap">
                  <h1>Rà soát giáo án</h1>
                  <p>Sẵn sàng cho tiết dạy với một vài bước kiểm tra nhanh.</p>
                </div>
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
                    <p>{activeLesson.description}</p>
                    {activeLesson.fileId && (
                      <div className="uploaded-lesson-file">
                        <FileText size={14} />
                        <a
                          href={buildDocumentPath(activeLesson.id, lessonOrigin)}
                          className="uploaded-file-name-link"
                          onClick={(event) => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                            event.preventDefault();
                            openLessonDocument(activeLesson.id, lessonOrigin);
                          }}
                        >
                          <strong>{activeLesson.fileName}</strong>
                          <small>{formatFileSize(activeLesson.fileSize)}</small>
                        </a>
                        <a
                          href={buildDocumentPath(activeLesson.id, lessonOrigin)}
                          className="sent-document-action review-document-action"
                          onClick={(event) => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                            event.preventDefault();
                            openLessonDocument(activeLesson.id, lessonOrigin);
                          }}
                        >
                          <Eye size={14} /> Xem tài liệu đã gửi
                        </a>
                      </div>
                    )}
                    {activeLesson.documentUrl && (
                      <div className="uploaded-lesson-file">
                        <FileText size={14} />
                        <span><strong>Tài liệu gốc đã gửi</strong><small>PDF · lưu trong ứng dụng</small></span>
                        <button
                          type="button"
                          className="sent-document-action review-document-action"
                          onClick={openSubmittedDocument}
                        >
                          <Eye size={14} /> Xem tài liệu đã gửi
                        </button>
                      </div>
                    )}
                    {documentError && <p className="document-open-error" role="alert">{documentError}</p>}
                    {activeLesson.note && (
                      <p className="reviewer-note"><strong>Ghi chú cho người rà soát:</strong> {activeLesson.note}</p>
                    )}
                    <div className="lesson-facts">
                      <span>{activeLesson.subject}</span>
                      <i>·</i>
                      <span>Lớp {activeLesson.grade}</span>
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

              <TeachingTimeEstimate
                key={activeLesson.id}
                estimate={activeLesson.timeEstimate}
                plannedMinutes={getPlannedMinutes(activeLesson)}
                periods={activeLesson.periods || 1}
                minutesPerPeriod={getMinutesPerPeriod(activeLesson)}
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

              <div className="ai-upload-box">
                <div className="ai-upload-box-top">
                  <label className="ai-upload-checkbox">
                    <input
                      type="checkbox"
                      checked={useAiOnUpload && Boolean(geminiConfig.apiKey)}
                      disabled={!geminiConfig.apiKey || isSubmittingNewLesson}
                      onChange={(event) => setUseAiOnUpload(event.target.checked)}
                    />
                    <span>
                      <Sparkles size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5, color: 'var(--brand-primary)' }} />
                      <strong>Phân tích tự động bằng Gemini AI</strong>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="ai-inline-config-btn"
                    onClick={() => setIsAiSettingsOpen(true)}
                    disabled={isSubmittingNewLesson}
                  >
                    {geminiConfig.apiKey ? 'Đổi API Key' : 'Nhập Gemini API Key'}
                  </button>
                </div>
                <p className="ai-upload-box-hint">
                  {geminiConfig.apiKey
                    ? `Đang dùng model ${geminiConfig.model}. AI sẽ tự tóm tắt đề mục, thời lượng và danh sách học liệu.`
                    : 'Chưa cấu hình API Key. Bạn có thể tự nhập Gemini API Key miễn phí để AI tự điền thông tin giáo án.'}
                </p>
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
                  disabled={!canSubmitNewLesson || isSubmittingNewLesson}
                >
                  <Upload size={15} />
                  {isAnalyzingAi
                    ? 'Đang phân tích bằng AI...'
                    : isSubmittingNewLesson
                      ? 'Đang lưu...'
                      : 'Gửi rà soát'}
                </button>
              </footer>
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

      <AiSettingsModal
        isOpen={isAiSettingsOpen}
        onClose={() => setIsAiSettingsOpen(false)}
        apiConfig={geminiConfig}
        onSaveConfig={handleSaveGeminiConfig}
      />

    </div>
  );
}
