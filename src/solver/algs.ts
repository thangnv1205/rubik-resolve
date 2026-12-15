/**
 * Bộ thuật toán CFOP. Mọi thuật toán viết cho hướng cầm chuẩn khi giải:
 * tâm vàng ở trên (U), tâm trắng ở dưới (D); F2L luôn chèn vào ô phải-trước (FR).
 *
 * Bộ giải không "nhận dạng" trường hợp bằng tay: nó thử (xoay U trước) + từng thuật toán
 * và kiểm tra kết quả bằng mô phỏng, nên chỉ cần mỗi thuật toán đúng là đủ —
 * và điều đó được kiểm chứng trong algs.test.ts.
 */

import { F2L_OPTIMAL } from './f2l-optimal';

export interface Alg {
  id: string;
  name: string;
  alg: string;
  /** Gợi ý nhận dạng / mẹo cho người học. */
  hint?: string;
  /** Thuật toán phụ, chỉ bộ giải dùng — không hiển thị trong thư viện. */
  hidden?: boolean;
}

// ---------------- F2L (ô FR) ----------------


const F2L_STANDARD: Alg[] = [
  // Chèn cơ bản
  { id: 'F2L-1', name: 'Chèn cơ bản 1', alg: "U R U' R'", hint: 'Cặp đã ghép, cạnh nằm ở mặt U phía sau góc. Kéo góc ra, đưa cặp xuống.' },
  { id: 'F2L-2', name: 'Chèn cơ bản 2', alg: "U' F' U F", hint: 'Bản đối xứng của 1, dùng tay trái (hoặc y\' U\' R\' U R).' },
  { id: 'F2L-3', name: 'Chèn cơ bản 3', alg: "F' U' F", hint: 'Cặp ghép sẵn phía trái — chèn thẳng.' },
  { id: 'F2L-4', name: 'Chèn cơ bản 4', alg: "R U R'", hint: 'Cặp ghép sẵn phía phải — chèn thẳng. Trường hợp đẹp nhất.' },
  // Góc trên, màu trắng nhìn ra cạnh bên, hai miếng tách nhau
  { id: 'F2L-5', name: 'Tách — ghép rồi chèn', alg: "U' R U R' U2 R U' R'", hint: 'Giấu cạnh rồi đưa góc vào ghép thành cặp, sau đó chèn.' },
  { id: 'F2L-6', name: 'Tách — ghép rồi chèn (trái)', alg: "U F' U' F U2 F' U F" },
  { id: 'F2L-7', name: 'Tách — U2 ghép', alg: "U' R U2 R' U2 R U' R'" },
  { id: 'F2L-8', name: 'Tách — U2 ghép (trái)', alg: "U F' U2 F U2 F' U F" },
  { id: 'F2L-9', name: 'Tách — đổi tay', alg: "U' R U' R' U F' U' F" },
  { id: 'F2L-10', name: 'Tách — ghép trên cao', alg: "U' R U R' U R U R'" },
  { id: 'F2L-11', name: 'Tách — đổi tay 2', alg: "U' R U2 R' U F' U' F" },
  { id: 'F2L-12', name: 'Tách — U2 chèn lại', alg: "R U' R' U R U' R' U2 R U' R'" },
  { id: 'F2L-13', name: 'Tách — ghép trên cao (trái)', alg: "U F' U F U' F' U' F" },
  { id: 'F2L-14', name: 'Tách — chèn từ sau', alg: "U' R U' R' U R U R'" },
  // Góc trên, màu trắng hướng lên
  { id: 'F2L-15', name: 'Trắng lên — cạnh bên phải', alg: "R U2 R' U' R U R'" },
  { id: 'F2L-16', name: 'Trắng lên — cạnh bên trái', alg: "F' U2 F U F' U' F" },
  { id: 'F2L-17', name: 'Trắng lên — U R U2', alg: "U R U2 R' U R U' R'" },
  { id: 'F2L-18', name: 'Trắng lên — U\' F\' U2', alg: "U' F' U2 F U' F' U F" },
  { id: 'F2L-19', name: 'Trắng lên — U2', alg: "U2 R U R' U R U' R'" },
  { id: 'F2L-20', name: 'Trắng lên — U2 (trái)', alg: "U2 F' U' F U' F' U F" },
  { id: 'F2L-21', name: 'Trắng lên — sledge', alg: "U R U2 R2 F R F'" },
  { id: 'F2L-22', name: 'Trắng lên — sledge (trái)', alg: "U' F' U2 F2 R' F' R" },
  { id: 'F2L-23', name: 'Trắng lên — ghép cạnh trong', alg: "R U R' U2 R U' R' U R U' R'" },
  { id: 'F2L-24', name: 'Trắng lên — ghép cạnh trong (trái)', alg: "F' U' F U2 F' U F U' F' U F" },
  // Một miếng đã nằm trong ô FR, miếng kia ở tầng trên
  { id: 'F2L-25', name: 'Góc trong ô — trắng dưới, cạnh trên', alg: "U R U' R' U' F' U F", hint: 'Góc đã đúng, chỉ cần đưa cạnh vào: dùng hai nhát chèn liên tiếp.' },
  { id: 'F2L-26', name: 'Góc trong ô — trắng dưới, cạnh trên (2)', alg: "U' F' U F U R U' R'" },
  { id: 'F2L-27', name: 'Góc trong ô — trắng nhìn phải', alg: "R U' R' U R U' R'" },
  { id: 'F2L-28', name: 'Góc trong ô — trắng nhìn trước', alg: "F' U F U' F' U F" },
  { id: 'F2L-29', name: 'Góc trong ô — trắng nhìn phải (2)', alg: "R U R' U' R U R'" },
  { id: 'F2L-30', name: 'Góc trong ô — trắng nhìn trước (2)', alg: "F' U' F U F' U' F" },
  { id: 'F2L-31', name: 'Cạnh trong ô — góc trắng lên', alg: "R U2 R' U R U R'", hint: 'Cạnh đã ở ô, góc trắng hướng lên trên.' },
  { id: 'F2L-32', name: 'Cạnh trong ô — kéo cặp lên', alg: "F' U2 F R U R'" },
  { id: 'F2L-33', name: 'Cạnh trong ô — kéo cặp lên (2)', alg: "F' U' F U R U' R'" },
  { id: 'F2L-34', name: 'Cạnh trong ô — chèn lại', alg: "R U' R' U2 R U' R'" },
  { id: 'F2L-35', name: 'Cạnh lật trong ô', alg: "R U R' F R' F' R", hint: 'Cạnh nằm trong ô nhưng bị lật.' },
  { id: 'F2L-36', name: 'Cạnh lật trong ô (2)', alg: "R' F R F' U' F' U' F" },
  { id: 'F2L-42', name: 'Cạnh trong ô — R2', alg: "U2 R2 U2 R' U' R U' R2" },
  { id: 'F2L-43', name: 'Cạnh trong ô — R2 (2)', alg: "R2 U R2 U R2 U2 R2" },
  { id: 'F2L-44', name: 'Cạnh trong ô — R2 (3)', alg: "R U2 R U R' U R U2 R2" },
  { id: 'F2L-45', name: 'Cạnh trong ô — F (1)', alg: "R U F R U R' U' F' R'" },
  { id: 'F2L-46', name: 'Cạnh trong ô — F (2)', alg: "R F U R U' R' F' U' R'" },
  // Cả hai miếng trong ô nhưng sai
  { id: 'F2L-37', name: 'Trong ô — cạnh lật', alg: "R2 U2 F R2 F' U2 R' U R'", hint: 'Cả hai miếng đã ở đúng ô nhưng cạnh bị lật.' },
  { id: 'F2L-38', name: 'Trong ô — góc xoay (trắng phải)', alg: "R U' R' U' R U R' U2 R U' R'" },
  { id: 'F2L-39', name: 'Trong ô — góc xoay (trắng trước)', alg: "R U' R' U F' U2 F U2 F' U F" },
  { id: 'F2L-40', name: 'Trong ô — xoay + lật', alg: "R U R' U' R U2 R' U' R U R'" },
  { id: 'F2L-41', name: 'Trong ô — xoay + lật (2)', alg: "R U2 R' U R U2 R' U F' U' F" },
];

