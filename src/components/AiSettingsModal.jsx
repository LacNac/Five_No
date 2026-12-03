import { useState } from 'react';
import { X, Sparkles, KeyRound, CheckCircle2 } from 'lucide-react';

export function AiSettingsModal({ isOpen, onClose, apiConfig, onSaveConfig }) {
  const [provider, setProvider] = useState(apiConfig?.provider || 'gemini');
  const [apiKey, setApiKey] = useState(apiConfig?.apiKey || '');
  const [model, setModel] = useState(apiConfig?.model || 'gemini-2.0-flash');
  const [endpoint, setEndpoint] = useState(
    apiConfig?.endpoint || 'https://api.openai.com/v1/chat/completions'
  );

  if (!isOpen) return null;

  const handleProviderChange = (next) => {
    setProvider(next);
    if (next === 'gemini' && (!model || model.startsWith('gpt'))) {
      setModel('gemini-2.0-flash');
    } else if (next === 'openai' && (!model || model.startsWith('gemini'))) {
      setModel('gpt-4o-mini');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveConfig({ provider, apiKey, model, endpoint });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E6E9F2] w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EEF1F6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#4759A8]" />
            <h2 className="text-[15px] font-bold text-[#1E2433]">
              Cấu hình AI API phân tích giáo án
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#7A8499] hover:bg-[#F3F5FA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-[#EEF2FA] text-[12px] text-[#3B4D9B] leading-relaxed">
            Nhập API Key của bạn để AI tự động trích xuất hoạt động, thời lượng,
            học liệu và cảnh báo khi bấm <strong>Bắt đầu rà soát</strong>. Nếu để
            trống, hệ thống chạy chế độ <strong>Demo cục bộ</strong>.
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#2F374B] mb-1.5">
              Nhà cung cấp AI
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleProviderChange('gemini')}
                className={`py-2 px-3 rounded-lg border text-[12.5px] font-semibold cursor-pointer transition-all ${
                  provider === 'gemini'
                    ? 'bg-[#EEF1FA] border-[#4759A8] text-[#3B4D9B]'
                    : 'bg-white border-[#DCE0EC] text-[#4E586E]'
                }`}
              >
                Google Gemini
              </button>
              <button
                type="button"
                onClick={() => handleProviderChange('openai')}
                className={`py-2 px-3 rounded-lg border text-[12.5px] font-semibold cursor-pointer transition-all ${
                  provider === 'openai'
                    ? 'bg-[#EEF1FA] border-[#4759A8] text-[#3B4D9B]'
                    : 'bg-white border-[#DCE0EC] text-[#4E586E]'
                }`}
              >
                OpenAI / Compatible
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
              API Key
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#8C95AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  provider === 'gemini' ? 'AIzaSy...' : 'sk-...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE0EC] text-[13px] focus:outline-none focus:border-[#4759A8]"
              />
            </div>
            <p className="text-[11px] text-[#8C95AA] mt-1">
              Key chỉ lưu trong <code>localStorage</code> trên trình duyệt của bạn.
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
              Tên Model
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'
              }
              className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] text-[13px] focus:outline-none focus:border-[#4759A8]"
            />
          </div>

          {provider === 'openai' && (
            <div>
              <label className="block text-[12px] font-semibold text-[#2F374B] mb-1">
                Endpoint URL
              </label>
              <input
                type="url"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCE0EC] text-[13px] focus:outline-none focus:border-[#4759A8]"
              />
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-[#DCE0EC] text-[12.5px] font-semibold text-[#4E586E] hover:bg-[#F7F8FB] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4759A8] text-white text-[12.5px] font-semibold hover:bg-[#3A4A94] cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Lưu cấu hình</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
