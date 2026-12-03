export const INITIAL_LESSONS = [
  {
    id: 'sample-toan5-bai39',
    title: 'Bài 39: Tìm hai số khi biết hiệu và tỉ số của hai số đó',
    subject: 'Toán',
    grade: 'Lớp 5',
    bookSeries: 'Kết nối tri thức với cuộc sống – Tập 2',
    periods: '2 tiết (35 phút/tiết)',
    expectedDuration: 70,
    teachingMode: 'Trực tiếp',
    weekLabel: 'Tuần 24',
    badgeLabel: 'Mẫu 1: Toán 5 – Đúng & đủ (70/70 phút)',
    objectives: [
      'Nhận biết được dạng toán “Tìm hai số khi biết hiệu và tỉ số của hai số đó”.',
      'Biết vẽ sơ đồ đoạn thẳng, xác định hiệu số phần bằng nhau và giá trị một phần.',
      'Giải được bài toán có lời văn đầy đủ lời giải, phép tính, đáp số.',
    ],
    sectionsSummary: [
      {
        code: 'I',
        title: 'Yêu cầu cần đạt',
        items: [
          {
            heading: '1. Năng lực đặc thù',
            detail:
              'Nhận biết dạng toán “Tìm hai số khi biết hiệu và tỉ số của hai số đó”; vẽ sơ đồ đoạn thẳng, tìm hiệu số phần bằng nhau, giá trị một phần và trình bày bài giải đầy đủ.',
          },
          {
            heading: '2. Năng lực chung',
            detail:
              'Tự chủ và tự học, giao tiếp và hợp tác nhóm, giải quyết vấn đề.',
          },
          {
            heading: '3. Phẩm chất',
            detail: 'Chăm chỉ, trung thực, trách nhiệm.',
          },
        ],
      },
      {
        code: 'II',
        title: 'Đồ dùng dạy học',
        items: [
          {
            heading: 'Giáo viên',
            detail:
              'Máy chiếu, slide bài giảng Bài 39, băng giấy màu minh họa sơ đồ đoạn thẳng, phiếu học tập số 1 (tiết 1), phiếu học tập số 2 (tiết 2).',
          },
          {
            heading: 'Học sinh',
            detail: 'SGK Toán 5, vở ghi, VBT, bút chì, thước kẻ.',
          },
        ],
      },
      {
        code: 'III',
        title: 'Các hoạt động dạy học (Tiết 1: 35 phút • Tiết 2: 35 phút)',
        items: [
          {
            heading: 'Tiết 1 – 1. Khởi động (5 phút)',
            detail:
              'Trò chơi “Ai nhanh hơn” ôn lại tỉ số và dạng toán tổng – tỉ.',
          },
          {
            heading: 'Tiết 1 – 2. Khám phá (12 phút)',
            detail:
              'Bài toán mẹ hơn con 28 tuổi, tuổi con bằng 2/9 tuổi mẹ. Chốt 5 bước giải.',
          },
          {
            heading: 'Tiết 1 – 3. Luyện tập (15 phút)',
            detail:
              'Bài 1 thùng dầu (cá nhân) và Bài 2 phiếu học tập số 1 (nhóm đôi).',
          },
          {
            heading: 'Tiết 1 – 4. Vận dụng và củng cố (3 phút)',
            detail: 'So sánh tổng – tỉ và hiệu – tỉ, dặn dò VBT.',
          },
          {
            heading: 'Tiết 2 – 1. Khởi động (4 phút)',
            detail: 'Trò chơi “Tìm nhanh số phần”.',
          },
          {
            heading: 'Tiết 2 – 2. Luyện tập (20 phút)',
            detail:
              'Giải 3 bài tập (tìm hai số, mảnh vườn HCN, bài toán số tem).',
          },
          {
            heading: 'Tiết 2 – 3. Vận dụng (8 phút)',
            detail: 'Bài thử thách tuổi anh – em hiện nay và sau 4 năm.',
          },
          {
            heading: 'Tiết 2 – 4. Củng cố, dặn dò (3 phút)',
            detail: 'Nhắc lỗi dễ nhầm và giao bài tự đặt đề.',
          },
        ],
      },
      {
        code: 'IV',
        title: 'Đánh giá',
        items: [
          {
            heading: 'Hình thức đánh giá',
            detail:
              'Quan sát thảo luận, vẽ sơ đồ; chấm phiếu học tập số 1, 2 và bảng nhóm.',
          },
        ],
      },
      {
        code: 'V',
        title: 'Điều chỉnh sau tiết dạy',
        items: [
          {
            heading: 'Ghi chú',
            detail: 'Ghi chú sau khi dạy thực tế.',
          },
        ],
      },
    ],
    activities: [
      { id: 1, title: 'Tiết 1 – Khởi động', duration: 5, description: 'Trò chơi “Ai nhanh hơn” ôn tỉ số và tổng – tỉ.', product: 'Sản phẩm: Bảng con / câu trả lời miệng.', missingProduct: false },
      { id: 2, title: 'Tiết 1 – Khám phá', duration: 12, description: 'Bài toán tuổi mẹ – con (hiệu 28, tỉ 2/9) & chốt 5 bước giải.', product: 'Sản phẩm: Sơ đồ đoạn thẳng & quy tắc 5 bước.', missingProduct: false },
      { id: 3, title: 'Tiết 1 – Luyện tập', duration: 15, description: 'Bài 1 thùng dầu (cá nhân) & Bài 2 phiếu học tập số 1.', product: 'Sản phẩm: Phiếu học tập số 1.', missingProduct: false },
      { id: 4, title: 'Tiết 1 – Vận dụng & củng cố', duration: 3, description: 'So sánh tổng – tỉ và hiệu – tỉ, dặn dò VBT.', product: 'Sản phẩm: Câu trả lời chốt kiến thức.', missingProduct: false },
      { id: 5, title: 'Tiết 2 – Khởi động', duration: 4, description: 'Trò chơi “Tìm nhanh số phần”.', product: 'Sản phẩm: Câu trả lời nhanh.', missingProduct: false },
      { id: 6, title: 'Tiết 2 – Luyện tập', duration: 20, description: 'Giải 3 bài tập (tìm hai số, mảnh vườn HCN, số tem).', product: 'Sản phẩm: Bài giải vở & bảng nhóm.', missingProduct: false },
      { id: 7, title: 'Tiết 2 – Vận dụng', duration: 8, description: 'Bài thử thách tuổi anh – em sau 4 năm.', product: 'Sản phẩm: Lời giải bài toán thử thách.', missingProduct: false },
      { id: 8, title: 'Tiết 2 – Củng cố, dặn dò', duration: 3, description: 'Nhắc lỗi dễ nhầm & giao bài tự đặt đề.', product: 'Sản phẩm: Ghi nhớ 5 bước giải.', missingProduct: false },
    ],
    materials: [
      { id: 'm-t5-1', type: 'Thiết bị', name: 'Máy chiếu & Slide bài giảng Bài 39', status: 'ready' },
      { id: 'm-t5-2', type: 'Đồ dùng', name: 'Băng giấy màu minh họa sơ đồ đoạn thẳng', status: 'ready' },
      { id: 'm-t5-3', type: 'PDF', name: 'Phiếu học tập số 1 (Tiết 1)', status: 'ready' },
      { id: 'm-t5-4', type: 'PDF', name: 'Phiếu học tập số 2 (Tiết 2)', status: 'ready' },
      { id: 'm-t5-5', type: 'HS', name: 'SGK Toán 5, vở ghi, VBT, bút chì, thước kẻ', status: 'ready' },
    ],
    issues: [],
  },
  {
    id: 'sample-nguvan8-thieu-gio',
    title: 'Viết đoạn văn tự sự kết hợp miêu tả',
    subject: 'Ngữ văn',
    grade: 'Lớp 8',
    bookSeries: 'Chương trình GDPT 2018',
    periods: '1 tiết (45 phút)',
    expectedDuration: 45,
    teachingMode: 'Trực tiếp',
    weekLabel: 'Tuần 24',
    badgeLabel: 'Mẫu 2: Ngữ văn 8 – Thiếu thời gian (52/45 phút)',
    objectives: [
      'Nhận biết vai trò của yếu tố miêu tả trong đoạn văn tự sự.',
      'Viết được đoạn văn 8-10 câu kể lại trải nghiệm đáng nhớ.',
      'Bồi dưỡng phẩm chất nhân ái, trân trọng kỷ niệm, trung thực khi chia sẻ bài viết.',
    ],
    sectionsSummary: [
      {
        code: 'I',
        title: 'Yêu cầu cần đạt',
        items: [
          {
            heading: '1. Năng lực',
            detail:
              'Nhận biết vai trò của yếu tố miêu tả trong đoạn văn tự sự; viết được đoạn văn 8-10 câu kể lại trải nghiệm đáng nhớ.',
          },
          {
            heading: '2. Phẩm chất',
            detail: 'Nhân ái, trân trọng kỷ niệm, trung thực khi chia sẻ bài viết.',
          },
        ],
      },
      {
        code: 'II',
        title: 'Đồ dùng dạy học',
        items: [
          {
            heading: 'Giáo viên',
            detail:
              'Máy chiếu, slide ngữ liệu (có sẵn); phiếu đọc hiểu cá nhân và bảng phụ thảo luận nhóm (chưa chuẩn bị).',
          },
          {
            heading: 'Học sinh',
            detail: 'SGK Ngữ văn 8, vở ghi, bút.',
          },
        ],
      },
      {
        code: 'III',
        title: 'Các hoạt động dạy học (52 phút / 45 phút — thiếu 7 phút)',
        items: [
          {
            heading: '1. Khởi động (8 phút)',
            detail: 'Quan sát tranh và chia sẻ cảm nhận.',
          },
          {
            heading: '2. Phân tích ngữ liệu mẫu (17 phút)',
            detail: 'Đọc đoạn trích và gạch chân chi tiết miêu tả.',
          },
          {
            heading: '3. Thực hành viết đoạn (17 phút)',
            detail: 'Viết đoạn văn 8-10 câu theo dàn ý.',
          },
          {
            heading: '4. Chia sẻ & góp ý (10 phút)',
            detail: 'Đọc chéo theo cặp đôi và nhận xét trên bảng phụ.',
          },
        ],
      },
      {
        code: 'IV',
        title: 'Đánh giá',
        items: [
          {
            heading: 'Hình thức đánh giá',
            detail: 'Đánh giá qua phiếu đọc hiểu và đoạn văn hoàn chỉnh trong vở.',
          },
        ],
      },
      {
        code: 'V',
        title: 'Điều chỉnh sau tiết dạy',
        items: [
          {
            heading: 'Ghi chú',
            detail: 'Cần rút gọn thời lượng hoạt động 2 và 3 để vừa đủ 45 phút.',
          },
        ],
      },
    ],
    activities: [
      { id: 1, title: 'Khởi động', duration: 8, description: 'Quan sát tranh và chia sẻ cảm nhận.', product: 'Sản phẩm: Ý kiến chia sẻ miệng.', missingProduct: false },
      { id: 2, title: 'Phân tích ngữ liệu mẫu', duration: 17, description: 'Đọc đoạn trích và gạch chân chi tiết miêu tả.', product: 'Sản phẩm: Phiếu đọc hiểu cá nhân.', missingProduct: false },
      { id: 3, title: 'Thực hành viết đoạn', duration: 17, description: 'Viết đoạn văn 8-10 câu theo dàn ý.', product: 'Sản phẩm: Đoạn văn 8-10 câu trong vở.', missingProduct: false },
      { id: 4, title: 'Chia sẻ & góp ý', duration: 10, description: 'Đọc chéo theo cặp đôi và nhận xét trên bảng phụ.', product: 'Sản phẩm: Nhận xét trên bảng phụ.', missingProduct: false },
    ],
    materials: [
      { id: 'm-nv8-1', type: 'PPTX', name: 'Máy chiếu & Slide ngữ liệu', status: 'ready' },
      { id: 'm-nv8-2', type: 'PDF', name: 'Phiếu đọc hiểu cá nhân', status: 'missing' },
      { id: 'm-nv8-3', type: 'Thiết bị', name: 'Bảng phụ thảo luận nhóm', status: 'missing' },
      { id: 'm-nv8-4', type: 'HS', name: 'SGK Ngữ văn 8, vở ghi, bút', status: 'ready' },
    ],
    issues: [
      {
        code: '01',
        title: 'Thiếu 7 phút so với quỹ 45 phút (52/45 phút)',
        detail: 'Cần rút gọn Hoạt động 2 (Phân tích ngữ liệu) và Hoạt động 3 (Thực hành viết đoạn).',
      },
      {
        code: '02',
        title: 'Chưa chuẩn bị phiếu đọc hiểu & bảng phụ',
        detail: 'Phiếu đọc hiểu cá nhân và Bảng phụ thảo luận nhóm chưa có trong dữ liệu mẫu.',
      },
    ],
  },
];

