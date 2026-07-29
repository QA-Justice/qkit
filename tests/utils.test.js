/**
 * utils.js 단위 테스트
 *
 * utils.js 는 DOM 도 chrome API 도 쓰지 않는 순수 함수 모음이라 Node 에서 그대로 돌릴 수 있다.
 * 의존성 없이 실행한다:
 *
 *   node tests/utils.test.js
 *
 * 브라우저용 스크립트(모듈이 아님)이므로 파일을 읽어 함수 스코프에서 평가한 뒤 클래스를 꺼낸다.
 * Date 를 주입할 수 있게 해서 "특정 시각에만 틀리는" 타임존 버그도 고정된 시각으로 검증한다.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const UTILS_PATH = path.join(__dirname, '..', 'utils.js');
const source = fs.readFileSync(UTILS_PATH, 'utf8');
const RealDate = Date;

/**
 * utils.js 를 불러온다.
 * @param {string} [fixedInstant] - ISO 문자열. 주면 new Date() 가 이 시각을 돌려준다.
 */
function loadUtils(fixedInstant) {
  const DateImpl = fixedInstant
    ? class extends RealDate {
        constructor(...args) {
          if (args.length === 0) {
            super(fixedInstant);
          } else {
            super(...args);
          }
        }
        static now() {
          return new RealDate(fixedInstant).getTime();
        }
      }
    : RealDate;

  return new Function(
    'Date',
    source + '\nreturn { TextConverter, TextCounter, DateCalculator };'
  )(DateImpl);
}

const { TextConverter, TextCounter, DateCalculator } = loadUtils();

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// ==================== 전각 / 반각 변환 ====================

test('ASCII 전각/반각 왕복에 손실이 없다', () => {
  const original = 'Hello, World! (test) [a] {b} "q" \'r\' /\\ :; ,. ?! & % $ @ # +- = | ~ _ ` ^ *';
  assert.strictEqual(TextConverter.toHalfWidth(TextConverter.toFullWidth(original)), original);
});

test('숫자와 영문을 전각으로 바꾼다', () => {
  assert.strictEqual(TextConverter.toFullWidth('123ABC'), '１２３ＡＢＣ');
});

test('숫자와 영문을 반각으로 바꾼다', () => {
  assert.strictEqual(TextConverter.toHalfWidth('１２３ＡＢＣ'), '123ABC');
});

test('공백도 전각/반각으로 바뀐다', () => {
  assert.strictEqual(TextConverter.toFullWidth(' '), '　');
  assert.strictEqual(TextConverter.toHalfWidth('　'), ' ');
});

test('탁음이 붙은 반각 가타카나를 전각으로 바꾼다', () => {
  // 반각에서 탁음은 두 글자(ｶ + ﾞ)다. 한 글자씩 매칭하면 이 변환이 실패한다.
  assert.strictEqual(TextConverter.toFullWidth('ｶﾞ'), 'ガ');
  assert.strictEqual(TextConverter.toFullWidth('ﾊﾟ'), 'パ');
  assert.strictEqual(TextConverter.toFullWidth('ｳﾞ'), 'ヴ');
});

test('장음 기호가 왕복한다', () => {
  assert.strictEqual(TextConverter.toFullWidth('ｰ'), 'ー');
  assert.strictEqual(TextConverter.toHalfWidth('ー'), 'ｰ');
});

test('가타카나 왕복에 손실이 없다', () => {
  assert.strictEqual(TextConverter.toFullWidth(TextConverter.toHalfWidth('ガギグパヴー')), 'ガギグパヴー');
  assert.strictEqual(TextConverter.toHalfWidth(TextConverter.toFullWidth('ｶﾞｷﾞ')), 'ｶﾞｷﾞ');
});

test('합성형이 없는 조합은 글자별로 변환한다', () => {
  assert.strictEqual(TextConverter.toFullWidth('ﾝﾞ'), 'ン゛');
});

test('히라가나와 한글은 건드리지 않는다', () => {
  assert.strictEqual(TextConverter.toFullWidth('あいうえお'), 'あいうえお');
  assert.strictEqual(TextConverter.toHalfWidth('안녕하세요'), '안녕하세요');
});

