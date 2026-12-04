# KHAI BÁO CÔNG CỤ, THƯ VIỆN VÀ TÀI NGUYÊN BÊN THỨ BA (THIRD_PARTY)

Tài liệu này liệt kê đầy đủ các công cụ, thư viện mã nguồn mở, dịch vụ AI, nền tảng triển khai và tài nguyên mẫu được sử dụng trong kho mã nguồn **Lessonova**.

## 1. Thư viện mã nguồn mở trong dự án (`package.json`)

| Tên thư viện | Phiên bản (`package.json`) | Loại | Mục đích sử dụng | Giấy phép / Liên kết |
|---|---|---|---|---|
| **React** (`react`, `react-dom`) | `^18.3.1` | Thư viện UI | Xây dựng giao diện và quản lý state ứng dụng | MIT License · https://react.dev |
| **Vite** (`vite`, `@vitejs/plugin-react`) | `^6.0.5` / `^4.3.4` | Build tool | Môi trường phát triển và đóng gói sản phẩm Frontend | MIT License · https://vite.dev |
| **Tailwind CSS** (`tailwindcss`, `@tailwindcss/vite`) | `^4.0.0` | CSS Framework | Hỗ trợ styling giao diện | MIT License · https://tailwindcss.com |
| **Lucide React** (`lucide-react`) | `^0.469.0` | Bộ icon | Hiển thị icon trên toàn bộ ứng dụng | ISC License · https://lucide.dev |
| **docx-preview** | `^0.4.1` | Thư viện xem tài liệu | Render trực tiếp nội dung tệp `.docx` trên trình duyệt | Apache-2.0 License · https://www.npmjs.com/package/docx-preview |
| **mammoth** | `^1.13.0` | Thư viện xử lý DOCX | Dự phòng xem và trích xuất văn bản từ tệp `.docx` | BSD-2-Clause License · https://www.npmjs.com/package/mammoth |
| **pdfjs-dist** | `^4.10.38` | Thư viện xử lý PDF | Đọc và trích xuất văn bản từ tệp `.pdf` trên trình duyệt | Apache-2.0 License · https://mozilla.github.io/pdf.js/ |

## 2. Dịch vụ AI và API bên thứ ba

| Công cụ / Dịch vụ | Loại | Mục đích sử dụng | Lưu ý triển khai & bảo mật |
|---|---|---|---|
| **Google Gemini API** (`gemini-3.5-flash-lite` / `gemini-3.8-flash`) | Công cụ AI (LLM) | Tùy chọn tóm tắt nhanh mục tiêu, đề mục, học liệu và thời lượng các hoạt động từ tệp giáo án tải lên | Gọi qua Vercel Serverless Function (`api/analyze-lesson.js`) sử dụng biến môi trường `GEMINI_API_KEY`; luồng cốt lõi của ứng dụng vẫn hoạt động độc lập không cần AI. Không dùng AI để đánh giá chuyên môn hay kết luận mức độ tuân thủ chương trình. |

## 3. Công cụ thiết kế, hỗ trợ và hạ tầng triển khai

| Công cụ / Nền tảng | Loại | Mục đích sử dụng | Liên kết |
|---|---|---|---|
| **Vercel** | Nền tảng Hosting & Serverless | Triển khai bản web demo (`https://five-no.vercel.app/`), cấu hình SPA rewrite (`vercel.json`) và chạy endpoint `/api/analyze-lesson` | https://vercel.com |
| **Figma** | Công cụ thiết kế UI/UX | Thiết kế wireframe, mockup và hệ thống giao diện (UI/UX) cho ứng dụng Lessonova | https://www.figma.com |
| **Canva** | Công cụ thiết kế | Thiết kế và căn chỉnh bộ slide trình bày dự án | https://www.canva.com |
| **Gemini / ChatGPT** | Công cụ AI hỗ trợ | Hỗ trợ rà soát mô hình, cấu trúc nội dung trình bày (đội ngũ tự kiểm chứng 100%) | https://ai.google.dev |

## 4. Lưu trữ cục bộ & Dữ liệu mẫu

- **Lưu trữ trình duyệt (`localStorage` & `IndexedDB`):** Toàn bộ dữ liệu người dùng tải lên (tệp `.docx`/`.pdf`/ảnh trong `IndexedDB`, cùng metadata checklist, trạng thái xác nhận rà soát và lịch sử hoạt động trong `localStorage`) được lưu cục bộ trên thiết bị người dùng, không sử dụng cơ sở dữ liệu bên ngoài.
- **Dữ liệu giáo án mẫu (`src/data/sampleLessons.ts` & `public/samples/`):** Gồm 03 bộ giáo án giả lập/mẫu tự biên soạn phục vụ kiểm thử (`giao-an-vuot-gio.docx`, `giao-an-mau.docx`, `giao-an-toan-12.pdf`), không chứa tài liệu riêng tư của tổ chức hay thông tin cá nhân thực tế.
