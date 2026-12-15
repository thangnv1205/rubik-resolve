import { useState } from 'react';
import { FACES, type CubeState } from '../cube/cube';
import { COLOR_NAMES } from '../cube/validate';
import { COLORS } from './CubeRenderer';

// Vị trí các mặt trên lưới 4x3 của sơ đồ trải phẳng
const LAYOUT: Record<string, [number, number]> = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
const FACE_LABEL: Record<string, string> = { U: 'Trên', L: 'Trái', F: 'Trước', R: 'Phải', B: 'Sau', D: 'Dưới' };

interface Props {
  value: CubeState;
  onChange: (s: CubeState) => void;
}

export function NetEditor({ value, onChange }: Props) {
  const [brush, setBrush] = useState('U');
  const counts = Object.fromEntries(FACES.map((f) => [f, [...value].filter((c) => c === f).length]));

  const paint = (i: number) => {
    if (i % 9 === 4) return; // tâm cố định
    const a = value.split('');
    a[i] = brush;
    onChange(a.join(''));
  };

  return (
    <div className="net-editor">
      <div className="palette">
        {FACES.map((f) => (
          <button
            key={f}
            className={`swatch ${brush === f ? 'active' : ''} ${counts[f] !== 9 ? 'warn' : ''}`}
            style={{ background: COLORS[f] }}
            onClick={() => setBrush(f)}
            title={`${COLOR_NAMES[f]} (${counts[f]}/9)`}
          >
            <span>{counts[f]}</span>
          </button>
        ))}
      </div>
      <div className="net">
        {FACES.map((f, fi) => {
          const [gx, gy] = LAYOUT[f];
          return (
            <div key={f} className="net-face" style={{ gridColumn: gx + 1, gridRow: gy + 1 }} title={FACE_LABEL[f]}>
              {Array.from({ length: 9 }, (_, k) => {
                const i = fi * 9 + k;
                return (
                  <button
                    key={k}
                    className={`cell ${k === 4 ? 'center' : ''}`}
                    style={{ background: COLORS[value[i]] ?? COLORS['.'] }}
                    onClick={() => paint(i)}
                    onPointerEnter={(e) => e.buttons === 1 && paint(i)}
                    aria-label={`${FACE_LABEL[f]} ô ${k + 1}`}
                  />
                );
              })}
              <span className="face-label">{FACE_LABEL[f]}</span>
            </div>
          );
        })}
      </div>
      <p className="muted small">
        Cầm khối với tâm <b>trắng ở trên</b>, tâm <b>xanh lá ở trước</b>. Chọn màu rồi chạm vào ô để tô. Mặt Sau/Trái/Phải: nhìn
        thẳng vào mặt đó, giữ tâm trắng ở trên. Mặt Trên: nhìn từ trên xuống, mặt trước ở phía dưới. Mặt Dưới: lật khối
        lên để nhìn đáy, mặt trước ở phía trên.
      </p>
    </div>
  );
}