export const F2L: Alg[] = [
  ...F2L_STANDARD,
  ...F2L_OPTIMAL.map((alg, i) => ({ id: `F2L-opt${i + 1}`, name: 'Cách ngắn nhất (máy tìm)', alg, hidden: true })),
];

// ---------------- OLL 2-look ----------------

export const OLL_EDGES: Alg[] = [
  { id: 'EO-I', name: 'Đường thẳng', alg: "F R U R' U' F'", hint: 'Hai cạnh vàng thẳng hàng — đặt nằm ngang (trái–phải).' },
  { id: 'EO-L', name: 'Chữ L', alg: "F U R U' R' F'", hint: 'Hai cạnh vàng tạo chữ L — đặt chữ L ở sau-trái (cạnh sau + cạnh trái vàng).' },
  { id: 'EO-L2', name: 'Chữ L (cách 2)', alg: "f R U R' U' f'", hint: 'Chữ L đặt ở trước-phải.', hidden: true },
  { id: 'EO-dot', name: 'Chấm', alg: "F R U R' U' F' f R U R' U' f'", hint: 'Không có cạnh vàng nào — làm "đường thẳng" rồi "chữ L".' },
];

export const OLL_CORNERS: Alg[] = [
  { id: 'OCLL-sune', name: 'Sune', alg: "R U R' U R U2 R'", hint: 'Đúng 1 góc vàng lên trên (cá) — đặt góc đó ở trước-trái, góc trước-phải có vàng nhìn ra trước.' },
  { id: 'OCLL-antisune', name: 'Antisune', alg: "R U2 R' U' R U' R'", hint: 'Đúng 1 góc vàng lên — đặt góc đó ở sau-phải, góc trước-trái vàng nhìn ra trước.' },
  { id: 'OCLL-H', name: 'H (Double Sune)', alg: "R U R' U R U' R' U R U2 R'", hint: 'Không góc nào vàng lên, hai cặp "đèn" đối nhau — đặt đèn ở hai bên trái/phải.' },
  { id: 'OCLL-Pi', name: 'Pi', alg: "R U2 R2 U' R2 U' R2 U2 R", hint: 'Không góc nào vàng lên; hai góc bên trái cùng nhìn sang trái (đèn) — đặt đèn ở bên trái.' },
  { id: 'OCLL-U', name: 'Đèn pha (U)', alg: "R2 D R' U2 R D' R' U2 R'", hint: 'Hai góc vàng ở phía sau; hai góc trước có vàng cùng nhìn ra trước (đèn pha) — đặt đèn ra phía trước.' },
  { id: 'OCLL-T', name: 'Chữ T', alg: "r U R' U' r' F R F'", hint: 'Hai góc vàng ở bên phải; hai góc bên trái có vàng nhìn ra trước và ra sau.' },
  { id: 'OCLL-L', name: 'Nơ (L)', alg: "F' r U R' U' r' F R", hint: 'Hai góc vàng chéo nhau — đặt chúng ở sau-phải và trước-trái, góc trước-phải có vàng nhìn ra trước.' },
];