export const createDefaultChecklistForLesson = (lesson) => {
  const materialItems = (lesson?.materials || []).map((mat, idx) => ({
    id: `mat-chk-${mat.id || idx}`,
    label: `Đã chuẩn bị: ${mat.name} (${mat.type})`,
    checked: false,
  }));

  return [
    {
      id: 'materials',
      title: 'Thiết bị & học liệu cần chuẩn bị',
      items: [
        ...materialItems,
        {
          id: 'equip-check',
          label: 'Đã kiểm tra máy chiếu, bảng phụ và đồ dùng trước giờ lên lớp',
          checked: false,
        },
      ],
    },
  ];
};

export const DEPARTMENT_TEMPLATES = [
  {
    id: 'default',
    name: 'Mặc định (Chung)',
    extraItem: null,
  },
  {
    id: 'math',
    name: 'Tổ Toán - Tin',
    extraItem: {
      groupId: 'materials',
      label: 'Đã chuẩn bị thước kẻ, băng giấy màu & phiếu học tập in sẵn',
    },
  },
  {
    id: 'literature',
    name: 'Tổ Ngữ văn',
    extraItem: {
      groupId: 'materials',
      label: 'Đã chuẩn bị bản in ngữ liệu & phiếu đọc hiểu',
    },
  },
];

export const INITIAL_UPLOADED_FILES = [
  {
    id: 'f1',
    ext: 'TXT',
    name: 'giao-an-toan-5-bai-39-dung-du.txt',
    size: '2.4 KB',
    role: 'Giáo án chính',
  },
  {
    id: 'f2',
    ext: 'TXT',
    name: 'giao-an-ngu-van-8-thieu-thoi-gian.txt',
    size: '1.1 KB',
    role: 'Học liệu',
  },
];

export const REVIEW_CRITERIA_OPTIONS = [
  {
    id: 'content',
    title: 'Đủ đầy đủ nội dung',
    description: 'Mục tiêu, hướng dẫn và sản phẩm của từng hoạt động.',
  },
  {
    id: 'time',
    title: 'Phân bổ thời gian',
    description: 'Thời lượng từng hoạt động và tổng thời gian tiết dạy.',
  },
  {
    id: 'materials',
    title: 'Học liệu & thiết bị',
    description: 'Bài giảng, phiếu học tập và các thiết bị cần chuẩn bị.',
  },
];
