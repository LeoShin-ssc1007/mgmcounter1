import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTargetSnap,
  buildOverallLeaderboard,
  buildTargetLeaderboard,
  computeAttemptMetrics,
  countUniquePlayers,
  createGameRecord,
  formatAbsError,
  formatSignedDelta,
  getErrorRulerPercent,
  getNextAvailableTarget,
  getPlayerProgress,
  hasAttempted,
  normalizeName,
  shouldMaskDisplay,
  validatePlayerName,
} from './rules';

test('normalizeName trims whitespace, collapses inner spaces, and lowercases', () => {
  assert.equal(normalizeName('  Kim   MinSu  '), 'kim minsu');
  assert.equal(normalizeName('홍길동'), '홍길동');
  assert.equal(normalizeName('  홍   길동 '), '홍 길동');
});

test('validatePlayerName rejects empty and overly long names', () => {
  assert.equal(validatePlayerName('   ').valid, false);
  assert.ok(validatePlayerName('').error);

  const tooLong = '가'.repeat(17);
  assert.equal(validatePlayerName(tooLong).valid, false);
  assert.ok(validatePlayerName(tooLong).error);

  const valid = validatePlayerName('  박지민  ');
  assert.equal(valid.valid, true);
  assert.equal(valid.trimmed, '박지민');
  assert.equal(valid.normalized, '박지민');
});

test('computeAttemptMetrics computes exact, early, and late deltas accurately', () => {
  const exact = computeAttemptMetrics(7770, 7770);
  assert.equal(exact.errorMs, 0);
  assert.equal(exact.absErrorMs, 0);
  assert.equal(exact.formattedTime, '7.7700');
  assert.equal(exact.formattedDetailed, '7.7700');
  assert.equal(exact.formattedDelta, '0.0000초');
  assert.equal(exact.gradeKey, 'perfect');

  const subMs = computeAttemptMetrics(3009.44, 3000);
  assert.equal(subMs.elapsedMs, 3009.4);
  assert.equal(subMs.errorMs, 9.4);
  assert.equal(subMs.absErrorMs, 9.4);
  assert.equal(subMs.formattedTime, '3.0094');
  assert.equal(subMs.formattedDelta, '+0.0094초');
  assert.equal(subMs.directionText, '목표보다 느림');
  assert.equal(subMs.gradeKey, 'perfect');

  const early = computeAttemptMetrics(4910.3, 5000);
  assert.equal(early.errorMs, -89.7);
  assert.equal(early.absErrorMs, 89.7);
  assert.equal(early.formattedTime, '4.9103');
  assert.equal(early.formattedDelta, '-0.0897초');
  assert.equal(early.directionText, '목표보다 빠름');
  assert.equal(early.gradeKey, 'great');

  const late = computeAttemptMetrics(3240, 3000);
  assert.equal(late.errorMs, 240);
  assert.equal(late.absErrorMs, 240);
  assert.equal(late.formattedDelta, '+0.2400초');
  assert.equal(late.directionText, '목표보다 느림');
  assert.equal(late.gradeKey, 'good');

  const miss = computeAttemptMetrics(6100, 5000);
  assert.equal(miss.gradeKey, 'miss');
});

test('formatSignedDelta handles tiny near-zero rounding cleanly', () => {
  assert.equal(formatSignedDelta(0.02), '0.0000초');
  assert.equal(formatSignedDelta(-0.03), '0.0000초');
  assert.equal(formatSignedDelta(0.2), '+0.0002초');
  assert.equal(formatSignedDelta(-0.7), '-0.0007초');
  assert.equal(formatSignedDelta(40), '+0.0400초');
  assert.equal(formatSignedDelta(-150), '-0.1500초');
});

test('applyTargetSnap snaps 3.0001s through 3.0090s to 3.0000s only on 3s target', () => {
  assert.equal(applyTargetSnap(3000.1, 3000), 3000);
  assert.equal(applyTargetSnap(3004.7, 3000), 3000);
  assert.equal(applyTargetSnap(3009.0, 3000), 3000);
  assert.equal(applyTargetSnap(3009.1, 3000), 3009.1);
  assert.equal(applyTargetSnap(2999.9, 3000), 2999.9);
  assert.equal(applyTargetSnap(3000.0, 3000), 3000);

  // Other targets remain unsnapped
  assert.equal(applyTargetSnap(5004.2, 5000), 5004.2);
  assert.equal(applyTargetSnap(7775.5, 7770), 7775.5);

  const snapped = computeAttemptMetrics(3004.6, 3000);
  assert.equal(snapped.elapsedMs, 3000);
  assert.equal(snapped.errorMs, 0);
  assert.equal(snapped.absErrorMs, 0);
  assert.equal(snapped.formattedTime, '3.0000');
  assert.equal(snapped.formattedDelta, '0.0000초');
  assert.equal(snapped.directionText, '목표 정중앙');
  assert.equal(snapped.gradeKey, 'perfect');

  const record = createGameRecord({
    playerName: '보정테스터',
    targetId: '3',
    elapsedMs: 3008.9,
    isBlind: true,
    timestamp: 100,
  });
  assert.equal(record.elapsedMs, 3000);
  assert.equal(record.errorMs, 0);
});

