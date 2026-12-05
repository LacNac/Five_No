export const SCHOOL_YEAR_START_STORAGE_KEY = 'lessonova_school_year_start_v1';

const MIN_ISO_DATE = '2020-01-01';
const MAX_ISO_DATE = '2100-12-31';

export function getTodayIsoLocal() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function isValidIsoDate(isoStr) {
  if (typeof isoStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return false;
  const [y, m, d] = isoStr.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return false;
  }
  return isoStr >= MIN_ISO_DATE && isoStr <= MAX_ISO_DATE;
}

export function formatIsoToDisplay(isoStr) {
  if (!isValidIsoDate(isoStr)) return '';
  const [y, m, d] = isoStr.split('-');
  return `${d}/${m}/${y}`;
}

export function parseUserDateInput(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) {
    return { ok: true, iso: null, error: '' };
  }

  let isoCandidate = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    isoCandidate = trimmed;
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
    const [dRaw, mRaw, yRaw] = trimmed.split('/');
    isoCandidate = `${yRaw}-${mRaw.padStart(2, '0')}-${dRaw.padStart(2, '0')}`;
  } else {
    return {
      ok: false,
      iso: null,
      error: 'Ngày dạy không hợp lệ (nhập theo định dạng dd/mm/yyyy).',
    };
  }

  const [y, m, d] = isoCandidate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return {
      ok: false,
      iso: null,
      error: 'Ngày dạy không tồn tại trên lịch.',
    };
  }

  if (isoCandidate < MIN_ISO_DATE || isoCandidate > MAX_ISO_DATE) {
    return {
      ok: false,
      iso: null,
      error: 'Ngày dạy phải nằm trong khoảng 01/01/2020 – 31/12/2100.',
    };
  }

  return { ok: true, iso: isoCandidate, error: '' };
}

export function validateWeekInput(rawValue) {
  if (rawValue === null || rawValue === undefined || String(rawValue).trim() === '') {
    return { ok: true, week: null, error: '' };
  }
  const str = String(rawValue).trim();
  if (!/^\d+$/.test(str)) {
    return { ok: false, week: null, error: 'Tuần học phải là số nguyên từ 1 đến 35.' };
  }
  const num = Number(str);
  if (!Number.isInteger(num) || num < 1 || num > 35) {
    return { ok: false, week: null, error: 'Tuần học phải nằm trong khoảng từ 1 đến 35.' };
  }
  return { ok: true, week: num, error: '' };
}

export function normalizeStoredWeek(value) {
  if (Number.isInteger(value) && value >= 1 && value <= 35) return value;
  return null;
}

export function normalizeStoredDate(value) {
  return isValidIsoDate(value) ? value : null;
}

function addDaysIso(isoStr, days) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getMondayOfIsoWeek(isoStr) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDaysIso(isoStr, diffToMonday);
}

export function getWeekRangeMondayToSunday(baseIso) {
  const monday = getMondayOfIsoWeek(baseIso);
  return { from: monday, to: addDaysIso(monday, 6) };
}

export function getNextWeekRange(baseIso) {
  const nextMonday = addDaysIso(getMondayOfIsoWeek(baseIso), 7);
  return { from: nextMonday, to: addDaysIso(nextMonday, 6) };
}

export function getThisMonthRange(baseIso) {
  const [y, m] = baseIso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return {
    from: `${y}-${mm}-01`,
    to: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function readSchoolYearStartDate() {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(SCHOOL_YEAR_START_STORAGE_KEY);
    return isValidIsoDate(val) ? val : null;
  } catch {
    return null;
  }
}

export function saveSchoolYearStartDate(isoOrNull) {
  if (typeof window === 'undefined') return;
  try {
    if (!isoOrNull) {
      window.localStorage.removeItem(SCHOOL_YEAR_START_STORAGE_KEY);
    } else if (isValidIsoDate(isoOrNull)) {
      window.localStorage.setItem(SCHOOL_YEAR_START_STORAGE_KEY, isoOrNull);
    }
  } catch (error) {
    console.error('Không thể lưu ngày bắt đầu năm học:', error);
  }
}

export function computeSchoolWeekFromDate(teachingDateIso, schoolYearStartIso) {
  if (!isValidIsoDate(teachingDateIso) || !isValidIsoDate(schoolYearStartIso)) return null;
  const startMonday = getMondayOfIsoWeek(schoolYearStartIso);
  const targetMonday = getMondayOfIsoWeek(teachingDateIso);
  const [sy, sm, sd] = startMonday.split('-').map(Number);
  const [ty, tm, td] = targetMonday.split('-').map(Number);
  const diffMs = Date.UTC(ty, tm - 1, td) - Date.UTC(sy, sm - 1, sd);
  const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000)) + 1;
  if (diffWeeks < 1 || diffWeeks > 35) return null;
  return diffWeeks;
}

export function suggestScheduleFromText(fileName = '', text = '') {
  const combined = `${fileName}\n${String(text || '').slice(0, 3000)}`;
  let suggestedWeek = null;
  let suggestedDate = null;

  const weekMatch = combined.match(/(?:tuần|tuan|\bT)\s*0*([1-9]|[12]\d|3[0-5])\b/i);
  if (weekMatch) {
    const w = Number(weekMatch[1]);
    if (Number.isInteger(w) && w >= 1 && w <= 35) suggestedWeek = w;
  }

  const dateMatch = combined.match(/\b(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/(20[2-9]\d)\b/);
  if (dateMatch) {
    const parsed = parseUserDateInput(`${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`);
    if (parsed.ok && parsed.iso) suggestedDate = parsed.iso;
  }

  return { suggestedWeek, suggestedDate };
}
