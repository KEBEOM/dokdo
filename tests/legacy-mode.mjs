// 예전 그림 경로(HD-2D 카드·옛 건물·평평한 계단)를 검사하는 파일이 맨 먼저 불러요: 게임을 ?old 로 연 것처럼(v2 맵 에셋 끔).
// v2 경로는 tests/v2-layout.test.mjs · tests/v2.test.mjs 가 검사해요.
globalThis.location ||= { search: '?old' };
