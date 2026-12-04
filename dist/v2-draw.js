// v2.00 물건·건물·명소·사람 그리기(v2 팩). 발 기준점 = 칸 아래쪽(발 y로 앞뒤를 정해요).
// 식생: 울릉도 = 활엽수·소나무·동백·바람나무, 독도 = 나무를 심지 않아요(풀·섬기린초 노랑·해국 보라·갯까치수염 흰꽃·바위).
// 이름 있는 바위 명소: 팩의 ‘이름 없는 바위 디자인’을 모양으로 골라 이름 붙이지 않아요 — 명소 순서대로 돌려 쓰고, 안내에 ‘양식화’라고 적어요.
import { v2Draw, v2DrawPart, v2Building, v2Person, v2Ready, V2_ASSETS as A } from './v2.js';

const T = 32;
const hash = (x, y, s = 0) => { let v = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + s * 2246822519, 3266489917) >>> 0; v ^= v >>> 13; v = Math.imul(v, 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const pick = (list, x, y, s) => list[Math.floor(hash(x, y, s) * list.length)];
export const NAMED_ROCKS = ['숫돌바위', '한반도바위', '독립문바위', '촛대바위', '삼형제굴바위', '가제바위 전망대', '보찰바위', '코끼리바위', '군함바위', '지네바위'];
const rockForm = name => `sea-rocks-rock-form-${String(NAMED_ROCKS.indexOf(name) % 10 + 1).padStart(2, '0')}`;
const VIEW_PROP = { '독도전망대': 'coastal-props-telescope', '해돋이 보는 곳': 'coastal-props-deck', '해넘이 보는 곳': 'coastal-props-deck', '천장굴 전망 바위': 'coastal-props-information-board', '천장굴': 'coastal-props-information-board', '물골 샘': 'coastal-props-information-board' };
// 이야기 속 사람(배우 이름·역할) → 팩의 8명
export function v2Who(n) {
  if (n.player) return null;
  const a = n.actor || '', nm = n.name || '';
  if (n.role && A[n.role]) return n.role; // 주민 자료에 정해 둔 역할(경비대원·안내원·어부·할머니)
  if (a === 'professor' || n.id === 'prof' || /박사|연구/.test(nm)) return 'professor';
  if (n.id === 'guide' || /안내|해설|나루|관리/.test(nm)) return 'guide';
  if (/경비|근무/.test(nm)) return 'guard';
  if (/child/.test(a)) return 'child';
  if (a === 'woman') return hash(n.homeX ?? n.x, n.homeY ?? n.y, 31) < .5 ? 'grandma' : 'guide';
  if (a === 'man') return hash(n.homeX ?? n.x, n.homeY ?? n.y, 32) < .55 ? 'fisher' : 'guard';
  if (n.id === 'history') return 'guide';
  return null;
}
export function v2Actor(ctx, n, env) {
  if (!v2Ready()) return true; // 다 불러오기 전에는 아무것도(예전 그림과 섞이지 않게)
  const { map, time, state, motion } = env, dok = map.def?.island !== '울릉도';
  const bx = Math.round((n.drawX ?? n.x) * T + 16), by = Math.round((n.drawY ?? n.y) * T + 28);
  if (n.building) return n.building.v2 ? v2Building(ctx, n.building, time) : true;
  if (map.kind === 'room' && n.scenery) return furniture(ctx, n, map);
  if (n.scenery) switch (n.scenery) {
    case 'tree': return v2Draw(ctx, dok ? pick(['plants-moss-boulder', 'plants-boulder', 'plants-moss-rock'], n.x, n.y, 1) : pick(['plants-broadleaf-tree', 'plants-broadleaf-tree', 'plants-pine', 'plants-camellia', 'plants-wind-tree'], n.x, n.y, 1), bx, by + 4);
    case 'flower': return v2Draw(ctx, pick(dok ? ['plants-flowers-yellow', 'plants-flowers-yellow', 'plants-flowers-purple', 'plants-flowers-white', 'plants-grass'] : ['plants-flowers-white', 'plants-flowers-purple', 'plants-flowers-yellow', 'plants-grass'], n.x, n.y, 2), bx, by + 4);
    case 'rock': return v2Draw(ctx, pick(['plants-stone-small', 'plants-moss-rock'], n.x, n.y, 3), bx, by + 4);
    case 'crag': return v2Draw(ctx, 'plants-boulder', (n.x + (n.w || 1) / 2) * T, (n.y + (n.h || 1)) * T);
    case 'tetrapods': return v2Draw(ctx, 'plants-stone-small', bx, by + 4);
    case 'planter': return v2Draw(ctx, 'plants-shrub-small', bx, by + 4);
    case 'barrier': case 'fence': case 'rail': { const w = n.w || 1; for (let i = 0; i < w; i += 2) v2Draw(ctx, 'coastal-props-rail', (n.x + i) * T + (w - i >= 2 ? 32 : 16), n.y * T + 32); return true; }
    case 'railv': return v2DrawPart(ctx, 'cliff-rail-horizontal', 27, 8, 10, 22, n.x * T + 11, n.y * T + 8); // v2.02 세로 난간: 깊이 난간 모듈을 칸마다 쌓으면 계단처럼 겹쳐 보여서, 가로 난간의 기둥 하나씩
    case 'boat': return v2Draw(ctx, pick(['boat-fishing-blue', 'boat-fishing-red'], n.x, n.y, 4), bx, (n.y + 2) * T);
    case 'ferry': return v2Draw(ctx, 'boat-ferry', n.x * T + 16, (n.y + 5) * T);
    case 'beacon': return v2Draw(ctx, 'boat-buoy', bx, by + 4);
    case 'monument': return v2Draw(ctx, 'coastal-props-information-board', bx, by + 4);
    default: return true; // 팩에 없는 옛 장식은 그리지 않아요(그림체가 섞이지 않게)
  }
  if (n.kind === 'landmark') {
    if (map.buildings.some(b => b.name === n.name) ) return true; // 등대·주민숙소는 건물로
    if (n.name === '행남 등대') return v2Draw(ctx, 'coastal-props-information-board', bx, by + 4);
    if (NAMED_ROCKS.includes(n.name)) { const r = n.rock, cx = r ? (r[0] + r[2] + 1) / 2 * T : bx, bottom = r ? (r[3] + 1) * T : by + 4; return v2Draw(ctx, rockForm(n.name), cx, bottom); }
    return v2Draw(ctx, VIEW_PROP[n.name] || 'coastal-props-information-board', bx, by + 4);
  }
  if (n.kind === 'sign' || n.kind === 'board') return v2Draw(ctx, 'coastal-props-information-board', bx, by + 4);
  if (n.kind === 'observe') return v2Draw(ctx, 'coastal-props-telescope', bx, by + 4);
  if (n.kind === 'trash') return v2Draw(ctx, 'coastal-props-bin', bx, by + 4);
  if (n.kind === 'stone') return v2Draw(ctx, 'plants-stone-small', bx, by + 4);
  if (n.kind === 'box') return v2Draw(ctx, 'interior-props-box', bx, by + 4);
  if (n.player) {
    const id = state.avatar === 'boy' ? 'explorer-boy' : 'explorer-girl', v = env.playerAt || n;
    return v2Person(ctx, id, env.seen(state.dir), motion.walking, time, Math.round(v.x * T + 16), Math.round(v.y * T + 28));
  }
  const who = v2Who(n);
  if (who) return v2Person(ctx, who, env.seen(n.dir || 'down'), !!n.walking, time, bx, by, hash(n.homeX ?? n.x, n.homeY ?? n.y, 5) * 400);
  return false; // 독도몬(야생·전설·친구)은 예전 도감 그림 그대로
}
// 방 안 가구 → 실내 소품(두 칸짜리 가구는 줄의 왼쪽 끝에서 한 번)
const ROOM_PROP = { shelf: ['interior-props-bookshelf', 'interior-props-shelf-small'], counter: ['interior-props-counter', 'interior-props-drawer-cabinet'], table: ['interior-props-dining-table', 'interior-props-round-table'],
  sofa: ['interior-props-sofa', 'interior-props-chair-green'], desk: ['interior-props-desk', 'interior-props-workbench'], bed: [null, 'interior-props-bed'], plant: [null, 'interior-props-plant-pot'], crates: [null, 'interior-props-box'],
  trophy: [null, 'interior-props-display-cabinet'], post: [null, 'interior-props-notice-stand'], window: [null, 'interior-props-window'], pc: ['interior-props-computer-desk', 'interior-props-computer-desk'], tank: [null, 'interior-props-aquarium'], telescope: [null, 'interior-props-telescope'],
  board: [null, 'interior-props-notice-stand'], lectern: [null, 'interior-props-lectern'], chest: [null, 'interior-props-box'], frame: [null, 'interior-props-frame'], futon: [null, 'interior-props-bed'] };
function furniture(ctx, n, map) {
  const pair = ROOM_PROP[n.scenery]; if (!pair) return true;
  const same = (x, y) => map.decor.some(d => d.kind === n.scenery && d.x === x && d.y === y);
  if (same(n.x - 1, n.y) && pair[0] && !same(n.x - 2, n.y)) return true;           // 두 칸 가구의 오른쪽 칸
  if (same(n.x, n.y - 1) && n.scenery !== 'window') return true;                         // 세로로 이어진 가구는 아래 칸에서 한 번
  let by = n.y; while (same(n.x, by + 1) && n.scenery !== 'window') by++;
  const wide = pair[0] && same(n.x + 1, n.y); let id = wide ? pair[0] : pair[1] || pair[0];
  if (wide && n.scenery === 'desk' && /\/lab\//.test(map.id || '')) id = 'interior-props-computer-desk'; // 연구소 책상은 컴퓨터 책상
  if (n.scenery === 'window') return v2Draw(ctx, id, n.x * T + 16, n.y * T + 8); // 창문은 벽면(두 칸) 가운데쯤
  return v2Draw(ctx, id, wide ? (n.x + 1) * T : n.x * T + 16, (by + 1) * T - 2);
}
export const v2Disclaimer = name => NAMED_ROCKS.includes(name) ? ['(그림의 바위는 모양을 본뜬 것이 아니라 양식화한 바위예요. 실제 모습은 사진 도감에서 확인해요.)'] : [];
