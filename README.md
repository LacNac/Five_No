
# Checklist Sẵn Sàng Giáo Án

Web app MVP giúp giáo viên rà soát nhanh việc chuẩn bị trước giờ lên lớp. Ứng dụng chỉ hỗ trợ tự kiểm tra, không đánh giá thay chuyên môn giáo viên; dữ liệu mẫu và checklist được xử lý ngay trong trình duyệt, không có backend hay đăng nhập.

Đề xuất mô hình kinh doanh và kế hoạch truyền thông 30 ngày nằm trong [docs/ke-hoach-kinh-doanh-va-ra-mat.md](./docs/ke-hoach-kinh-doanh-va-ra-mat.md). Giá, ngân sách và mục tiêu trong kế hoạch là giả thuyết để thử nghiệm, không phải kết quả đã xác minh.

## Cấu trúc

```text
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── components/
    │   ├── LessonSwitcher.jsx
    │   ├── MaterialChecklist.jsx
    │   ├── OutlineSections.jsx
    │   └── TeachingTimeEstimate.jsx
    ├── data/
    │   └── sampleLessons.ts
    └── utils/
        └── readLessonOutline.js
```

## Các bước xây dựng

1. **Khung và dữ liệu mẫu:** `src/data/sampleLessons.ts` có ba giáo án: Ngữ văn lớp 8 (45 phút dự kiến, 52 phút dự đoán), Toán lớp 5 (2 tiết, 70 phút) và Toán lớp 12 (4 tiết, 180 phút).
2. **Chức năng:** Tổng quan là nơi duy nhất có danh sách giáo án; giáo viên có thể tìm theo tên, xóa bài hoặc dùng **Tải giáo án lên** để thêm tệp DOCX/PDF (tối đa 10MB). Trang rà soát có thể chuyển đổi ba giáo án mẫu, xem dự đoán thời gian theo từng tiết, thêm/xóa học liệu thủ công, tick checklist theo từng bài và mở lại tệp giáo án đã gửi. **Tải thêm file** vẫn đính kèm tệp vào giáo án hiện có.
3. **Giao diện:** Bố cục responsive cho máy tính và điện thoại; trạng thái học liệu dùng cả màu sắc, biểu tượng và nhãn chữ.

## Chạy trên máy

Cần Node.js 18 trở lên.

```bash
npm install
npm run dev
```

Build và xem thử bản production:

```bash
npm run build
npm run preview
```

## Deploy

Build command là `npm run build`, thư mục publish/output là `dist`.

- **Vercel:** Import repository, chọn preset Vite; đặt Build Command `npm run build` và Output Directory `dist`.
- **Netlify:** Import repository; đặt Build command `npm run build`, Publish directory `dist`.
- **Cloudflare Pages:** Tạo Pages project từ repository; Build command `npm run build`, Build output directory `dist`.

Không cần biến môi trường hay cấu hình backend. Dữ liệu có sẵn trong ứng dụng nên có thể triển khai như trang tĩnh.

## Giới hạn và chỉ số thử nghiệm

- Mốc **không quá 2 phút** áp dụng cho việc rà soát và tick học liệu trên một giáo án mẫu, không phải thời gian thẩm định toàn bộ giáo án.
- Ứng dụng không tự chấm giáo án, không khẳng định tuân thủ chương trình/quy định, không tự phân tích toàn bộ nội dung và không soạn/chỉnh sửa giáo án.
- Chỉ dùng dữ liệu giả lập hoặc dữ liệu người dùng được phép chia sẻ. Không nhập dữ liệu trường/học sinh nhạy cảm vào dịch vụ ngoài.
- Chỉ số thử nghiệm: tỷ lệ chuẩn bị đủ = số giáo án có tất cả học liệu được giảng viên tick đã chuẩn bị / số giáo án đưa vào thử nghiệm; đo thời gian checklist riêng. MVP không có analytics và không gửi trạng thái học liệu ra ngoài.

## Lưu checklist học liệu

Ứng dụng lưu trạng thái giảng viên đã chuẩn bị học liệu trong `localStorage` dưới key `checklist-hoc-lieu-da-chuan-bi-v1`. Giá trị là object có mã giáo án làm key và mảng trạng thái theo thứ tự học liệu. Các mục giáo viên thêm thủ công được lưu riêng theo mã giáo án dưới key `checklist-hoc-lieu-them-thu-cong-v1`.

```json
{
  "toan-6-phan-so-bang-nhau": [true, false, true],
  "ngu-van-8-chieu-dong-song": [true, false, false]
}
```

`true` nghĩa là giảng viên đã tick xác nhận tự chuẩn bị học liệu đó; giá trị này độc lập với trạng thái có/chưa có trong dữ liệu mẫu. Trạng thái được lập chỉ mục theo mã giáo án nên không bị áp dụng nhầm khi chuyển bài. Dữ liệu chỉ tồn tại trong trình duyệt và thiết bị đang sử dụng.

## Thêm tài liệu từ thiết bị

Nút **Tải thêm file** nhận nhiều tệp PDF, Word, PowerPoint và ảnh. Thông tin tên/loại tệp được lưu riêng theo giáo án trong `localStorage`; nội dung tệp được lưu trong IndexedDB của trình duyệt dưới cơ sở dữ liệu `checklist-hoc-lieu-local-files-v1`. Tệp không được tải lên máy chủ. Xóa dữ liệu trang web trong trình duyệt sẽ xóa các tệp và trạng thái đã lưu.

## Tải giáo án mới lên

Từ trang Tổng quan, nút **Tải giáo án lên** mở biểu mẫu nhận một tệp `.docx` hoặc `.pdf` có dung lượng tối đa 10MB. Môn học, lớp và tên bài là thông tin bắt buộc; tên bài được gợi ý từ tên tệp và có thể sửa. Thông tin giáo án được lưu trong `localStorage` dưới key `checklist-giao-an-da-tai-len-v1`; tệp gốc được lưu cục bộ trong IndexedDB `checklist-hoc-lieu-local-files-v1`. Không có dữ liệu nào được gửi lên máy chủ. Nút **Tải thêm file** trên một giáo án vẫn chỉ đính kèm học liệu vào giáo án đó.

Trong trang rà soát, số học liệu đã chuẩn bị được tính trực tiếp từ checklist; tình trạng “Mẫu: có/chưa có” vẫn phản ánh riêng dữ liệu mẫu. Giáo án Toán 12 mẫu có kèm tệp PDF gốc trong `public/documents/` để giáo viên mở lại bằng nút **Xem tài liệu đã gửi**. Với giáo án do giáo viên tải lên, nút này mở tệp được lưu cục bộ trong IndexedDB. Khi xóa một bài, metadata, checklist và tệp tải lên của bài đó được xóa cục bộ; giáo án mẫu bị ẩn khỏi danh sách trên thiết bị hiện tại.
