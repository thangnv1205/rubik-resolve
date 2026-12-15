export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'tip'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'moves'; moves: string[] }
  | { type: 'algs'; ids: string[] }
  | { type: 'demo'; label: string; setup: string; alg: string };

export interface Lesson {
  id: string;
  title: string;
  goal: string;
  blocks: Block[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'roadmap',
    title: '0. Lộ trình xuống dưới 15 giây',
    goal: 'Hiểu phương pháp CFOP và kế hoạch luyện tập',
    blocks: [
      {
        type: 'p',
        text: 'App dạy phương pháp CFOP (Fridrich) — phương pháp mà gần như mọi người giải dưới 15 giây đều dùng. Nó có 4 phần: Cross (dấu cộng) → F2L (2 tầng đầu) → OLL (định hướng tầng cuối) → PLL (hoán vị tầng cuối).',
      },
      {
        type: 'p',
        text: 'Điểm hay: bạn có thể bắt đầu với bản rút gọn "4-look" chỉ cần 16 thuật toán, rồi nâng cấp dần mà không phải học lại từ đầu.',
      },
      { type: 'h', text: 'Các giai đoạn' },
      {
        type: 'list',
        items: [
          'Giai đoạn 1 (1–2 tuần): ký hiệu, Cross, F2L cơ bản, OLL 2-look (10 thuật toán), PLL 2-look (6 thuật toán). Mục tiêu: dưới 60 giây.',
          'Giai đoạn 2 (2–6 tuần): F2L trực giác — hiểu thay vì học thuộc; Cross ≤ 8 bước, lên kế hoạch hết trong 15 giây quan sát. Mục tiêu: dưới 30 giây.',
          'Giai đoạn 3 (1–3 tháng): PLL đầy đủ 21 thuật toán, kỹ thuật ngón tay (finger tricks), F2L không xoay khối. Mục tiêu: dưới 20 giây.',
          'Giai đoạn 4 (3–6+ tháng): lookahead (nhìn trước cặp tiếp theo khi đang chèn), OLL đầy đủ 57 thuật toán, giải chậm có chủ đích. Mục tiêu: dưới 15 giây.',
        ],
      },
      {
        type: 'tip',
        text: 'Dưới 15 giây là mục tiêu thực tế nhưng cần luyện đều — thường vài tháng, mỗi ngày 20–40 phút. Thời gian F2L chiếm khoảng một nửa thời gian giải, nên đó là nơi tiến bộ nhiều nhất.',
      },
      { type: 'h', text: 'Cách dùng app' },
      {
        type: 'list',
        items: [
          'Tab "Giải": nhập khối của bạn (tô màu hoặc gõ xáo trộn) → app giải từng bước theo đúng CFOP, kèm giải thích và hoạt ảnh 3D.',
          'Tab "Thuật toán": thư viện F2L (46), OLL 2-look (10), PLL (21), OLL đầy đủ (57) có hình nhận dạng, đánh dấu những cái đã thuộc.',
          'Tab "Luyện tập": đồng hồ bấm giờ kiểu thi đấu, xáo trộn chuẩn, thống kê ao5/ao12. Bấm "Xem lời giải" để so sánh với cách giải của app.',
        ],
      },
    ],
  },
  {
    id: 'notation',
    title: '1. Ký hiệu xoay',
    goal: 'Đọc được mọi thuật toán',
    blocks: [
      {
        type: 'p',
        text: 'Mỗi chữ cái là một mặt: R (phải), L (trái), U (trên), D (dưới), F (trước), B (sau). Chữ đứng một mình = xoay mặt đó 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó. Dấu phẩy (\') = ngược chiều. Số 2 = xoay 180°.',
      },
      { type: 'moves', moves: ['R', "R'", 'R2', 'U', "U'", 'F', "F'", 'L', "L'", 'D', 'B'] },
      { type: 'h', text: 'Bước tầng giữa, bước rộng, xoay khối' },
      {
        type: 'p',
        text: 'M = tầng giữa giữa L và R (cùng chiều L). Chữ thường (r, f, u...) = xoay 2 tầng cùng lúc. x, y, z = xoay cả khối (x theo R, y theo U, z theo F).',
      },
      { type: 'moves', moves: ['M', "M'", 'r', 'f', 'x', 'y', "y'", 'z2'] },
      {
        type: 'tip',
        text: 'Trong app, khi giải bạn cầm tâm VÀNG ở trên, TRẮNG ở dưới. Mọi thuật toán F2L/OLL/PLL đều viết cho hướng cầm này.',
      },
      { type: 'h', text: 'Hai "nhát" cơ bản cần thuộc như phản xạ' },
      { type: 'demo', label: "Sexy move: R U R' U'", setup: '', alg: "R U R' U'" },
      { type: 'demo', label: "Sledgehammer: R' F R F'", setup: '', alg: "R' F R F'" },
    ],
  },
  {
    id: 'cross',
    title: '2. Cross — dấu cộng trắng',
    goal: 'Làm cross ở mặt dưới trong ≤ 8 bước',
    blocks: [
      {
        type: 'p',
        text: 'Mục tiêu: 4 cạnh trắng nằm ở mặt dưới, màu còn lại của mỗi cạnh khớp với tâm bên cạnh. Làm cross ngay ở mặt dưới (không làm ở trên rồi lật) để khỏi mất thời gian và nhìn được F2L sớm.',
      },
      {
        type: 'list',
        items: [
          'Trong 15 giây quan sát (inspection): tìm 4 cạnh trắng, lên kế hoạch ít nhất 2–3 cạnh đầu, tốt nhất là cả cross.',
          'Mọi cross đều giải được trong tối đa 8 bước. Nếu bạn đang dùng 12+ bước — hãy xem lời giải tối ưu ở tab "Giải".',
          'Đặt cạnh đúng vị trí TƯƠNG ĐỐI với nhau trước, rồi xoay D một lần để khớp tất cả.',
          'Cạnh ở tầng giữa: chỉ cần 1 bước (vd R hoặc F\'). Cạnh ở tầng trên trắng hướng lên: U để căn rồi F2/R2.',
        ],
      },
      { type: 'demo', label: 'Ví dụ: cạnh trắng ở tầng giữa — chỉ cần 1 bước', setup: "F'", alg: 'F' },
      { type: 'demo', label: 'Ví dụ: cạnh trắng ở tầng trên, trắng hướng lên', setup: "F2 U'", alg: 'U F2' },
      {
        type: 'tip',
        text: 'Luyện tập: ở tab Luyện tập, bấm "Xem lời giải" sau mỗi lần giải và so cross của bạn với cross tối ưu của app. Sau vài trăm lần bạn sẽ tự thấy cross ngắn.',
      },
    ],
  },
  {
    id: 'f2l',
    title: '3. F2L — hai tầng đầu',
    goal: 'Ghép góc + cạnh thành cặp rồi chèn cùng lúc',
    blocks: [
      {
        type: 'p',
        text: 'Thay vì làm từng góc rồi từng cạnh như cách giải người mới, F2L ghép 1 góc trắng với cạnh tầng giữa tương ứng thành một "cặp", rồi chèn cả cặp vào ô của nó. 4 cặp = xong 2 tầng.',
      },
      { type: 'h', text: 'Bốn trường hợp chèn cơ bản (học trước tiên)' },
      { type: 'algs', ids: ['F2L-1', 'F2L-2', 'F2L-3', 'F2L-4'] },
      {
        type: 'p',
        text: 'Mọi trường hợp khác chỉ là: (1) tách/đưa hai miếng ra tầng trên, (2) di chuyển để chúng thành một trong 4 trường hợp trên, (3) chèn. Hãy xem hoạt ảnh và để ý cách góc và cạnh "gặp nhau".',
      },
      { type: 'h', text: 'Các trường hợp thường gặp' },
      { type: 'algs', ids: ['F2L-5', 'F2L-6', 'F2L-7', 'F2L-8', 'F2L-10', 'F2L-13', 'F2L-15', 'F2L-16', 'F2L-17', 'F2L-18'] },
      {
        type: 'list',
        items: [
          'Hạn chế xoay cả khối (y) — với ô phía sau, dùng tay trái hoặc chèn bằng L/B, hoặc xoay U để đưa cặp ra phía trước.',
          'Giải chậm mà không dừng: tốc độ đều và liên tục nhanh hơn nhanh-dừng-nhanh. Đây là chìa khoá xuống dưới 15 giây (lookahead).',
          'Khi đang chèn cặp này, mắt đã tìm 2 miếng của cặp tiếp theo.',
        ],
      },
      { type: 'tip', text: 'Toàn bộ 41+ trường hợp có trong tab "Thuật toán" → F2L. Bạn không cần học thuộc hết — hiểu nguyên lý là đủ để xuống dưới 20 giây.' },
    ],
  },
  {
    id: 'oll2',
    title: '4. OLL 2-look — mặt trên vàng hết',
    goal: '10 thuật toán: 3 cho cạnh + 7 cho góc',
    blocks: [
      { type: 'p', text: 'Bước 1: làm 4 cạnh vàng hướng lên (tạo dấu cộng vàng). Nhìn mặt trên: chấm, chữ L, hoặc đường thẳng.' },
      { type: 'algs', ids: ['EO-I', 'EO-L', 'EO-dot'] },
      { type: 'p', text: 'Bước 2: làm 4 góc vàng hướng lên. Đếm số góc đã vàng ở trên (0, 1 hoặc 2) rồi nhìn hướng của màu vàng ở các mặt bên.' },
      { type: 'algs', ids: ['OCLL-sune', 'OCLL-antisune', 'OCLL-H', 'OCLL-Pi', 'OCLL-U', 'OCLL-T', 'OCLL-L'] },
      { type: 'tip', text: 'Sune và Antisune là quan trọng nhất — học chúng trước. Thực ra có thể giải mọi trường hợp góc chỉ bằng Sune lặp lại, nhưng sẽ chậm.' },
    ],
  },
  {
    id: 'pll2',
    title: '5. PLL 2-look — hoàn thành khối',
    goal: '6 thuật toán: 2 cho góc + 4 cho cạnh',
    blocks: [
      {
        type: 'p',
        text: 'Bước 1: đưa 4 góc về đúng chỗ. Nhìn các mặt bên tìm "đèn pha" (hai góc cùng màu ở một mặt). Có đèn → T-perm (đặt đèn bên trái). Không có đèn nào → Y-perm.',
      },
      { type: 'algs', ids: ['PLL-T', 'PLL-Y'] },
      { type: 'p', text: 'Bước 2: đưa 4 cạnh về đúng chỗ. Nếu một mặt đã hoàn chỉnh → Ua/Ub (đặt mặt hoàn chỉnh ra sau). Không có → H hoặc Z.' },
      { type: 'algs', ids: ['PLL-Ua', 'PLL-Ub', 'PLL-H', 'PLL-Z'] },
      { type: 'tip', text: 'Đến đây bạn đã giải được hoàn chỉnh bằng CFOP 4-look! Thời gian dưới 1 phút là hoàn toàn trong tầm tay.' },
    ],
  },
  {
    id: 'pllfull',
    title: '6. PLL đầy đủ (21 thuật toán)',
    goal: 'Tầng cuối PLL trong 1 lần nhìn',
    blocks: [
      {
        type: 'p',
        text: 'Đây là nâng cấp hiệu quả nhất sau khi thạo 4-look: tiết kiệm ~1,5–2 giây mỗi lần giải. Thứ tự học gợi ý: T, Y (đã biết) → Ua, Ub, H, Z (đã biết) → Ja, Jb → Aa, Ab → Ra, Rb, F → V, Na, Nb → E → Ga, Gb, Gc, Gd.',
      },
      {
        type: 'algs',
        ids: ['PLL-Ja', 'PLL-Jb', 'PLL-Aa', 'PLL-Ab', 'PLL-Ra', 'PLL-Rb', 'PLL-F', 'PLL-V', 'PLL-Na', 'PLL-Nb', 'PLL-E', 'PLL-Ga', 'PLL-Gb', 'PLL-Gc', 'PLL-Gd'],
      },
      { type: 'tip', text: 'Trong tab "Giải", chọn chế độ "PLL đầy đủ" để app giải tầng cuối bằng 1 thuật toán.' },
    ],
  },
  {
    id: 'ollfull',
    title: '7. OLL đầy đủ (57 thuật toán)',
    goal: 'Tầng cuối chỉ còn 2 lần nhìn: 1 OLL + 1 PLL',
    blocks: [
      {
        type: 'p',
        text: 'Với OLL đầy đủ, mặt vàng xong chỉ bằng 1 thuật toán thay vì 2 — tiết kiệm thêm ~1–1,5 giây. Không cần học hết một lúc: mỗi tuần 5–8 cái, trong lúc chưa thuộc thì vẫn dùng 2-look.',
      },
      {
        type: 'list',
        items: [
          'Nhận dạng: nhìn mặt trên trước — có bao nhiêu cạnh vàng (0 = Chấm, 2 thẳng hàng, 2 chữ L, 4 = Dấu cộng) — rồi nhìn hình các góc.',
          'Thứ tự học gợi ý: Dấu cộng (đã biết 7) → Chữ T, P, C, Vuông, Tia chớp (ngắn, dễ) → Cá, Mã, W, Tia chớp lớn → Chữ I, L nhỏ, Khó → Chấm (để cuối).',
          'Trong tab "Giải", chọn "CFOP đầy đủ" để xem app giải tầng cuối bằng 1 OLL + 1 PLL.',
        ],
      },
      { type: 'h', text: 'Ngắn và dễ — học trước' },
      { type: 'algs', ids: ['OLL-33', 'OLL-45', 'OLL-44', 'OLL-43', 'OLL-37', 'OLL-5', 'OLL-6', 'OLL-7', 'OLL-8', 'OLL-28', 'OLL-57', 'OLL-51', 'OLL-46', 'OLL-31', 'OLL-32'] },
      { type: 'h', text: 'Tiếp theo' },
      { type: 'algs', ids: ['OLL-9', 'OLL-10', 'OLL-35', 'OLL-13', 'OLL-14', 'OLL-15', 'OLL-16', 'OLL-34', 'OLL-36', 'OLL-38', 'OLL-39', 'OLL-40', 'OLL-11', 'OLL-12'] },
      { type: 'h', text: 'Chữ I, L nhỏ, Khó' },
      { type: 'algs', ids: ['OLL-52', 'OLL-55', 'OLL-56', 'OLL-47', 'OLL-48', 'OLL-49', 'OLL-50', 'OLL-53', 'OLL-54', 'OLL-29', 'OLL-30', 'OLL-41', 'OLL-42'] },
      { type: 'h', text: 'Chấm — học cuối cùng' },
      { type: 'algs', ids: ['OLL-1', 'OLL-2', 'OLL-3', 'OLL-4', 'OLL-17', 'OLL-18', 'OLL-19', 'OLL-20'] },
      { type: 'tip', text: '7 OLL dấu cộng (21–27) chính là phần góc của 2-look bạn đã biết. Cả 57 thuật toán đều có trong tab "Thuật toán" → OLL (57), đánh dấu "Đã thuộc" để theo dõi tiến độ.' },
    ],
  },
  {
    id: 'speed',
    title: '8. Luyện tốc độ: từ 20s xuống 15s',
    goal: 'Thói quen của người giải nhanh',
    blocks: [
      {
        type: 'list',
        items: [
          'Finger tricks: U bằng ngón trỏ phải, U\' bằng ngón trỏ trái; R/R\' bằng cổ tay; hạn chế đổi tay cầm (regrip).',
          'Giải chậm có chủ đích (slow solve): giải ở 50% tốc độ, cấm dừng. Tập nhìn trước cặp F2L tiếp theo.',
          'Lên kế hoạch cross + cặp F2L đầu tiên trong 15 giây quan sát.',
          'Theo dõi ao5 / ao12 trong tab Luyện tập; trung bình quan trọng hơn kỷ lục đơn.',
          'Khối tốt: dùng khối có nam châm (magnetic), bôi trơn vừa phải.',
          'Sau khi thạo PLL đầy đủ: học OLL đầy đủ (57) dần dần, bắt đầu từ các OLL có dấu cộng vàng (đã có trong 2-look).',
        ],
      },
      { type: 'tip', text: 'Ngân sách thời gian cho 15s: Cross ~2s · F2L ~8s · OLL ~2s · PLL ~2s · nhận dạng/AUF ~1s.' },
    ],
  },
];
