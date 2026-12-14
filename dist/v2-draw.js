// v2.00 물건·건물·명소·사람 그리기(v2 팩). 발 기준점 = 칸 아래쪽(발 y로 앞뒤를 정해요).
// v2.06 울릉도 식생 = 보완팩(dokdo-claude) 활엽수·덤불·바위·노란 꽃·해국·풀 무더기(계절 4장).
// 식생: 울릉도 = 활엽수·소나무·동백·바람나무, 독도 = 나무를 심지 않아요(풀·섬기린초 노랑·해국 보라·갯까치수염 흰꽃·바위).
// 이름 있는 바위 명소: 팩의 ‘이름 없는 바위 디자인’을 모양으로 골라 이름 붙이지 않아요 — 명소 순서대로 돌려 쓰고, 안내에 ‘양식화’라고 적어요.
import { v2Draw, v2DrawPart, v2Building, v2Person, v2Ready, V2_ASSETS as A } from './v2.js';

const T = 32;
const hash = (x, y, s = 0) => { let v = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + s * 2246822519, 3266489917) >>> 0; v ^= v >>> 13; v = Math.imul(v, 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const pick = (list, x, y, s) => list[Math.floor(hash(x, y, s) * list.length)];
export const NAMED_ROCKS = ['숫돌바위', '한반도바위', '독립문바위', '촛대바위', '삼형제굴바위', '가제바위 전망대', '보찰바위', '코끼리바위', '군함바위', '지네바위'];
const rockForm = () => 'plants-crag'; // v6: 원화에 이름 있는 바위 그림이 없어 이름 없는 큰 바위(양식화)
const VIEW_PROP = { '독도전망대': 'coastal-props-telescope', '해돋이 보는 곳': 'coastal-props-telescope', '해넘이 보는 곳': 'coastal-props-telescope', '천장굴 전망 바위': 'coastal-props-information-board', '천장굴': 'coastal-props-information-board', '물골 샘': 'coastal-props-information-board' };
// v2.07 이야기 속 사람 → 도감판 32명 팩(art/motion-hd-v207)의 ID. 한글 역할·이름과 ID로 맞춰요(위에서부터 먼저 맞는 것).
//  대응이 분명하지 않은 사람(나루, 미소 아줌마, 역사 인물·‘~의 기억’, 지질 연구원 다온)은 예전 배정을 그대로 둬요 — 목록: PROJECT-NOTES v2.07.
const HD_RULES = [
  [n => n.actor === 'professor' || n.name === '김박사', 'professor'],
  [n => /등대\s*지기/.test(n.name), 'lighthouse'],                        // 등대 지기 한결 → 등대지기
  [n => /사진가/.test(n.name), 'photographer'],                            // 사진가 무진 → 사진가
  [n => /여행자|여행객/.test(n.name), 'tourist'],                           // 여행자 하늬 → 여행객
  [n => /낚시꾼|어부/.test(n.name) || n.role === 'fisher', 'fisher'],        // 낚시꾼 해람·도윤 아저씨(주민 자료 역할 fisher) → 어부
  [n => /할머니/.test(n.name), 'grandma'],                                  // 할머니·해녀 할머니 → 마을 할머니
  [n => /경비대원/.test(n.name) || n.role === 'guard', 'guard'],             // 독도경비대원 → 안전요원(ID guard)
  [n => /관리사무소|해설/.test(n.name) || n.role === 'guide', 'guide'],      // 독도관리사무소 직원 → 섬 해설사(ID guide)
  [n => /(해양|기록) ?(생물 )?연구원|연구원 하윤|연구 안내원/.test(n.name), 'researcher'], // 해양 생물 연구원 물빛·기록 연구원 세움·연구원 하윤·연구 안내원 → 해양 연구원
  [n => /^(남자아이|여자아이|꼬마|그림 그리는 아이)/.test(n.name), 'child'],  // 마을 아이들 → 마을 어린이
];
export function v2Who(n) {
  if (n.player) return null;
  const a = n.actor || '', nm = n.name || '';
  for (const [test, id] of HD_RULES) if (A[id] && test({ ...n, name: nm })) return id;
  // 대응이 분명하지 않은 사람: 예전(v2.06) 배정 그대로
  if (n.role && A[n.role]) return n.role;
  if (n.id === 'prof' || /박사|연구/.test(nm)) return 'professor';
  if (n.id === 'guide' || /안내|나루|관리/.test(nm)) return 'guide';
  if (/경비|근무/.test(nm)) return 'guard';
  if (/child/.test(a)) return 'child';
  if (a === 'woman') return hash(n.homeX ?? n.x, n.homeY ?? n.y, 31) < .5 ? 'grandma' : 'guide';
  if (a === 'man') return hash(n.homeX ?? n.x, n.homeY ?? n.y, 32) < .55 ? 'fisher' : 'guard';
  if (n.id === 'history') return 'guide';
  return null;
}
// v2.07 인물 시트에는 그림자가 없어서 발밑 그림자를 게임이 한 번만 그려요
function personShadow(ctx, x, y) { ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = '#1b2a1c'; ctx.beginPath(); ctx.ellipse(x, y - 1, 11, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
export function v2Actor(ctx, n, env) {
  if (!v2Ready()) return true; // 다 불러오기 전에는 아무것도(예전 그림과 섞이지 않게)
  const { map, time, state, motion } = env, dok = map.def?.island !== '울릉도';
  const bx = Math.round((n.drawX ?? n.x) * T + 16), by = Math.round((n.drawY ?? n.y) * T + 28);
  if (n.building) return n.building.v2 ? v2Building(ctx, n.building, time) : true;
  if (map.kind === 'room' && n.scenery) return furniture(ctx, n, map);
  if (n.scenery) switch (n.scenery) { // v6 확정 화풍: 울릉도 = 활엽수·덤불·노란 꽃, 독도 = 나무 없이 바위·낮은 해안 식생(해국·땅채송화 모티프 등)
    case 'tree': { // v2.05 숲(나무 칸이 이어진 곳)은 두 칸 간격으로 엇갈려 한 그루씩 — 수관이 겹치는 숲 가장자리(칸은 모두 막혀 있어요). 외딴 나무는 그대로
      if (dok) return v2Draw(ctx, pick(['plants-boulder', 'dokdo-shrub', 'coast-crevice'], n.x, n.y, 1), bx, by + 4);
      const tree = (x, y) => map.decor.some(d => d.kind === 'tree' && d.x === x && d.y === y), forest = tree(n.x - 1, n.y) || tree(n.x + 1, n.y) || tree(n.x, n.y - 1) || tree(n.x, n.y + 1);
      if (forest && !(n.y % 2 === 0 && (n.x + (n.y % 4 === 0 ? 0 : 1)) % 2 === 0)) return true;
      return v2Draw(ctx, 'ul-tree', bx + Math.round((hash(n.x, n.y, 9) - .5) * 10), by + 4 + (forest ? 16 : 0) + Math.round((hash(n.x, n.y, 8) - .5) * 8)); // v2.06 보완팩 활엽수(계절 4장)
    }
    case 'flower': return v2Draw(ctx, pick(dok ? ['coast-haeguk-a', 'coast-haeguk-b', 'coast-sedum', 'coast-succulent', 'coast-grass-a', 'coast-grass-b', 'coast-mugwort', 'coast-creeper'] : ['ul-flowers', 'ul-flowers', 'ul-aster', 'ul-grass-a', 'ul-grass-b', 'ul-clover', 'ul-sedum'], n.x, n.y, 2), bx, by + 4);
    case 'rock': return v2Draw(ctx, dok ? pick(['plants-stone-small', 'coast-crevice'], n.x, n.y, 3) : 'ul-boulder', bx, by + 4);
    case 'bed': return v2Draw(ctx, (n.x + n.y) % 3 === 0 ? 'ul-aster' : 'ul-flowers', bx, by + 2); // v2.07 집 앞 꽃밭(노란 꽃 사이사이 해국)
    case 'shrub': return v2Draw(ctx, 'ul-shrub', bx + Math.round((hash(n.x, n.y, 4) - .5) * 8), by + 4); // v2.06 울릉도 낮은 덤불(나무 무더기 둘레)
    case 'tuft': return v2Draw(ctx, pick(['ul-grass-a', 'ul-grass-b', 'ul-clover', 'ul-grass-a'], n.x, n.y, 6), bx + Math.round((hash(n.x, n.y, 7) - .5) * 12), by + 4);
    case 'crag': return v2Draw(ctx, 'plants-crag', (n.x + (n.w || 1) / 2) * T, (n.y + (n.h || 1)) * T);
    case 'tetrapods': return v2Draw(ctx, 'plants-stone-small', bx, by + 4);
    case 'planter': return v2Draw(ctx, dok ? 'dokdo-shrub' : 'ul-shrub', bx, by + 4);
    case 'barrier': case 'fence': case 'rail': { const w = n.w || 1, a = A['coastal-props-rail'], step = (a?.frame_size[0] || 32) - 4; for (let px = n.x * T; px < (n.x + w) * T - 4; px += step) v2Draw(ctx, 'coastal-props-rail', px + step / 2 + 2, n.y * T + 30); return true; }
    case 'railv': return v2Draw(ctx, 'rail-post', bx, by + 2);
    case 'monument': return v2Draw(ctx, 'equip-marker', bx, by + 4);
    default: return true; // 원화에 없는 것(배·부표 등)은 그리지 않아요(다른 그림체를 섞지 않게)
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
  if (n.kind === 'box') return v2Draw(ctx, 'coastal-props-box', bx, by + 4);
  if (n.player) {
    const id = state.avatar === 'boy' ? 'explorer-boy' : 'explorer-girl', v = env.playerAt || n;
    personShadow(ctx, v.x * T + 16, v.y * T + 28); return v2Person(ctx, id, env.seen(state.dir), motion.walking, time, v.x * T + 16, v.y * T + 28);
  }
  const who = v2Who(n);
  if (who) { const px = (n.drawX ?? n.x) * T + 16, py = (n.drawY ?? n.y) * T + 28; personShadow(ctx, px, py); return v2Person(ctx, who, env.seen(n.dir || 'down'), !!n.walking, time, px, py, hash(n.homeX ?? n.x, n.homeY ?? n.y, 5) * 400); }
  return false; // 독도몬(야생·전설·친구)은 예전 도감 그림 그대로
}
// 방 안 가구 → 실내 소품(두 칸짜리 가구는 줄의 왼쪽 끝에서 한 번)
const ROOM_PROP = { shelf: ['interior-props-bookshelf', 'interior-props-bookshelf'], counter: ['interior-props-counter', 'interior-props-sink'], table: ['interior-props-counter', 'interior-props-chair'],
  sofa: [null, 'interior-props-chair'], desk: ['interior-props-computer-desk', 'interior-props-microscope'], bed: [null, 'interior-props-bed'], plant: [null, 'interior-props-plant-pot'], crates: [null, 'coastal-props-box'],
  trophy: [null, 'interior-props-bookshelf'], post: [null, 'coastal-props-information-board'], window: [null, 'interior-props-window'], pc: ['interior-props-computer-desk', 'interior-props-computer-desk'], tank: [null, 'interior-props-fridge'], telescope: [null, 'coastal-props-telescope'],
  board: [null, 'coastal-props-information-board'], lectern: [null, 'interior-props-counter'], chest: [null, 'coastal-props-box'], futon: [null, 'interior-props-bed'] }; // v6 원화 19·08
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
