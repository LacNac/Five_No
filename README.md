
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
    └── data/
        └── lessons.json
```

## Các bước xây dựng

1. **Khung và dữ liệu mẫu:** `src/data/lessons.json` có hai giáo án giả lập: Toán lớp 6 (45 phút, học liệu sẵn có) và Ngữ văn lớp 8 (50 phút, có học liệu chưa có trong dữ liệu mẫu).
2. **Chức năng:** Tổng quan hiển thị các giáo án đã gửi rà soát; nút **Tải giáo án lên** tạo một giáo án mới từ tệp DOCX/PDF (tối đa 10MB), còn **Tải thêm file** đính kèm học liệu cho giáo án đã có. **Xem tài liệu** mở danh sách học liệu. Tại trang rà soát có thể xem các đề mục mẫu, thêm học liệu từ thiết bị và tick từng học liệu sau khi đã chuẩn bị.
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

Ứng dụng lưu trạng thái giảng viên đã chuẩn bị học liệu trong `localStorage` dưới key `checklist-hoc-lieu-da-chuan-bi-v1`. Giá trị là object có mã giáo án làm key và mảng trạng thái theo thứ tự học liệu, ví dụ:

```json
{
  "toan-6-phan-so-bang-nhau": [true, false, true],
  "ngu-van-8-chieu-dong-song": [true, false, false]
}
```

`true` nghĩa là giảng viên đã tick xác nhận tự chuẩn bị học liệu đó; giá trị này độc lập với trạng thái có/chưa có trong dữ liệu mẫu. Trạng thái được lập chỉ mục theo mã giáo án nên không bị áp dụng nhầm khi chuyển bài. Dữ liệu chỉ tồn tại trong trình duyệt và thiết bị đang sử dụng.

## Thêm tài liệu từ thiết bị

Nút **Thêm tài liệu** nhận nhiều tệp PDF, Word, PowerPoint và ảnh. Thông tin tên/loại tệp được lưu riêng theo giáo án trong `localStorage`; nội dung tệp được lưu trong IndexedDB của trình duyệt dưới cơ sở dữ liệu `checklist-hoc-lieu-local-files-v1`. Tệp không được tải lên máy chủ. Xóa dữ liệu trang web trong trình duyệt sẽ xóa các tệp và trạng thái đã lưu.

## Tải giáo án mới lên

Từ trang Tổng quan, nút **Tải giáo án lên** mở biểu mẫu nhận một tệp `.docx` hoặc `.pdf` có dung lượng tối đa 10MB. Môn học, lớp và tên bài là thông tin bắt buộc; tên bài được gợi ý từ tên tệp và có thể sửa. Thông tin giáo án được lưu trong `localStorage` dưới key `checklist-giao-an-da-tai-len-v1`; tệp gốc được lưu cục bộ trong IndexedDB `checklist-hoc-lieu-local-files-v1`. Không có dữ liệu nào được gửi lên máy chủ. Nút **Tải thêm file** trên một giáo án vẫn chỉ đính kèm học liệu vào giáo án đó.
