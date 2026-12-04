export type MaterialType = "Thiết bị dạy học" | "Học liệu in" | "Dụng cụ học tập" | "Khác";

export type SampleMaterial = {
  id: string;
  name: string;
  type: MaterialType;
  owner: "teacher";
  available: boolean;
  checked: boolean;
  source: "sample";
};

export type SampleLesson = {
  id: string;
  title: string;
  description: string;
  subject: string;
  grade: number;
  periods: number;
  plannedMinutes: number;
  bookSeries?: string;
  documentUrl?: string;
  timeEstimate: {
    totalEstimatedMinutes: number;
    plannedMinutes: number;
    diffMinutes: number;
    status: "ok" | "under" | "over";
    note?: string;
    activities: Array<{
      id: string;
      period?: number;
      name: string;
      minutes: number;
      description: string;
    }>;
  };
  outline: Array<{
    id: string;
    title: string;
    status: "present" | "empty";
    detail: string;
  }>;
  materials: SampleMaterial[];
  studentMaterials: string[];
};

export const sampleLessons: SampleLesson[] = [
  {
    id: "van8-viet-doan-tu-su",
    title: "Viết đoạn văn tự sự kết hợp miêu tả",
    description: "Nhận biết vai trò của yếu tố miêu tả và viết đoạn văn 8-10 câu kể lại trải nghiệm đáng nhớ.",
    subject: "Ngữ văn",
    grade: 8,
    periods: 1,
    plannedMinutes: 45,
    timeEstimate: {
      totalEstimatedMinutes: 52,
      plannedMinutes: 45,
      diffMinutes: 7,
      status: "over",
      note: "Giáo án ghi chú cần rút gọn hoạt động 2 và 3 để vừa đủ 45 phút.",
      activities: [
        { id: "a1", period: 1, name: "Khởi động", minutes: 8, description: "Quan sát tranh và chia sẻ cảm nhận." },
        { id: "a2", period: 1, name: "Phân tích ngữ liệu mẫu", minutes: 17, description: "Đọc đoạn trích và gạch chân chi tiết miêu tả." },
        { id: "a3", period: 1, name: "Thực hành viết đoạn", minutes: 17, description: "Viết đoạn văn 8-10 câu theo dàn ý." },
        { id: "a4", period: 1, name: "Chia sẻ & góp ý", minutes: 10, description: "Đọc chéo theo cặp đôi và nhận xét trên bảng phụ." },
      ],
    },
    outline: [
      { id: "s1", title: "Yêu cầu cần đạt", status: "present", detail: "Năng lực, phẩm chất" },
      { id: "s2", title: "Đồ dùng dạy học", status: "present", detail: "Giáo viên, học sinh" },
      { id: "s3", title: "Các hoạt động dạy học", status: "present", detail: "4 hoạt động" },
      { id: "s4", title: "Đánh giá", status: "present", detail: "Phiếu đọc hiểu, đoạn văn trong vở" },
      { id: "s5", title: "Điều chỉnh sau tiết dạy", status: "present", detail: "Đã có ghi chú rút gọn thời lượng" },
    ],
    materials: [
      { id: "m1", name: "Máy chiếu", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m2", name: "Slide ngữ liệu", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m3", name: "Phiếu đọc hiểu cá nhân", type: "Học liệu in", owner: "teacher", available: false, checked: false, source: "sample" },
      { id: "m4", name: "Bảng phụ thảo luận nhóm", type: "Học liệu in", owner: "teacher", available: false, checked: false, source: "sample" },
    ],
    studentMaterials: ["SGK Ngữ văn 8", "Vở ghi", "Bút"],
  },
  {
    id: "toan5-bai39-hieu-ti",
    title: "Bài 39: Tìm hai số khi biết hiệu và tỉ số của hai số đó",
    description: "Nhận biết dạng toán hiệu - tỉ, vẽ sơ đồ đoạn thẳng và giải bài toán có lời văn.",
    subject: "Toán",
    grade: 5,
    periods: 2,
    plannedMinutes: 70,
    bookSeries: "Kết nối tri thức với cuộc sống – Tập 2",
    timeEstimate: {
      totalEstimatedMinutes: 70,
      plannedMinutes: 70,
      diffMinutes: 0,
      status: "ok",
      note: "Mỗi tiết 35 phút, tổng 2 tiết khớp với thời lượng dự kiến.",
      activities: [
        { id: "a1", period: 1, name: "Khởi động", minutes: 5, description: "Trò chơi \"Ai nhanh hơn\" ôn tỉ số và dạng toán tổng - tỉ." },
        { id: "a2", period: 1, name: "Khám phá", minutes: 12, description: "Bài toán mẹ hơn con 28 tuổi, tuổi con bằng 2/9 tuổi mẹ; chốt 5 bước giải." },
        { id: "a3", period: 1, name: "Luyện tập", minutes: 15, description: "Bài 1 thùng dầu (cá nhân), Bài 2 phiếu học tập số 1 (nhóm đôi)." },
        { id: "a4", period: 1, name: "Vận dụng và củng cố", minutes: 3, description: "So sánh tổng - tỉ và hiệu - tỉ, dặn dò VBT." },
        { id: "b1", period: 2, name: "Khởi động", minutes: 4, description: "Trò chơi \"Tìm nhanh số phần\"." },
        { id: "b2", period: 2, name: "Luyện tập", minutes: 20, description: "Giải 3 bài: tìm hai số, mảnh vườn HCN, số tem." },
        { id: "b3", period: 2, name: "Vận dụng", minutes: 8, description: "Bài thử thách tuổi anh - em hiện nay và sau 4 năm." },
        { id: "b4", period: 2, name: "Củng cố, dặn dò", minutes: 3, description: "Nhắc lỗi dễ nhầm, giao bài tự đặt đề." },
      ],
    },
    outline: [
      { id: "s1", title: "Yêu cầu cần đạt", status: "present", detail: "Năng lực đặc thù, năng lực chung, phẩm chất" },
      { id: "s2", title: "Đồ dùng dạy học", status: "present", detail: "Giáo viên, học sinh" },
      { id: "s3", title: "Các hoạt động dạy học", status: "present", detail: "2 tiết, 8 hoạt động" },
      { id: "s4", title: "Đánh giá", status: "present", detail: "Quan sát, chấm phiếu học tập và bảng nhóm" },
      { id: "s5", title: "Điều chỉnh sau tiết dạy", status: "empty", detail: "Chưa có nội dung, chỉ có ghi chú chờ điền" },
    ],
    materials: [
      { id: "m1", name: "Máy chiếu", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m2", name: "Slide bài giảng Bài 39", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m3", name: "Băng giấy màu minh họa sơ đồ đoạn thẳng", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m4", name: "Phiếu học tập số 1 (tiết 1)", type: "Học liệu in", owner: "teacher", available: false, checked: false, source: "sample" },
      { id: "m5", name: "Phiếu học tập số 2 (tiết 2)", type: "Học liệu in", owner: "teacher", available: false, checked: false, source: "sample" },
    ],
    studentMaterials: ["SGK Toán 5", "Vở ghi", "VBT", "Bút chì", "Thước kẻ"],
  },
  {
    id: "toan12-on-tap-don-dieu-cuc-tri",
    title: "Ôn tập tính đơn điệu và cực trị của hàm số",
    description: "Ôn thi tốt nghiệp THPT: xét tính đơn điệu, cực trị, đọc đồ thị đạo hàm f'(x) và giải bài toán thực tế bằng đạo hàm.",
    subject: "Toán",
    grade: 12,
    periods: 4,
    plannedMinutes: 180,
    bookSeries: "Kết nối tri thức với cuộc sống – Tập 1",
    documentUrl: "/documents/giao-an-on-thi-toan-12-ban-goc.pdf",
    timeEstimate: {
      totalEstimatedMinutes: 180,
      plannedMinutes: 180,
      diffMinutes: 0,
      status: "ok",
      note: "Mỗi tiết 45 phút gồm 4 hoạt động, tổng 4 tiết khớp với thời lượng dự kiến.",
      activities: [
        { id: "a1", period: 1, name: "Khởi động và hệ thống hóa lý thuyết", minutes: 8, description: "Hình 1.1 chuyển động chất điểm, định lý dấu đạo hàm, ghi hộp tóm tắt kiến thức." },
        { id: "a2", period: 1, name: "Luyện tập phân hóa theo 3 dạng thức", minutes: 27, description: "Làm việc nhóm: 8 câu trắc nghiệm, 4 câu Đúng/Sai, 4 câu trả lời ngắn về đơn điệu." },
        { id: "a3", period: 1, name: "Ứng dụng công nghệ và năng lực số", minutes: 7, description: "Casio fx-580VNX (MENU 8) quét dấu đạo hàm, GeoGebra tiếp tuyến động." },
        { id: "a4", period: 1, name: "Hướng dẫn tự học, giao nhiệm vụ Tiết 2", minutes: 3, description: "Hoàn thiện vở ghi, bài tự luyện trên Azota, đọc trước phần Cực trị." },

        { id: "b1", period: 2, name: "Khởi động và hệ thống hóa lý thuyết", minutes: 7, description: "Bài toán ném vật thẳng đứng (Vận dụng 2), định nghĩa và dấu hiệu cực trị." },
        { id: "b2", period: 2, name: "Luyện tập chuyên sâu cực trị", minutes: 28, description: "Nhóm chuyên gia giải 3 dạng thức: hàm bậc ba, phân thức, y = |x|, ném vật." },
        { id: "b3", period: 2, name: "Ứng dụng công nghệ và năng lực số", minutes: 7, description: "Casio giải nhanh phương trình đạo hàm, GeoGebra lệnh Extremum." },
        { id: "b4", period: 2, name: "Hướng dẫn tự học, giao nhiệm vụ Tiết 3", minutes: 3, description: "Bài luyện cực trị trên Azota, xem trước Bài 1.6 và Hình 1.13." },

        { id: "c1", period: 3, name: "Khởi động và hệ thống hóa lý thuyết", minutes: 7, description: "Nguyên tắc đọc đồ thị đạo hàm f'(x), phân biệt với đồ thị f(x)." },
        { id: "c2", period: 3, name: "Luyện tập đồ thị f'(x) và bài toán kết hợp", minutes: 28, description: "Nghiệm bội chẵn/lẻ, bảng xét dấu, bài toán bán hàng logistic." },
        { id: "c3", period: 3, name: "Ứng dụng công nghệ và năng lực số", minutes: 7, description: "GeoGebra vẽ đồng thời f(x) và f'(x) để đối chiếu cực trị." },
        { id: "c4", period: 3, name: "Hướng dẫn tự học, giao nhiệm vụ Tiết 4", minutes: 3, description: "Luyện 10 câu đọc đồ thị trên Azota, đọc trước bài toán thực tiễn tối ưu." },

        { id: "d1", period: 4, name: "Khởi động và hệ thống hóa lý thuyết", minutes: 7, description: "Sơ đồ tư duy chuyên đề, quy trình mô hình hóa bài toán thực tế." },
        { id: "d2", period: 4, name: "Luyện tập tổng hợp thực tiễn", minutes: 28, description: "Nhóm thi đua: nồng độ thuốc, hộp carton, lợi nhuận, hàm căn thức." },
        { id: "d3", period: 4, name: "Ứng dụng công nghệ và khảo sát số hóa", minutes: 7, description: "GeoGebra 3D hộp carton và mini-test 5 phút trên Azota / Onluyen.vn." },
        { id: "d4", period: 4, name: "Tổng kết chuyên đề và công bố Rubric", minutes: 3, description: "Chốt nguyên tắc cốt lõi, giao dự án nhóm mô hình hóa hiện tượng thực tế." },
      ],
    },
    outline: [
      { id: "s1", title: "Yêu cầu cần đạt", status: "present", detail: "Kiến thức, năng lực toán học và năng lực số, phẩm chất" },
      { id: "s2", title: "Đồ dùng dạy học", status: "present", detail: "Giáo viên và học sinh chuẩn bị" },
      { id: "s3", title: "Các hoạt động dạy học", status: "present", detail: "4 tiết, 16 hoạt động kèm hệ thống bài tập 3 dạng thức" },
      { id: "s4", title: "Đáp án và hướng dẫn giải", status: "present", detail: "Bảng đáp án nhanh, giải chi tiết, phân tích sai lầm thường gặp" },
      { id: "s5", title: "Đánh giá", status: "empty", detail: "Chưa có mục riêng, Rubric chỉ được nhắc ở hoạt động 4 của Tiết 4" },
      { id: "s6", title: "Điều chỉnh sau tiết dạy", status: "empty", detail: "Không có mục này trong giáo án" },
    ],
    materials: [
      { id: "m1", name: "Slide bài giảng PowerPoint/Canva tương tác", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m2", name: "Bộ hình vẽ minh họa chèn vào đề (9 hình)", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m3", name: "Tệp GeoGebra (.ggb) mô phỏng", type: "Thiết bị dạy học", owner: "teacher", available: true, checked: false, source: "sample" },
      { id: "m4", name: "Vở ghi bài in sẵn cho từng bàn", type: "Học liệu in", owner: "teacher", available: false, checked: false, source: "sample" },
      { id: "m5", name: "Mã QR bài khảo sát Azota / Onluyen.vn", type: "Khác", owner: "teacher", available: false, checked: false, source: "sample" },
    ],
    studentMaterials: [
      "SGK Toán 12 Tập 1 (Kết nối tri thức)",
      "Vở ghi chuyên đề ôn thi",
      "Thước kẻ, bút màu",
      "Máy tính Casio fx-580VNX hoặc fx-880BTG",
      "Điện thoại hoặc thiết bị có Internet",
    ],
  },
];
