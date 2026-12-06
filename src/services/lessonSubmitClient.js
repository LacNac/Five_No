import { NDA_VERSION } from '../constants/ndaConfig.js';

export async function submitLessonWithNda({ ndaAccepted, ndaVersion = NDA_VERSION, lessonMeta }) {
  if (ndaAccepted !== true) {
    throw new Error('Bạn phải đồng ý với cam kết bảo mật giáo án trước khi gửi rà soát.');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('/api/submit-lesson', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ndaAccepted,
        ndaVersion,
        lessonMeta,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    // Local Vite dev server (npm run dev) không chạy Vercel serverless /api -> fallback cục bộ
    if (response.status === 404) {
      return {
        ok: true,
        ndaConsent: {
          userId: 'teacher-local',
          ndaAccepted: true,
          ndaVersion: NDA_VERSION,
          ndaAcceptedAt: new Date().toISOString(),
          lessonTitle: lessonMeta?.title || '',
        },
      };
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error || `Không thể gửi giáo án (${response.status}).`);
    }
    return payload;
  } catch (error) {
    window.clearTimeout(timeoutId);
    if (error?.name === 'AbortError') {
      throw new Error('Hết thời gian chờ xác nhận từ máy chủ. Vui lòng thử lại.');
    }
    throw error;
  }
}
