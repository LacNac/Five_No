import { createDefaultChecklistForLesson } from '../data/mockData';

const SYSTEM_PROMPT = `Bạn là trợ lý phân tích giáo án cho giáo viên.
Dựa vào thông tin bài dạy, danh sách tệp đính kèm và yêu cầu rà soát do giáo viên cung cấp, hãy trích xuất và trả về DUY NHẤT một JSON hợp lệ (không bọc markdown) theo cấu trúc sau:
{
  "title": "Tên bài dạy",
  "subject": "Môn học",
  "grade": "Lớp",
  "periods": "1 tiết",
  "expectedDuration": 45,
  "teachingMode": "Trực tiếp",
  "objectives": ["Mục tiêu 1", "Mục tiêu 2"],
  "activities": [
    {
      "id": 1,
      "title": "Tên hoạt động (VD: Khởi động)",
      "duration": 5,
      "description": "Mô tả ngắn hoạt động",
      "product": "Sản phẩm: ...",
      "missingProduct": false
    }
  ],
  "materials": [
    {
      "id": "m1",
      "type": "PPTX | PDF | DOCX | Thiết bị",
      "name": "Tên học liệu",
      "status": "ready | missing"
    }
  ],
  "issues": [
    {
      "code": "01",
      "title": "Tên vấn đề cần chú ý",
      "detail": "Gợi ý ngắn cho giáo viên"
    }
  ]
}
Lưu ý: Không khẳng định giáo án tuân thủ chương trình hay thay thế đánh giá chuyên môn.`;

/**
 * Đọc nội dung văn bản từ tệp nếu trình duyệt đọc được (txt, md, csv, json...)
 */
async function readFilePreviewText(rawFile) {
  if (!rawFile) return '';
  const textTypes = ['text/plain', 'text/markdown', 'application/json', 'text/csv'];
  const isText =
    textTypes.includes(rawFile.type) ||
    /\.(txt|md|csv|json)$/i.test(rawFile.name || '');
  if (!isText) return '';
  try {
    const text = await rawFile.text();
    return text.slice(0, 6000);
  } catch {
    return '';
  }
}

/**
 * Tạo dữ liệu phân tích cục bộ (Demo fallback khi chưa nhập API Key)
 * Dựa trực tiếp trên formData & files người dùng nhập chứ không hardcode cố định.
 */
function buildFallbackAnalysis({ formData, files, selectedCriteria }) {
  const expected = Number(formData.expectedDuration) || 45;
  const parsedObjectives = (formData.objectives || '')
    .split('\n')
    .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const materials = files.map((f, idx) => ({
    id: `mat-${Date.now()}-${idx}`,
    type: f.ext || 'FILE',
    name: f.name.replace(/\.[^/.]+$/, ''),
    status: 'ready',
  }));

  // Nếu chưa có phiếu học tập nào trong danh sách file, gợi ý 1 học liệu còn thiếu để giáo viên kiểm tra
  const hasWorksheet = files.some((f) =>
    /phieu|bai-tap|worksheet/i.test(f.name)
  );
  if (!hasWorksheet) {
    materials.push({
      id: `mat-missing-${Date.now()}`,
      type: 'PDF',
      name: 'Phiếu học tập / Bài tập thực hành',
      status: 'missing',
    });
  }

  const d1 = Math.max(5, Math.round(expected * 0.12));
  const d2 = Math.max(10, Math.round(expected * 0.38));
  const d3 = Math.max(10, Math.round(expected * 0.32));
  const d4 = Math.max(5, expected - d1 - d2 - d3);

  const activities = [
    {
      id: 1,
      title: 'Khởi động',
      duration: d1,
      description: `Kết nối kiến thức nền cho bài "${formData.title || 'bài học mới'}".`,
      product: 'Sản phẩm: Câu trả lời / thảo luận nhanh của học sinh.',
      missingProduct: false,
    },
    {
      id: 2,
      title: 'Hình thành kiến thức',
      duration: d2,
      description: `Tổ chức tìm hiểu nội dung trọng tâm môn ${formData.subject}.`,
      product: 'Sản phẩm: Nội dung ghi chép và kết quả thảo luận nhóm.',
      missingProduct: false,
    },
    {
      id: 3,
      title: 'Luyện tập',
      duration: d3,
      description: 'Thực hành củng cố kiến thức vừa học.',
      product: hasWorksheet
        ? 'Sản phẩm: Bài làm hoàn chỉnh trên phiếu học tập.'
        : 'Sản phẩm: Chưa gắn phiếu học tập cụ thể.',
      missingProduct: !hasWorksheet,
    },
    {
      id: 4,
      title: 'Vận dụng',
      duration: d4,
      description: 'Giải quyết tình huống thực tế và tổng kết bài học.',
      product: 'Sản phẩm: Phần trình bày cá nhân hoặc nhiệm vụ về nhà.',
      missingProduct: false,
    },
  ];

  const issues = [];
  if (!hasWorksheet) {
    issues.push({
      code: '01',
      title: 'Chưa thấy phiếu học tập đính kèm',
      detail: 'Kiểm tra lại mục Học liệu chuẩn bị nếu tiết dạy có sử dụng phiếu.',
    });
  }
  if (selectedCriteria.includes('content') && parsedObjectives.length === 0) {
    issues.push({
      code: String(issues.length + 1).padStart(2, '0'),
      title: 'Thiếu mục tiêu bài học rõ ràng',
      detail: 'Bổ sung ít nhất 1-2 mục tiêu đầu ra để dễ đối chiếu.',
    });
  }

  const lesson = {
    id: `lesson-${Date.now()}`,
    title: formData.title?.trim() || 'Giáo án mới',
    subject: formData.subject || 'Toán học',
    grade: formData.grade?.trim() || 'Lớp 6',
    periods: '1 tiết',
    expectedDuration: expected,
    teachingMode: formData.teachingMode || 'Trực tiếp',
    weekLabel: 'Tuần hiện tại',
    source: 'demo-fallback',
    objectives:
      parsedObjectives.length > 0
        ? parsedObjectives
        : ['Nắm được kiến thức trọng tâm của bài học.'],
    activities,
    materials,
    issues,
  };

  return {
    lesson,
    checklist: createDefaultChecklistForLesson(lesson),
    source: 'demo-fallback',
  };
}

