import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock3,
  Eye,
  FileText,
  FolderOpen,
  Info,
  LayoutDashboard,
  PackageCheck,
  PackageX,
  Upload,
} from 'lucide-react';
import lessons from './data/lessons.json';

const STORAGE_KEY = 'checklist-hoc-lieu-da-chuan-bi-v1';
const UPLOADS_STORAGE_KEY = 'checklist-hoc-lieu-tai-len-v1';
const MATERIAL_DATABASE = 'checklist-hoc-lieu-local-files-v1';

const navigation = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'lesson-picker', label: 'Giáo án của tôi', icon: BookOpen },
  { id: 'materials', label: 'Học liệu', icon: FolderOpen },
  { id: 'checklist', label: 'Checklist học liệu', icon: ClipboardCheck },
];

function readSavedPreparations() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      lessons
        .filter((lesson) => Array.isArray(parsed[lesson.id]))
        .map((lesson) => [
          lesson.id,
          parsed[lesson.id].map(Boolean),
        ]),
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
      lessons
        .filter((lesson) => Array.isArray(parsed[lesson.id]))
        .map((lesson) => [
          lesson.id,
          parsed[lesson.id].filter(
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

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  const [activeLessonId, setActiveLessonId] = useState(lessons[0].id);
  const [activePage, setActivePage] = useState('overview');
  const [activeSection, setActiveSection] = useState('overview');
  const [preparationsByLesson, setPreparationsByLesson] = useState(readSavedPreparations);
  const [addedMaterialsByLesson, setAddedMaterialsByLesson] = useState(readSavedUploads);
  const [saveError, setSaveError] = useState(false);
  const [metadataSaveError, setMetadataSaveError] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTargetLessonId, setUploadTargetLessonId] = useState(null);
  const uploadInputRef = useRef(null);

  const activeLesson = lessons.find((lesson) => lesson.id === activeLessonId);
  const addedMaterials = addedMaterialsByLesson[activeLesson.id] || [];
  const allMaterials = [...activeLesson.materials, ...addedMaterials];
  const preparedItems = preparationsByLesson[activeLesson.id] || [];
  const checkedCount = preparedItems.filter(Boolean).length;
  const totalCount = allMaterials.length;
  const progress = Math.round((checkedCount / totalCount) * 100);

  const materialsSummary = useMemo(() => {
    const available = activeLesson.materials.filter(
      (material) => material.status === 'available',
    ).length;
    return { available, missing: activeLesson.materials.length - available };
  }, [activeLesson]);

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
      window.localStorage.setItem(UPLOADS_STORAGE_KEY, JSON.stringify(addedMaterialsByLesson));
      setMetadataSaveError(false);
    } catch (error) {
      console.error('Không thể lưu danh sách học liệu đã thêm:', error);
      setMetadataSaveError(true);
    }
  }, [addedMaterialsByLesson]);

  useEffect(() => {
    if (activePage !== 'review' || !['materials', 'checklist'].includes(activeSection)) {
      return;
    }
    document.getElementById(activeSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activePage, activeSection]);

  function navigateToSection(sectionId) {
    if (sectionId === 'overview') {
      setActivePage('overview');
      setActiveSection('overview');
      return;
    }
    setActivePage('review');
    setActiveSection(sectionId);
  }

  function openLesson(lessonId, sectionId = 'lesson-picker') {
    setActiveLessonId(lessonId);
    setActivePage('review');
    setActiveSection(sectionId);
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
          status: 'device',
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
          ...(current[lessonId] || []),
          ...newMaterials.map(({ metadata }) => metadata),
        ],
      }));
    } catch (error) {
      console.error('Không thể thêm học liệu:', error);
      setUploadError('Không thể lưu tệp trên thiết bị. Hãy thử lại hoặc chọn tệp nhỏ hơn.');
    } finally {
      setIsUploading(false);
      setUploadTargetLessonId(null);
      input.value = '';
    }
  }

  return (
    <div className={`app-frame${activePage === 'overview' ? ' overview-mode' : ''}`}>
      <aside className="sidebar">
        <a
          className="brand"
          href="#overview"
          aria-label="Soạn Sẵn - Checklist giáo án"
          onClick={(event) => {
            event.preventDefault();
            navigateToSection('overview');
          }}
        >
          <span className="brand-mark"><BookOpen size={19} /></span>
          <span>soạn sẵn</span>
        </a>

        <div className="sidebar-caption">KHÔNG GIAN CÁ NHÂN</div>
        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          {navigation.map(({ id, label, icon: Icon }) => (
            <a
              className={`nav-link${activeSection === id ? ' active' : ''}`}
              href={`#${id}`}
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
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-checkmark"><Check size={15} /></div>
          <strong>Vững vàng, tự tin lên lớp.</strong>
          <p>Rà soát nhanh việc chuẩn bị trước mỗi tiết dạy.</p>
        </div>
        <div className="sidebar-account">
          <span className="account-avatar">GV</span>
          <span><strong>Giáo viên</strong><small>Không gian cá nhân</small></span>
        </div>
      </aside>

      <main className="main-column">
        <div className="main-topbar">
          <div className="breadcrumbs">
            <span>{activePage === 'overview' ? 'Không gian cá nhân' : 'Giáo án của tôi'}</span>
            <ChevronRight size={14} />
            <strong>{activePage === 'overview' ? 'Tổng quan' : 'Rà soát sẵn sàng'}</strong>
          </div>
          <span className="local-data-tag"><span /> Dữ liệu mẫu</span>
        </div>

        <div className="main-content">
          {activePage === 'overview' ? (
            <div className="overview-dashboard">
              <header className="page-heading overview-page-heading">
                <div className="page-title-wrap">
                  <span className="section-index">KHÔNG GIAN CÁ NHÂN</span>
                  <h1>Tổng quan</h1>
                  <p>Xem các bài mẫu đã gửi rà soát và tiếp tục chuẩn bị cho tiết dạy.</p>
                </div>
                <span className="overview-total"><BookOpen size={15} /> {lessons.length} bài đã gửi</span>
              </header>

              <section className="sent-lessons-card">
                <div className="sent-lessons-heading">
                  <div>
                    <span className="section-index">DANH SÁCH RÀ SOÁT</span>
                    <h2>Các bài đã gửi rà soát</h2>
                    <p>Chọn một bài để xem học liệu và checklist chuẩn bị.</p>
                  </div>
                  <span className="lesson-total">{lessons.length} bài</span>
                </div>
                <div className="sent-lesson-list">
                  {lessons.map((lesson) => {
                    const lessonPreparations = preparationsByLesson[lesson.id] || [];
                    const lessonMaterials = [
                      ...lesson.materials,
                      ...(addedMaterialsByLesson[lesson.id] || []),
                    ];
                    const completed = lessonPreparations.filter(Boolean).length;
                    const availableCount = lesson.materials.filter(
                      (material) => material.status === 'available',
                    ).length;
                    return (
                      <article className="sent-lesson-row" key={lesson.id}>
                        <span className="sent-lesson-icon"><BookOpen size={19} /></span>
                        <span className="sent-lesson-copy">
                          <span className="sent-lesson-subject">{lesson.subject} · Lớp {lesson.grade}</span>
                          <strong>{lesson.title}</strong>
                          <span className="sent-lesson-meta">
                            <Clock3 size={13} /> {lesson.duration} phút
                            <i>·</i>
                            <PackageCheck size={13} /> {availableCount}/{lesson.materials.length} mẫu có sẵn
                            <i>·</i>
                            <ClipboardCheck size={13} /> {completed}/{lessonMaterials.length} đã chuẩn bị
                          </span>
                        </span>
                        <span className="sent-lesson-status">Đã gửi rà soát</span>
                        <div className="sent-lesson-actions">
                          <button
                            type="button"
                            className="sent-document-action"
                            onClick={() => openLesson(lesson.id, 'materials')}
                          >
                            <Eye size={14} /> Xem tài liệu
                          </button>
                          <button
                            type="button"
                            className="sent-document-action"
                            onClick={() => requestMaterialUpload(lesson.id)}
                            disabled={isUploading}
                          >
                            <Upload size={14} />
                            {isUploading && uploadTargetLessonId === lesson.id ? 'Đang lưu...' : 'Tải thêm file'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
                <div className="overview-data-note">
                  <Info size={15} />
                  <span>Đây là các giáo án mẫu được hiển thị như bài đã gửi rà soát. Dữ liệu chỉ dùng trong ứng dụng, không tải lên dịch vụ bên ngoài.</span>
                </div>
              </section>
            </div>
          ) : (
            <>
          <header className="page-heading">
            <div className="page-title-wrap">
              <h1>Rà soát giáo án</h1>
              <p>Sẵn sàng cho tiết dạy với một vài bước kiểm tra nhanh.</p>
            </div>
            <span className="page-context"><Circle size={7} fill="currentColor" /> Chỉ đọc dữ liệu mẫu</span>
          </header>

          <section className="selector-card" id="overview">
            <div className="section-title-row">
              <div>
                <span className="section-index">TỔNG QUAN · BÀI ĐÃ GỬI RÀ SOÁT</span>
                <h2>Danh sách giáo án</h2>
              </div>
              <span className="lesson-total">{lessons.length} bài</span>
            </div>
            <div className="lesson-options">
              {lessons.map((lesson) => {
                const selected = lesson.id === activeLessonId;
                const lessonMaterials = [
                  ...lesson.materials,
                  ...(addedMaterialsByLesson[lesson.id] || []),
                ];
                const completed = (preparationsByLesson[lesson.id] || []).filter(Boolean).length;
                return (
                  <button
                    type="button"
                    className={`lesson-option${selected ? ' selected' : ''}`}
                    key={lesson.id}
                    onClick={() => setActiveLessonId(lesson.id)}
                    aria-pressed={selected}
                  >
                    <span className="option-icon"><BookOpen size={17} /></span>
                    <span className="option-copy">
                      <small>{lesson.subject} · Lớp {lesson.grade}</small>
                      <strong>{lesson.title}</strong>
                      <span className="option-meta"><Clock3 size={12} /> {lesson.duration} phút <i>·</i> {completed}/{lessonMaterials.length} học liệu</span>
                    </span>
                    {selected && <span className="option-selected"><Check size={12} /></span>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="overview-card" id="lesson-picker">
            <div className="overview-card-top">
              <span className="section-index">THÔNG TIN BÀI ĐANG XEM</span>
              <span className="sample-chip">Bài mẫu</span>
            </div>
            <div className="overview-body">
              <div className="overview-copy">
                <h2>{activeLesson.title}</h2>
                <p>{activeLesson.description}</p>
                <div className="lesson-facts">
                  <span>{activeLesson.subject}</span>
                  <i>·</i>
                  <span>Lớp {activeLesson.grade}</span>
                  <i>·</i>
                  <span>Dự kiến {activeLesson.duration} phút</span>
                </div>
              </div>
              <div className="overview-illustration" aria-hidden="true">
                <BookOpen size={43} strokeWidth={1.35} />
                <span />
              </div>
            </div>
          </section>

          <section className="lesson-abstract-card" aria-labelledby="lesson-summary-title">
            <div className="lesson-abstract-heading">
              <span className="abstract-icon"><BookOpen size={16} /></span>
              <div>
                <span className="section-index">THÔNG TIN ĐỌC TỪ DỮ LIỆU MẪU</span>
                <h2 id="lesson-summary-title">Các đề mục và nội dung giáo án</h2>
              </div>
            </div>
            <div className="lesson-outline-grid">
              {activeLesson.outline.map((section, index) => (
                <section
                  className={`outline-section${section.activities ? ' outline-activities' : ''}`}
                  key={section.title}
                >
                  <div className="outline-section-heading">
                    <span className="outline-number">{String(index + 1).padStart(2, '0')}</span>
                    <h3>{section.title}</h3>
                    {section.activities && (
                      <span className="outline-section-meta">
                        {section.activities.length} hoạt động · {section.activities.reduce((total, activity) => total + activity.duration, 0)} phút
                      </span>
                    )}
                  </div>
                  {section.activities ? (
                    <ol className="outline-activities-list">
                      {section.activities.map((activity) => (
                        <li className="outline-activity" key={activity.title}>
                          <span className="activity-duration">{activity.duration}p</span>
                          <span className="activity-copy">
                            <strong>{activity.title}</strong>
                            <small>{activity.description}</small>
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <ul className="outline-items">
                      {section.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  )}
                </section>
              ))}
            </div>
            <p className="outline-disclaimer">
              <Info size={14} />
              Nội dung được tóm lược từ giáo án mẫu để tiện rà soát; ứng dụng không tự động phân tích hoặc đánh giá toàn bộ giáo án.
            </p>
          </section>

          <div className="summary-stats" aria-label="Tình trạng chuẩn bị giáo án">
            <div className="stat-card stat-blue">
              <span><ClipboardCheck size={14} /> Học liệu đã chuẩn bị</span>
              <strong>{checkedCount}/{totalCount}</strong>
              <small>Giảng viên tự xác nhận</small>
            </div>
            <div className={`stat-card ${materialsSummary.missing ? 'stat-amber' : 'stat-green'}`}>
              <span><PackageCheck size={14} /> Học liệu có sẵn</span>
              <strong>{materialsSummary.available}/{activeLesson.materials.length}</strong>
              <small>{materialsSummary.missing ? `${materialsSummary.missing} mục chưa có trong dữ liệu mẫu` : 'Tất cả mục trong mẫu đã có'}</small>
            </div>
            <div className="stat-card stat-violet">
              <span><Clock3 size={14} /> Thời lượng bài</span>
              <strong>{activeLesson.duration} phút</strong>
              <small>Thời lượng ghi trong dữ liệu mẫu</small>
            </div>
          </div>

          <section className="materials-card" id="materials">
            <div className="materials-heading">
              <div>
                <span className="section-index">02&nbsp; HỌC LIỆU MẪU VÀ TÀI LIỆU ĐÃ THÊM</span>
                <h2>Học liệu cần chuẩn bị</h2>
              </div>
              <div className="materials-heading-actions">
                <span className="materials-count">{materialsSummary.available}/{activeLesson.materials.length} mẫu có sẵn</span>
                <button
                  type="button"
                  className="upload-button"
                  onClick={() => requestMaterialUpload(activeLesson.id)}
                  disabled={isUploading}
                >
                  <Upload size={14} />
                  {isUploading ? 'Đang lưu...' : 'Thêm tài liệu'}
                </button>
              </div>
            </div>
            <div className="materials-list">
              {allMaterials.map((material) => {
                const isAdded = material.source === 'device';
                const available = material.status === 'available';
                return (
                  <div className="material-row" key={material.id || material.name}>
                    <span className={`material-icon ${isAdded ? 'uploaded' : available ? 'available' : 'missing'}`}>
                      {isAdded ? <FileText size={16} /> : available ? <PackageCheck size={16} /> : <PackageX size={16} />}
                    </span>
                    <span className="material-name">
                      <strong>{material.name}</strong>
                      <small>
                        {material.type}{isAdded && material.size ? ` · ${formatFileSize(material.size)}` : ''}
                      </small>
                    </span>
                    {isAdded ? (
                      <span className="material-status uploaded"><FileText size={13} /> Đã thêm trên thiết bị</span>
                    ) : (
                      <span className={`material-status ${available ? 'available' : 'missing'}`}>
                        {available ? <><CheckCircle2 size={13} /> Có sẵn</> : <><PackageX size={13} /> Chưa có trong dữ liệu mẫu</>}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="upload-privacy-note">
              Tệp được lưu cục bộ trên thiết bị này, không tải lên máy chủ.
            </p>
            {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
            {materialsSummary.missing > 0 && (
              <div className="materials-notice">
                <Info size={14} />
                <span>{materialsSummary.missing} học liệu chưa được đánh dấu có sẵn trong dữ liệu mẫu.</span>
              </div>
            )}
          </section>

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

      {activePage === 'review' && <aside className="review-rail" id="checklist">
        <div className="rail-header">
          <div>
            <span className="rail-kicker">TRƯỚC GIỜ LÊN LỚP</span>
            <h2>Checklist học liệu cần chuẩn bị</h2>
          </div>
          <span className="rail-readonly">Tự tick</span>
        </div>

        <section className="progress-card">
          <div
            className="progress-ring"
            style={{ '--progress': `${progress}%` }}
            role="progressbar"
            aria-label="Tiến độ chuẩn bị học liệu"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={checkedCount}
          >
            <div className="progress-ring-inner">
              <strong>{progress}%</strong>
              <small>đã chuẩn bị</small>
            </div>
          </div>
          <strong className="progress-count">{checkedCount}/{totalCount} học liệu đã chuẩn bị</strong>
          <span className="progress-caption">Tick sau khi chuẩn bị xong · mục tiêu dưới 2 phút/bài</span>
          <div className="progress-line"><span style={{ width: `${progress}%` }} /></div>
        </section>

        <section className="checklist-section">
          <div className="checklist-section-heading">
            <h3>Học liệu cần dùng</h3>
            <span>{totalCount} học liệu</span>
          </div>
          <div className="checklist-items">
            {allMaterials.map((material, index) => {
              const checked = Boolean(preparedItems[index]);
              const isAdded = material.source === 'device';
              const availableInSample = material.status === 'available';
              return (
                <label className={`checklist-item preparation-item${checked ? ' checked' : ''}`} key={material.id || material.name}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePreparedMaterial(index)}
                    aria-label={`Đã chuẩn bị: ${material.name}`}
                  />
                  <span className="custom-checkbox" aria-hidden="true">
                    {checked && <Check size={13} strokeWidth={3} />}
                  </span>
                  <span className="preparation-label">
                    <strong>{material.name}</strong>
                    <small>{material.type}{isAdded && material.size ? ` · ${formatFileSize(material.size)}` : ''}</small>
                    <span className={`preparation-source-status ${isAdded ? 'uploaded' : availableInSample ? 'available' : 'missing'}`}>
                      {isAdded
                        ? <><FileText size={12} /> Tệp đã thêm trên thiết bị</>
                        : availableInSample
                          ? <><PackageCheck size={12} /> Mẫu: có sẵn</>
                          : <><PackageX size={12} /> Mẫu: chưa có</>}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="checklist-footnote">
            {checkedCount === totalCount
              ? 'Đã xác nhận đã chuẩn bị đủ học liệu cho bài này.'
              : 'Tick sau khi giảng viên đã chuẩn bị xong từng học liệu.'}
          </p>
        </section>

        {(saveError || metadataSaveError) && (
          <p className="save-error" role="alert">
            Không lưu được thay đổi trên thiết bị này. Vui lòng kiểm tra cài đặt trình duyệt.
          </p>
        )}

        <div className="rail-note">
          <Info size={15} />
          <p><strong>Trạng thái do giảng viên xác nhận</strong>“Mẫu: có/chưa có” là thông tin đọc từ dữ liệu mẫu; tick “đã chuẩn bị” được lưu riêng theo từng giáo án trên thiết bị.</p>
        </div>

        <div className="rail-bottom">
          <span className="rail-privacy-dot" />
          Không cần tài khoản · Không gửi dữ liệu đi
        </div>
      </aside>}
    </div>
  );
}
