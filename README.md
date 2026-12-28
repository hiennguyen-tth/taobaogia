# Làm báo giá, phiếu thu rồi in A4 hoặc lưu PDF

https://taobaogia.pages.dev/

Lập báo giá, phiếu thu và giấy đề nghị thanh toán ngay trong trình duyệt. Không cần đăng ký, dữ liệu chỉ lưu trên máy người dùng. Giấy tờ lập ở đây không thay thế hoá đơn điện tử.

## Cấu trúc
- `js/so-thanh-chu.js`: đọc số thành chữ. Quy ước đọc ghi ở đầu file.
- `js/tinh-tien.js`: đọc số người dùng gõ, tính tiền bằng BigInt, quy tắc làm tròn ghi ở đầu file.
- `js/chung-tu.js`: mẫu dữ liệu, đánh số, kiểm tra file nhập vào.
- `js/ve-to.js`, `css/to-giay.css`: tờ A4, ba kiểu trình bày, định dạng khi in.
- `js/app.js`, `css/trang.css`: giao diện.

Không có bước build. Mở `index.html` là chạy.

## Kiểm thử
```
node --test tests/*.test.js
python3 tests/e2e.py [thư mục lưu ảnh]   # cần playwright, google-chrome, poppler-utils
```

## Giấy phép
Mã nguồn: MIT. Font Bitter và IBM Plex Sans: SIL OFL 1.1, xem `fonts/`.
