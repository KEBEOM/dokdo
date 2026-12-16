// v3.00: 기존 판의 공부 수첩 자료(공부 8쪽·확인 문제·지명 사전·자료 출처)를 v1.5 실행판이 읽는 JSON으로 내보내요.
//   node scripts/tide/export-learning.mjs  → dist/tide/data/learning.json
// 출처 주소(url)는 게임 화면에 링크로 쓰지 않고, 제목·발행처 글자만 보여 줘요(바깥 링크 없음).
import fs from 'node:fs';
import { STUDY_PAGES } from '../../dist/study.js';
import { CONCEPTS, QUESTIONS, SOURCES } from '../../dist/learning.js';
import { PLACES, KB_SOURCES, KB_NOTE } from '../../dist/knowledge.js';
const src = r => typeof r === 'number' ? SOURCES[r] : typeof r === 'string' ? SOURCES.find(s => s.url === r) : r;
const title = r => { const s = src(r); return s ? s.title : null; };
const out = {
  pages: STUDY_PAGES.map(p => ({ id: p.id, icon: p.icon, title: p.title, points: p.points, timeline: p.timeline || null, concepts: p.concepts, sources: [...new Set(p.sources.map(title).filter(Boolean))] })),
  concepts: CONCEPTS.map(c => ({ id: c.id, title: c.title, standard: c.standard })),
  questions: QUESTIONS.map(q => ({ id: q.id, concept: q.concept, prompt: q.prompt, options: q.options, answer: q.answer, explanation: q.explanation, source: title(q.source) })),
  places: Object.entries(PLACES).map(([name, p]) => ({ name, where: p.where, origin: p.origin })),
  kbSources: KB_SOURCES, kbNote: KB_NOTE
};
const bad = JSON.stringify(out).match(/https?:\/\//g);
if (bad) throw new Error('바깥 주소가 남았어요: ' + bad.length);
fs.writeFileSync(new URL('../../dist/tide/data/learning.json', import.meta.url), JSON.stringify(out));
console.log('learning.json', out.pages.length, '쪽 ·', out.questions.length, '문제 ·', out.places.length, '지명');