/**
 * Gọi AI API (Gemini hoặc OpenAI-compatible) để phân tích và tự điền thông tin giáo án.
 */
export async function analyzeLessonWithAI({
  formData,
  files,
  selectedCriteria,
  apiConfig,
}) {
  const apiKey =
    apiConfig?.apiKey?.trim() || import.meta.env?.VITE_AI_API_KEY || '';
  const provider = apiConfig?.provider || 'gemini';

  // Nếu chưa cấu hình API Key -> chạy phân tích cục bộ (Demo fallback)
  if (!apiKey) {
    await new Promise((r) => setTimeout(r, 600));
    return buildFallbackAnalysis({ formData, files, selectedCriteria });
  }

  // Đọc thêm nội dung file text nếu có
  const fileContents = await Promise.all(
    files.map(async (f) => {
      const preview = await readFilePreviewText(f.rawFile);
      return `- ${f.name} (${f.ext}, vai trò: ${f.role})${
        preview ? `\n  Trích đoạn nội dung:\n${preview}` : ''
      }`;
    })
  );

  const userPrompt = `Thông tin giáo viên nhập:
- Tên bài dạy: ${formData.title}
- Môn học: ${formData.subject}
- Lớp / Đối tượng: ${formData.grade}
- Thời lượng dự kiến: ${formData.expectedDuration} phút
- Hình thức: ${formData.teachingMode}
- Mục tiêu bài học:\n${formData.objectives}
- Phạm vi muốn rà soát: ${selectedCriteria.join(', ')}
- Ghi chú yêu cầu: ${formData.reviewNote}

Tài liệu đính kèm:
${fileContents.join('\n')}`;

  let rawText = '';

  if (provider === 'gemini') {
    const model = apiConfig?.model?.trim() || 'gemini-2.0-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${SYSTEM_PROMPT}\n\n${userPrompt}` }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API lỗi (${res.status}): ${errBody.slice(0, 200)}`);
    }
    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    // OpenAI-compatible endpoint (OpenAI, Groq, OpenRouter, v.v.)
    const endpoint =
      apiConfig?.endpoint?.trim() ||
      'https://api.openai.com/v1/chat/completions';
    const model = apiConfig?.model?.trim() || 'gpt-4o-mini';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`AI API lỗi (${res.status}): ${errBody.slice(0, 200)}`);
    }
    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  // Làm sạch markdown fence nếu model trả về ```json ... ```
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);

  const lesson = {
    id: `lesson-${Date.now()}`,
    title: parsed.title || formData.title || 'Giáo án mới',
    subject: parsed.subject || formData.subject || 'Toán học',
    grade: parsed.grade || formData.grade || 'Lớp 6',
    periods: parsed.periods || '1 tiết',
    expectedDuration:
      Number(parsed.expectedDuration) || Number(formData.expectedDuration) || 45,
    teachingMode: parsed.teachingMode || formData.teachingMode || 'Trực tiếp',
    weekLabel: 'Phân tích AI',
    source: 'ai',
    objectives: Array.isArray(parsed.objectives) ? parsed.objectives : [],
    activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    materials: Array.isArray(parsed.materials) ? parsed.materials : [],
    issues: Array.isArray(parsed.issues) ? parsed.issues : [],
  };

  return {
    lesson,
    checklist: createDefaultChecklistForLesson(lesson),
    source: 'ai',
  };
}