// ---------------- PLL ----------------

export const PLL_CORNERS: Alg[] = [
  { id: 'PLL-T', name: 'T-perm (đổi 2 góc kề)', alg: "R U R' U' R' F R2 U' R' U' R U R' F'", hint: 'Có "đèn pha" (2 góc cùng màu ở một mặt) — đặt đèn ra bên trái.' },
  { id: 'PLL-Y', name: 'Y-perm (đổi 2 góc chéo)', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", hint: 'Không có đèn pha ở mặt nào — đổi chéo.' },
];

export const PLL_EDGES: Alg[] = [
  { id: 'PLL-Ua', name: 'Ua-perm', alg: "R U' R U R U R U' R' U' R2", hint: 'Một mặt đã hoàn chỉnh — đặt mặt đó ra sau; 3 cạnh còn lại xoay ngược chiều kim đồng hồ.' },
  { id: 'PLL-Ub', name: 'Ub-perm', alg: "R2 U R U R' U' R' U' R' U R'", hint: 'Một mặt hoàn chỉnh ra sau; 3 cạnh xoay theo chiều kim đồng hồ.' },
  { id: 'PLL-H', name: 'H-perm', alg: 'M2 U M2 U2 M2 U M2', hint: 'Đổi chéo cả hai cặp cạnh đối diện.' },
  { id: 'PLL-Z', name: 'Z-perm', alg: "M' U M2 U M2 U M' U2 M2", hint: 'Đổi hai cặp cạnh kề nhau.' },
];

export const PLL_FULL: Alg[] = [
  { id: 'PLL-Aa', name: 'Aa-perm', alg: "x R' U R' D2 R U' R' D2 R2 x'" },
  { id: 'PLL-Ab', name: 'Ab-perm', alg: "x R2 D2 R U R' D2 R U' R x'" },
  { id: 'PLL-E', name: 'E-perm', alg: "x' R U' R' D R U R' D' R U R' D R U' R' D' x" },
  { id: 'PLL-F', name: 'F-perm', alg: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R" },
  { id: 'PLL-Ga', name: 'Ga-perm', alg: "R2 U R' U R' U' R U' R2 U' D R' U R D'" },
  { id: 'PLL-Gb', name: 'Gb-perm', alg: "R' U' R U D' R2 U R' U R U' R U' R2 D" },
  { id: 'PLL-Gc', name: 'Gc-perm', alg: "R2 U' R U' R U R' U R2 U D' R U' R' D" },
  { id: 'PLL-Gd', name: 'Gd-perm', alg: "R U R' U' D R2 U' R U' R' U R' U R2 D'" },
  { id: 'PLL-H', name: 'H-perm', alg: 'M2 U M2 U2 M2 U M2' },
  { id: 'PLL-Ja', name: 'Ja-perm', alg: "R' U L' U2 R U' R' U2 R L" },
  { id: 'PLL-Jb', name: 'Jb-perm', alg: "R U R' F' R U R' U' R' F R2 U' R'" },
  { id: 'PLL-Na', name: 'Na-perm', alg: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'" },
  { id: 'PLL-Nb', name: 'Nb-perm', alg: "R' U R U' R' F' U' F R U R' F R' F' R U' R" },
  { id: 'PLL-Ra', name: 'Ra-perm', alg: "R U' R' U' R U R D R' U' R D' R' U2 R'" },
  { id: 'PLL-Rb', name: 'Rb-perm', alg: "R2 F R U R U' R' F' R U2 R' U2 R" },
  { id: 'PLL-T', name: 'T-perm', alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { id: 'PLL-Ua', name: 'Ua-perm', alg: "R U' R U R U R U' R' U' R2" },
  { id: 'PLL-Ub', name: 'Ub-perm', alg: "R2 U R U R' U' R' U' R' U R'" },
  { id: 'PLL-V', name: 'V-perm', alg: "R' U R' U' y R' F' R2 U' R' U R' F R F" },
  { id: 'PLL-Y', name: 'Y-perm', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { id: 'PLL-Z', name: 'Z-perm', alg: "M' U M2 U M2 U M' U2 M2" },
];

// ---------------- OLL đầy đủ (57) ----------------

const oll = (n: number, group: string, alg: string, hint?: string): Alg => ({ id: `OLL-${n}`, name: `OLL ${n} · ${group}`, alg, hint });

export const OLL_FULL: Alg[] = [
  // Chấm (không cạnh nào vàng)
  oll(1, 'Chấm', "R U2 R2 F R F' U2 R' F R F'"),
  oll(2, 'Chấm', "F R U R' U' F' f R U R' U' f'"),
  oll(3, 'Chấm', "f R U R' U' f' U' F R U R' U' F'"),
  oll(4, 'Chấm', "f R U R' U' f' U F R U R' U' F'"),
  oll(17, 'Chấm', "R U R' U R' F R F' U2 R' F R F'"),
  oll(18, 'Chấm', "r U R' U R U2 r2 U' R U' R' U2 r"),
  oll(19, 'Chấm', "r' R U R U R' U' M' R' F R F'"),
  oll(20, 'Chấm', "r U R' U' M2 U R U' R' U' M'"),
  // Hình vuông
  oll(5, 'Vuông', "l' U2 L U L' U l"),
  oll(6, 'Vuông', "r U2 R' U' R U' r'"),
  // Tia chớp nhỏ
  oll(7, 'Tia chớp', "r U R' U R U2 r'"),
  oll(8, 'Tia chớp', "l' U' L U' L' U2 l"),
  oll(11, 'Tia chớp', "r U R' U R' F R F' R U2 r'"),
  oll(12, 'Tia chớp', "M' R' U' R U' R' U2 R U' R r'"),
  // Cá
  oll(9, 'Cá', "R U R' U' R' F R2 U R' U' F'"),
  oll(10, 'Cá', "R U R' U R' F R F' R U2 R'"),
  oll(35, 'Cá', "R U2 R2 F R F' R U2 R'"),
  oll(37, 'Cá', "F R' F' R U R U' R'"),
  // Mã (knight)
  oll(13, 'Mã', "F U R U' R2 F' R U R U' R'"),
  oll(14, 'Mã', "R' F R U R' F' R F U' F'"),
  oll(15, 'Mã', "l' U' l L' U' L U l' U l"),
  oll(16, 'Mã', "r U r' R U R' U' r U' r'"),
  // Dấu cộng (OCLL — đã có trong 2-look)
  oll(21, 'Dấu cộng (H)', "R U2 R' U' R U R' U' R U' R'"),
  oll(22, 'Dấu cộng (Pi)', "R U2 R2 U' R2 U' R2 U2 R"),
  oll(23, 'Dấu cộng (đèn pha)', "R2 D' R U2 R' D R U2 R"),
  oll(24, 'Dấu cộng (T)', "r U R' U' r' F R F'"),
  oll(25, 'Dấu cộng (nơ)', "F' r U R' U' r' F R"),
  oll(26, 'Dấu cộng (Antisune)', "R U2 R' U' R U' R'"),
  oll(27, 'Dấu cộng (Sune)', "R U R' U R U2 R'"),
  // Góc đã đúng
  oll(28, 'Góc đã đúng', "r U R' U' r' R U R U' R'"),
  oll(57, 'Góc đã đúng (H)', "R U R' U' M' U R U' r'"),
  // Khó (awkward)
  oll(29, 'Khó', "R U R' U' R U' R' F' U' F R U R'"),
  oll(30, 'Khó', "F R' F R2 U' R' U' R U R' F2"),
  oll(41, 'Khó', "R U R' U R U2 R' F R U R' U' F'"),
  oll(42, 'Khó', "R' U' R U' R' U2 R F R U R' U' F'"),
  // Chữ P
  oll(31, 'Chữ P', "R' U' F U R U' R' F' R"),
  oll(32, 'Chữ P', "L U F' U' L' U L F L'"),
  oll(43, 'Chữ P', "F' U' L' U L F"),
  oll(44, 'Chữ P', "F U R U' R' F'"),
  // Chữ T
  oll(33, 'Chữ T', "R U R' U' R' F R F'"),
  oll(45, 'Chữ T', "F R U R' U' F'"),
  // Chữ C
  oll(34, 'Chữ C', "R U R2 U' R' F R U R U' F'"),
  oll(46, 'Chữ C', "R' U' R' F R F' U R"),
  // Chữ W
  oll(36, 'Chữ W', "L' U' L U' L' U L U L F' L' F"),
  oll(38, 'Chữ W', "R U R' U R U' R' U' R' F R F'"),
  // Tia chớp lớn
  oll(39, 'Tia chớp lớn', "L F' L' U' L U F U' L'"),
  oll(40, 'Tia chớp lớn', "R' F R U R' U' F' U R"),
  // Chữ L nhỏ
  oll(47, 'Chữ L nhỏ', "R' U' R' F R F' R' F R F' U R"),
  oll(48, 'Chữ L nhỏ', "F R U R' U' R U R' U' F'"),
  oll(49, 'Chữ L nhỏ', "r U' r2 U r2 U r2 U' r"),
  oll(50, 'Chữ L nhỏ', "r' U r2 U' r2 U' r2 U r'"),
  oll(53, 'Chữ L nhỏ', "l' U2 L U L' U' L U L' U l"),
  oll(54, 'Chữ L nhỏ', "r U2 R' U' R U R' U' R U' r'"),
  // Chữ I
  oll(51, 'Chữ I', "F U R U' R' U R U' R' F'"),
  oll(52, 'Chữ I', "R U R' U R U' B U' B' R'"),
  oll(55, 'Chữ I', "R' F R U R U' R2 F' R2 U' R' U R U R'"),
  oll(56, 'Chữ I', "r' U' r U' R' U R U' R' U R r' U r"),
].sort((a, b) => +a.id.slice(4) - +b.id.slice(4));