test('빈 값은 빈 문자열을 돌려준다', () => {
  assert.strictEqual(TextConverter.toHalfWidth(''), '');
  assert.strictEqual(TextConverter.toFullWidth(null), '');
});

// ==================== 문자 및 바이트 수 ====================

test('공백 포함/제외 문자 수를 센다', () => {
  assert.strictEqual(TextCounter.countWithSpaces('Hello World'), 11);
  assert.strictEqual(TextCounter.countWithoutSpaces('Hello World'), 10);
});

test('이모지는 코드 유닛으로 2, 코드포인트로 1이다', () => {
  assert.strictEqual(TextCounter.countWithSpaces('🙂'), 2);
  assert.strictEqual(TextCounter.countCodePoints('🙂'), 1);
});

test('UTF-8 바이트 수를 센다', () => {
  assert.strictEqual(TextCounter.countBytes('Hello'), 5);
  assert.strictEqual(TextCounter.countBytes('안녕'), 6);
  assert.strictEqual(TextCounter.countBytes('ＡＢ'), 6);
});

// ==================== 타임존 ====================

test('UTC 를 고르면 UTC 날짜가 나온다 (로컬 날짜가 아니라)', () => {
  // 로컬이 UTC 보다 앞선 지역(KST 등)에서는 로컬 이른 아침에 UTC 가 전날이다.
  const cases = [
    ['2026-07-28T17:00:00Z', '2026-07-28'],
    ['2026-07-28T23:30:00Z', '2026-07-28'],
    ['2026-07-29T17:00:00Z', '2026-07-29'],
    ['2026-07-29T05:00:00Z', '2026-07-29']
  ];

  for (const [instant, expected] of cases) {
    const utils = loadUtils(instant);
    assert.strictEqual(utils.DateCalculator.calcFromToday(0, 'UTC'), expected, `at ${instant}`);
    // 'UTC' 와 'UTC+0' 은 같은 결과여야 한다
    assert.strictEqual(
      utils.DateCalculator.calcFromToday(0, 'UTC'),
      utils.DateCalculator.calcFromToday(0, 'UTC+0'),
      `at ${instant}`
    );
  }
});

test('오프셋 타임존을 계산한다', () => {
  const utils = loadUtils('2026-07-28T17:00:00Z'); // KST 로 2026-07-29 02:00
  assert.strictEqual(utils.DateCalculator.calcFromToday(0, 'UTC+9'), '2026-07-29');
  assert.strictEqual(utils.DateCalculator.calcFromToday(0, 'UTC-8'), '2026-07-28');
  assert.strictEqual(utils.DateCalculator.calcFromToday(7, 'UTC'), '2026-08-04');
});

// ==================== 날짜 차이 ====================

test('31일 이하는 일수로 표시한다', () => {
  assert.strictEqual(DateCalculator.dateDifference('2024-01-01', '2024-01-02'), '1 day');
  assert.strictEqual(DateCalculator.dateDifference('2024-01-01', '2024-02-01'), '31 days');
});

test('31일을 넘으면 년/월/일로 표시한다', () => {
  assert.strictEqual(DateCalculator.dateDifference('2024-01-01', '2024-02-02'), '1 month, 1 day');
  assert.strictEqual(DateCalculator.dateDifference('2024-01-01', '2025-01-01'), '1 year');
});

test('같은 날짜와 역순 입력을 처리한다', () => {
  assert.strictEqual(DateCalculator.dateDifference('2024-01-01', '2024-01-01'), '0 days');
  assert.strictEqual(DateCalculator.dateDifference('2024-03-01', '2024-01-01'), '2 months');
});

test('잘못된 입력은 예외를 던진다', () => {
  assert.throws(() => DateCalculator.dateDifference('', '2024-01-01'), /Both dates are required/);
  assert.throws(() => DateCalculator.dateDifference('nope', '2024-01-01'), /Invalid date format/);
});

// ==================== 실행 ====================

let passed = 0;
let failed = 0;

for (const { name, fn } of tests) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL  ${name}`);
    console.log(`        ${error.message}`);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
