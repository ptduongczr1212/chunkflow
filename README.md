# ChunkFlow

Web app cá nhân (local-first) để lưu trữ **chunk / collocation** tiếng Anh giao tiếp hàng ngày và luyện **nói thành tiếng (Active Speaking Recall)** trực tiếp từ tình huống tiếng Việt.

## Tính năng chính
- **Luyện nói trực tiếp:** Hiện câu tình huống tiếng Việt → bạn tự nói tiếng Anh ra ngoài (không cần gõ) → lật xem câu mẫu tiếng Anh có highlight cụm chunk → nghe phát âm chuẩn / chậm (`0.75x`) → tự chấm mức độ trôi chảy (SRS).
- **Kho Chunk gọn gàng:** Tìm kiếm tức thì, lọc theo chủ đề & trạng thái ôn tập, thêm/sửa/xóa kèm hoàn tác.
- **Dữ liệu riêng tư 100%:** Lưu trên trình duyệt (`localStorage`) + xuất/nhập file `.json` để sao lưu hoặc chuyển máy.
- **Sẵn sàng deploy tĩnh miễn phí lên GitHub Pages** (chỉ cần gõ link trên Chrome là vào, không bao giờ phải chạy `cmd`).

## Cách deploy miễn phí lên GitHub Pages (chỉ làm 1 lần)

1. Tạo một repository mới trên GitHub (ví dụ `chunkflow`, chọn Public).
2. Trong thư mục dự án, chạy:
   ```bash
   git init
   git add .
   git commit -m "feat: initial ChunkFlow app"
   git branch -M main
   git remote add origin https://github.com/<TEN-GITHUB-CUA-BAN>/chunkflow.git
   git push -u origin main
   ```
3. Vào repo trên GitHub → **Settings** → **Pages** → mục **Source** chọn **GitHub Actions**.
4. Chờ ~1 phút để GitHub Actions tự build xong → link của bạn sẽ là:
   `https://<TEN-GITHUB-CUA-BAN>.github.io/chunkflow/`

Lưu link đó lên thanh Bookmark Chrome (hoặc bấm biểu tượng **Install App** trên thanh địa chỉ Chrome để ghim ra màn hình chính).

## Chạy local hoặc build file đơn offline

```bash
npm install
npm run dev          # Chạy dev server
npm test             # Chạy unit tests
npm run build        # Build bản tĩnh (thư mục dist/)
npm run build:single # Build gộp 1 file HTML duy nhất (dist-single/index.html)
```
