import type { CubeState } from '../cube/cube';
import { CubeRenderer } from './CubeRenderer';

let shared: CubeRenderer | null = null;
const cache = new Map<string, string>();

/** Ảnh 3D tĩnh của một trạng thái, dùng chung một ngữ cảnh WebGL. */
export function cubeSnapshot(state: CubeState, size = 160): string {
  const k = `${size}:${state}`;
  const hit = cache.get(k);
  if (hit) return hit;
  if (!shared) {
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;left:-9999px;top:0;width:160px;height:160px';
    document.body.appendChild(div);
    shared = new CubeRenderer(div, { still: true });
  }
  const url = shared.snapshot(state, size * 2, size * 2);
  cache.set(k, url);
  return url;
}
