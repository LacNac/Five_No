import { NDA_VERSION } from '../src/constants/ndaConfig.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { ndaAccepted, ndaVersion, lessonMeta = {} } = body;

    if (ndaAccepted !== true) {
      return res.status(400).json({
        code: 'NDA_REQUIRED',
        error: 'Bạn phải đồng ý với cam kết bảo mật giáo án (ndaAccepted = true) trước khi gửi rà soát.',
      });
    }

    const resolvedVersion =
      typeof ndaVersion === 'string' && ndaVersion.trim() ? ndaVersion.trim() : '';
    if (!resolvedVersion || resolvedVersion !== NDA_VERSION) {
      return res.status(400).json({
        code: 'INVALID_NDA_VERSION',
        error: `Phiên bản cam kết bảo mật không hợp lệ (yêu cầu ${NDA_VERSION}).`,
      });
    }

    const headerUserId = req.headers?.['x-user-id'];
    const userId =
      typeof headerUserId === 'string' && headerUserId.trim()
        ? headerUserId.trim()
        : 'teacher-local';

    const ndaConsent = {
      userId,
      ndaAccepted: true,
      ndaVersion: NDA_VERSION,
      ndaAcceptedAt: new Date().toISOString(),
      lessonTitle: typeof lessonMeta.title === 'string' ? lessonMeta.title.trim() : '',
    };

    return res.status(200).json({
      ok: true,
      ndaConsent,
    });
  } catch (error) {
    return res.status(400).json({
      code: 'INVALID_PAYLOAD',
      error: error?.message || 'Dữ liệu gửi giáo án không hợp lệ.',
    });
  }
}