test('hasAttempted enforces case-insensitive and whitespace-normalized single play per target', () => {
  const records = [
    createGameRecord({
      playerName: 'Alex Kim',
      targetId: '5',
      elapsedMs: 5050,
      isBlind: true,
      timestamp: 100,
    }),
  ];

  assert.equal(hasAttempted(records, 'alex   kim', '5'), true);
  assert.equal(hasAttempted(records, 'ALEX KIM', '7.77'), false);
  assert.equal(hasAttempted(records, 'other user', '5'), false);

  assert.equal(getNextAvailableTarget(records, 'alex kim'), '3');

  const moreRecords = [
    ...records,
    createGameRecord({
      playerName: 'Alex Kim',
      targetId: '3',
      elapsedMs: 3040,
      isBlind: true,
      timestamp: 200,
    }),
    createGameRecord({
      playerName: 'Alex Kim',
      targetId: '7.77',
      elapsedMs: 7780,
      isBlind: true,
      timestamp: 300,
    }),
  ];

  assert.equal(getNextAvailableTarget(moreRecords, 'alex kim'), null);
  const progress = getPlayerProgress(moreRecords, '  Alex  Kim ');
  assert.ok(progress['3']);
  assert.ok(progress['5']);
  assert.ok(progress['7.77']);
});

test('buildTargetLeaderboard sorts by smallest absolute error then earlier timestamp', () => {
  const records = [
    createGameRecord({
      playerName: '김민수',
      targetId: '7.77',
      elapsedMs: 7900, // +130ms
      isBlind: true,
      timestamp: 100,
    }),
    createGameRecord({
      playerName: '이영희',
      targetId: '7.77',
      elapsedMs: 7740, // -30ms
      isBlind: true,
      timestamp: 200,
    }),
    createGameRecord({
      playerName: '박철수',
      targetId: '7.77',
      elapsedMs: 7800, // +30ms (tie with 이영희, later timestamp)
      isBlind: true,
      timestamp: 300,
    }),
    createGameRecord({
      playerName: '최유리',
      targetId: '5',
      elapsedMs: 5000,
      isBlind: true,
      timestamp: 50,
    }),
  ];

  const board = buildTargetLeaderboard(records, '7.77');
  assert.equal(board.length, 3);
  assert.equal(board[0].playerName, '이영희');
  assert.equal(board[0].rank, 1);
  assert.equal(board[1].playerName, '박철수');
  assert.equal(board[1].rank, 2);
  assert.equal(board[2].playerName, '김민수');
  assert.equal(board[2].rank, 3);
});

test('buildOverallLeaderboard prioritizes completed target count then lowest average error', () => {
  const records = [
    createGameRecord({ playerName: '완주자B', targetId: '3', elapsedMs: 3200, isBlind: true, timestamp: 1 }),
    createGameRecord({ playerName: '완주자B', targetId: '5', elapsedMs: 5200, isBlind: true, timestamp: 2 }),
    createGameRecord({ playerName: '완주자B', targetId: '7.77', elapsedMs: 7970, isBlind: true, timestamp: 3 }),

    createGameRecord({ playerName: '단일초고수', targetId: '5', elapsedMs: 5000, isBlind: true, timestamp: 4 }),

    createGameRecord({ playerName: '완주자A', targetId: '3', elapsedMs: 3020, isBlind: true, timestamp: 5 }),
    createGameRecord({ playerName: '완주자A', targetId: '5', elapsedMs: 5050, isBlind: true, timestamp: 6 }),
    createGameRecord({ playerName: '완주자A', targetId: '7.77', elapsedMs: 7750, isBlind: true, timestamp: 7 }),
  ];

  const overall = buildOverallLeaderboard(records);
  assert.equal(countUniquePlayers(records), 3);
  assert.equal(overall[0].playerName, '완주자A');
  assert.equal(overall[0].completedCount, 3);
  assert.equal(overall[0].avgAbsErrorMs, 30);
  assert.equal(formatAbsError(overall[0].avgAbsErrorMs), '0.0300초');
  assert.equal(overall[1].playerName, '완주자B');
  assert.equal(overall[1].avgAbsErrorMs, 200);
  assert.equal(overall[2].playerName, '단일초고수');
  assert.equal(overall[2].completedCount, 1);

  const subMsRecords = [
    createGameRecord({ playerName: '정밀가', targetId: '3', elapsedMs: 3010.2, isBlind: true, timestamp: 1 }),
    createGameRecord({ playerName: '정밀가', targetId: '5', elapsedMs: 5000.3, isBlind: true, timestamp: 2 }),
  ];
  const subMsOverall = buildOverallLeaderboard(subMsRecords);
  assert.equal(subMsOverall[0].avgAbsErrorMs, 5.3);
  assert.equal(formatAbsError(subMsOverall[0].avgAbsErrorMs), '0.0053초');
});

test('shouldMaskDisplay and getErrorRulerPercent respect boundaries', () => {
  assert.equal(shouldMaskDisplay(500, true, 800), false);
  assert.equal(shouldMaskDisplay(800, true, 800), true);
  assert.equal(shouldMaskDisplay(2000, false, 800), false);

  assert.equal(getErrorRulerPercent(0, 1200), 50);
  assert.equal(getErrorRulerPercent(-600, 1200), 25);
  assert.equal(getErrorRulerPercent(600, 1200), 75);
  assert.equal(getErrorRulerPercent(-5000, 1200), 2);
  assert.equal(getErrorRulerPercent(5000, 1200), 98);
});
