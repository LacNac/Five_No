import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Sparkles, Trash2, X } from 'lucide-react';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];

export function AiSettingsModal({ isOpen, onClose, apiConfig, onSaveConfig }) {
  const [apiKey, setApiKey] = useState(apiConfig?.apiKey || '');
  const [model, setModel] = useState(apiConfig?.model || 'gemini-3.5-flash-lite');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKey(apiConfig?.apiKey || '');
      setModel(apiConfig?.model || 'gemini-3.5-flash-lite');
      setShowKey(false);
    }
  }, [isOpen, apiConfig]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onSaveConfig({
      provider: 'gemini',
      apiKey: apiKey.trim(),
      model: model.trim() || 'gemini-3.5-flash-lite',
    });
    onClose();
  };

  const handleClearKey = () => {
    setApiKey('');
    onSaveConfig({
      provider: 'gemini',
      apiKey: '',
      model: model.trim() || 'gemini-3.5-flash-lite',
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop ai-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="new-lesson-modal ai-settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
      >
        <header className="new-lesson-modal-heading">
          <div>
            <span className="section-index">TÍCH HỢP AI · BYOK</span>
            <h2 id="ai-settings-title">
              <Sparkles size={17} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6, color: 'var(--brand-primary)' }} />
              Cấu hình Gemini API Key
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-button"
            onClick={onClose}
            aria-label="Đóng hộp thoại cấu hình AI"
          >
            <X size={18} />
          </button>
        </header>

        <form className="new-lesson-form" onSubmit={handleSubmit}>
          <div className="ai-info-banner">
            <p>
              Dán <strong>Gemini API Key</strong> cá nhân của bạn để Lessonova tự động đọc tệp giáo án (<code>.docx</code>, <code>.pdf</code>), tóm tắt đề mục, dự đoán thời lượng và trích xuất danh sách học liệu.
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="ai-get-key-link"
            >
              Lấy Gemini API Key miễn phí tại Google AI Studio <ExternalLink size={12} />
            </a>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="gemini-api-key-input">
              Gemini API Key
            </label>
            <div className="ai-key-input-wrap">
              <KeyRound size={15} className="ai-key-icon" aria-hidden="true" />
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
              />
              <button
                type="button"
                className="ai-key-toggle"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
                title={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <span className="ai-key-hint">
              Khóa chỉ được lưu trong <code>localStorage</code> trên trình duyệt của bạn, không gửi đi bất kỳ máy chủ trung gian nào.
            </span>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="gemini-model-input">
              Model Gemini
            </label>
            <input
              id="gemini-model-input"
              type="text"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder="Ví dụ: gemini-3.5-flash-lite, gemini-3.8-flash"
              autoComplete="off"
            />
            <div className="duration-suggestions" aria-label="Gợi ý model Gemini">
              {GEMINI_MODELS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <footer className="new-lesson-modal-actions ai-modal-actions">
            {apiConfig?.apiKey ? (
              <button
                type="button"
                className="ai-clear-key-btn"
                onClick={handleClearKey}
              >
                <Trash2 size={14} /> Xóa Key
              </button>
            ) : (
              <span />
            )}
            <div className="ai-modal-right-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={onClose}
              >
                Hủy
              </button>
              <button type="submit" className="primary-button">
                <CheckCircle2 size={15} /> Lưu cấu hình
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
