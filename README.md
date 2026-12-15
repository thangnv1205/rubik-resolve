# Rubik 3×3 — Học & Giải CFOP

**Dùng ngay:** https://thangnv1205.github.io/rubik-resolve/ (cài được lên màn hình chính, chạy offline)

Web app (PWA, chạy trên điện thoại và máy tính) dạy và giải Rubik 3×3 bằng phương pháp **CFOP**
— phương pháp dùng bởi hầu hết người giải dưới 15 giây.

## Tính năng
- **Học**: 9 bài từ ký hiệu → Cross → F2L → OLL/PLL 2-look → PLL đầy đủ → OLL đầy đủ → luyện tốc độ, có hoạt ảnh 3D.
- **Giải**: nhập khối (chuỗi xáo trộn hoặc tô màu khối thật) → lời giải CFOP từng giai đoạn kèm giải thích,
  sơ đồ nhận dạng OLL/PLL, phát lại 3D (←/→/Space). 3 cấp: 4-look (16 thuật toán), OLL 2-look + PLL đầy đủ (31),
  CFOP đầy đủ (OLL 57 + PLL 21).
- **Thuật toán**: thư viện F2L (46) / OLL 2-look (10) / PLL (21) / OLL đầy đủ (57) có hình nhận dạng, đánh dấu đã thuộc.
- **Luyện tập**: đồng hồ kiểu WCA (giữ Space/chạm, 15s quan sát, +2/DNF), ao5/ao12, xem lời giải của mỗi lần xáo.

## Chạy
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # kiểm chứng thuật toán (phủ đủ 216 trạng thái OLL, mọi PLL/F2L) + giải 900 khối ngẫu nhiên
npm run build      # bản tĩnh trong dist/ — push lên main sẽ tự test, build và deploy GitHub Pages
npm run gen:f2l    # tìm thuật toán cho trường hợp F2L chưa được phủ (hiện: không còn)
F2L_OPTIMIZE=1 npm run gen:f2l  # tìm lời giải F2L ngắn hơn bộ hiện có -> scripts/f2l-optimal.txt
```

## Kiến trúc
- `src/cube/` — mô hình 54 ô; hoán vị mọi bước xoay được sinh từ hình học 3D (không có bảng gõ tay).
- `src/solver/cfop.ts` — Cross tối ưu (bảng khoảng cách BFS đầy đủ), F2L tham lam thử mọi
  (xoay/không xoay × AUF × thuật toán), tầng cuối bằng mô phỏng (không cần nhận dạng thủ công).
- `src/solver/algs.ts` — bộ thuật toán; `algs.test.ts` chứng minh mỗi thuật toán đúng và phủ đủ trường hợp.
- `src/ui/` — React + Three.js.

Trung bình lời giải: ~70 bước (4-look), ~61 bước (PLL đầy đủ), ~57 bước (CFOP đầy đủ); <1 lần xoay khối mỗi lần giải.

F2L được lập kế hoạch trên mọi thứ tự ghép cặp (giữ 2 cách chèn tốt nhất mỗi cặp), dùng 46 thuật toán chuẩn
+ 58 thuật toán ngắn nhất do máy tìm (`F2L_OPTIMIZE=1 npm run gen:f2l`). Bộ giải chạy trong Web Worker.
