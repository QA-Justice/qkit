/**
 * QKit Utilities
 *
 * 이 파일은 QKit 확장 프로그램의 유틸리티 함수들을 제공합니다.
 * 주요 기능:
 * - 텍스트 변환 (전각/반각)
 * - 문자 및 바이트 수 계산
 * - 날짜 계산 및 포맷팅
 *
 * @author QKit Team
 * @version 1.2.0
 */

// ==================== 텍스트 변환 유틸리티 ====================

/**
 * 반각 가타카나 → 전각 가타카나 매핑
 * 탁음/반탁음은 반각에서 두 글자(예: ｶ + ﾞ)로 표기되므로 두 글자 키도 함께 둔다.
 */
const HALF_TO_FULL_KATAKANA = {
  'ｱ': 'ア', 'ｲ': 'イ', 'ｳ': 'ウ', 'ｴ': 'エ', 'ｵ': 'オ',
  'ｶ': 'カ', 'ｷ': 'キ', 'ｸ': 'ク', 'ｹ': 'ケ', 'ｺ': 'コ',
  'ｻ': 'サ', 'ｼ': 'シ', 'ｽ': 'ス', 'ｾ': 'セ', 'ｿ': 'ソ',
  'ﾀ': 'タ', 'ﾁ': 'チ', 'ﾂ': 'ツ', 'ﾃ': 'テ', 'ﾄ': 'ト',
  'ﾅ': 'ナ', 'ﾆ': 'ニ', 'ﾇ': 'ヌ', 'ﾈ': 'ネ', 'ﾉ': 'ノ',
  'ﾊ': 'ハ', 'ﾋ': 'ヒ', 'ﾌ': 'フ', 'ﾍ': 'ヘ', 'ﾎ': 'ホ',
  'ﾏ': 'マ', 'ﾐ': 'ミ', 'ﾑ': 'ム', 'ﾒ': 'メ', 'ﾓ': 'モ',
  'ﾔ': 'ヤ', 'ﾕ': 'ユ', 'ﾖ': 'ヨ',
  'ﾗ': 'ラ', 'ﾘ': 'リ', 'ﾙ': 'ル', 'ﾚ': 'レ', 'ﾛ': 'ロ',
  'ﾜ': 'ワ', 'ｦ': 'ヲ', 'ﾝ': 'ン',
  'ｧ': 'ァ', 'ｨ': 'ィ', 'ｩ': 'ゥ', 'ｪ': 'ェ', 'ｫ': 'ォ',
  'ｯ': 'ッ', 'ｬ': 'ャ', 'ｭ': 'ュ', 'ｮ': 'ョ',
  'ｰ': 'ー', 'ﾞ': '゛', 'ﾟ': '゜',
  'ｶﾞ': 'ガ', 'ｷﾞ': 'ギ', 'ｸﾞ': 'グ', 'ｹﾞ': 'ゲ', 'ｺﾞ': 'ゴ',
  'ｻﾞ': 'ザ', 'ｼﾞ': 'ジ', 'ｽﾞ': 'ズ', 'ｾﾞ': 'ゼ', 'ｿﾞ': 'ゾ',
  'ﾀﾞ': 'ダ', 'ﾁﾞ': 'ヂ', 'ﾂﾞ': 'ヅ', 'ﾃﾞ': 'デ', 'ﾄﾞ': 'ド',
  'ﾊﾞ': 'バ', 'ﾋﾞ': 'ビ', 'ﾌﾞ': 'ブ', 'ﾍﾞ': 'ベ', 'ﾎﾞ': 'ボ',
  'ﾊﾟ': 'パ', 'ﾋﾟ': 'ピ', 'ﾌﾟ': 'プ', 'ﾍﾟ': 'ペ', 'ﾎﾟ': 'ポ',
  'ｳﾞ': 'ヴ'
};

/**
 * 전각 가타카나 → 반각 가타카나 매핑
 * 위 매핑을 뒤집어서 만든다. 같은 전각 문자에 여러 반각 표기가 없으므로 1:1로 뒤집힌다.
 */
const FULL_TO_HALF_KATAKANA = Object.entries(HALF_TO_FULL_KATAKANA)
  .reduce((map, [half, full]) => {
    map[full] = half;
    return map;
  }, {});

/**
 * 텍스트 변환 관련 유틸리티 클래스
 * 전각/반각 문자 변환 기능을 제공합니다.
 * 한국어, 일본어, 중국어 등 동아시아 언어를 지원합니다.
 */
class TextConverter {
  /**
   * 전각 문자를 반각 문자로 변환합니다.
   * 일본어 가나, 특수문자, ASCII 전각 문자를 모두 지원합니다.
   *
   * @param {string} text - 변환할 텍스트
   * @returns {string} 반각으로 변환된 텍스트
   *
   * @example
   * TextConverter.toHalfWidth('１２３ＡＢＣ') // returns '123ABC'
   * TextConverter.toHalfWidth('ガギグ') // returns 'ｶﾞｷﾞｸﾞ'
   * TextConverter.toHalfWidth('あいうえお') // returns 'あいうえお' (히라가나는 변환되지 않음)
   */
  static toHalfWidth(text) {
    if (!text) return '';

    return text
      // ASCII 전각 문자 변환 (！～)
      // 괄호·따옴표·문장부호(（）［］＂：，？＆ 등)는 전부 이 범위 안에 있으므로
      // 여기서 한 번에 처리된다. 아래에 개별 replace 를 두면 도달할 수 없는 코드가 된다.
      .replace(/[！-～]/g, (char) => {
        return String.fromCharCode(char.charCodeAt(0) - 0xFEE0);
      })
      // 일본어 전각 가타카나를 반각 가타카나로 변환 (ア～ン → ｱ～ﾝ)
      .replace(/[ァ-ヺ]/g, (char) => FULL_TO_HALF_KATAKANA[char] || char)
      // 일본어 전각 특수문자 변환 (위 가타카나 범위 밖)
      .replace(/[ー]/g, 'ｰ')  // ー → ｰ
      .replace(/[゠]/g, 'ｰ')  // ゠ → ｰ
      // 전각 공백 변환 (U+3000 은 위 ASCII 범위 밖)
      .replace(/[　]/g, ' '); // 　 → (공백)
  }

  /**
   * 반각 문자를 전각 문자로 변환합니다.
   * 일본어 가나, 특수문자, ASCII 반각 문자를 모두 지원합니다.
   *
   * @param {string} text - 변환할 텍스트
   * @returns {string} 전각으로 변환된 텍스트
   *
   * @example
   * TextConverter.toFullWidth('123ABC') // returns '１２３ＡＢＣ'
   * TextConverter.toFullWidth('ｶﾞｷﾞ') // returns 'ガギ'
   * TextConverter.toFullWidth('あいうえお') // returns 'あいうえお' (히라가나는 변환되지 않음)
   */
  static toFullWidth(text) {
    if (!text) return '';

    return text
      // ASCII 반각 문자 변환 (!~)
      // 괄호·따옴표·문장부호는 전부 이 범위 안에 있으므로 여기서 한 번에 처리된다.
      .replace(/[!-~]/g, (char) => {
        return String.fromCharCode(char.charCodeAt(0) + 0xFEE0);
      })
      // 일본어 반각 가타카나를 전각 가타카나로 변환 (ｱ～ﾝ → ア～ン)
      // 탁음·반탁음은 반각에서 두 글자(ｶ + ﾞ)이므로 두 글자를 한 덩어리로 잡는다.
      // 한 글자씩 매칭하면 'ｶﾞ' 같은 두 글자 키가 영원히 조회되지 않는다.
      .replace(/[ｦ-ﾟ][ﾞﾟ]?/g, (match) => {
        if (HALF_TO_FULL_KATAKANA[match]) {
          return HALF_TO_FULL_KATAKANA[match];
        }
        // 합성형이 없는 조합(예: ﾝ + ﾞ)은 각각 변환한다
        return Array.from(match)
          .map((char) => HALF_TO_FULL_KATAKANA[char] || char)
          .join('');
      })
      // 반각 공백 변환 (U+0020 은 위 ASCII 범위 밖)
      .replace(/ /g, '　'); // (공백) →
  }
}

// ==================== 문자 및 바이트 수 계산 유틸리티 ====================

/**
 * 문자 및 바이트 수 계산 관련 유틸리티 클래스
 * 텍스트의 문자 수, 바이트 수를 계산하는 기능을 제공합니다.
 */
class TextCounter {
  /**
   * 공백을 포함한 문자 수를 계산합니다. (UTF-16 코드 유닛 기준)
   * 자바스크립트 문자열 길이와 HTML maxlength 가 세는 단위와 같습니다.
   * 이모지처럼 서로게이트 페어로 표현되는 문자는 2로 계산됩니다.
   *
   * @param {string} text - 계산할 텍스트
   * @returns {number} 공백을 포함한 문자 수
   *
   * @example
   * TextCounter.countWithSpaces('Hello World') // returns 11
   * TextCounter.countWithSpaces('🙂') // returns 2 (서로게이트 페어)
   */
  static countWithSpaces(text) {
    if (!text) return 0;
    return text.length;
  }

  /**
   * 공백을 제외한 문자 수를 계산합니다.
   *
   * @param {string} text - 계산할 텍스트
   * @returns {number} 공백을 제외한 문자 수
   *
   * @example
   * TextCounter.countWithoutSpaces('Hello World') // returns 10
   */
  static countWithoutSpaces(text) {
    if (!text) return 0;
    return text.replace(/\s/g, '').length;
  }

  /**
   * 코드포인트 기준 문자 수를 계산합니다.
   * 이모지 등 서로게이트 페어를 1글자로 셉니다.
   * "닉네임 20자 제한" 같은 스펙이 코드포인트 기준일 때 이 값을 씁니다.
   *
   * @param {string} text - 계산할 텍스트
   * @returns {number} 코드포인트 기준 문자 수
   *
   * @example
   * TextCounter.countCodePoints('🙂') // returns 1
   * TextCounter.countCodePoints('안녕') // returns 2
   */
  static countCodePoints(text) {
    if (!text) return 0;
    return Array.from(text).length;
  }

  /**
   * UTF-8 인코딩에서의 바이트 수를 계산합니다.
   *
   * @param {string} text - 계산할 텍스트
   * @returns {number} UTF-8 바이트 수
   *
   * @example
   * TextCounter.countBytes('Hello') // returns 5
   * TextCounter.countBytes('안녕') // returns 6 (한글은 3바이트)
   */
  static countBytes(text) {
    if (!text) return 0;
    return new TextEncoder().encode(text).length;
  }
}

// ==================== 날짜 계산 유틸리티 ====================

/**
 * 날짜 계산 관련 유틸리티 클래스
 * 날짜 차이 계산, 타임존 변환, 날짜 포맷팅 기능을 제공합니다.
 */
class DateCalculator {
  /**
   * 오늘 날짜를 기준으로 지정된 일수만큼 더하거나 뺀 날짜를 계산합니다.
   *
   * @param {number} days - 더하거나 뺄 일수 (음수면 빼기)
   * @param {string} timezone - 타임존 ('local', 'UTC', 'UTC+9' 등)
   * @returns {string} 계산된 날짜 (YYYY-MM-DD 형식)
   *
   * @example
   * DateCalculator.calcFromToday(7, 'local') // returns '2024-01-08' (예시)
   * DateCalculator.calcFromToday(-3, 'UTC') // returns '2024-01-01' (예시)
   */
  static calcFromToday(days, timezone = 'local') {
    const today = this.getTodayInTimezone(timezone);
    const resultDate = new Date(today);
    resultDate.setDate(today.getDate() + days);

    return this.formatDate(resultDate);
  }

  /**
   * 두 날짜 간의 차이를 계산합니다.
   * 31일 이하: 일수만 표시, 31일 초과: 년/월/일로 표시
   *
   * @param {string} date1 - 첫 번째 날짜 (YYYY-MM-DD)
   * @param {string} date2 - 두 번째 날짜 (YYYY-MM-DD)
   * @returns {string} 날짜 차이 문자열
   *
   * @example
   * DateCalculator.dateDifference('2024-01-01', '2024-01-15') // returns '14 days'
   * DateCalculator.dateDifference('2024-01-01', '2024-12-31') // returns '11 months, 30 days'
   */
  static dateDifference(date1, date2) {
    // 입력 검증
    if (!date1 || !date2) {
      throw new Error('Both dates are required');
    }

    const d1 = new Date(date1 + 'T00:00:00');
    const d2 = new Date(date2 + 'T00:00:00');

    // 유효한 날짜인지 확인
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      throw new Error('Invalid date format');
    }

    // 같은 날짜인 경우
    if (d1.getTime() === d2.getTime()) {
      return '0 days';
    }

    // 날짜 순서 정렬 (startDate <= endDate)
    let startDate, endDate;
    if (d1 < d2) {
      startDate = d1;
      endDate = d2;
    } else {
      startDate = d2;
      endDate = d1;
    }

    // 정확한 일수 차이 계산
    const diffTime = endDate.getTime() - startDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    // 31일 이하: 일수만 표시
    if (diffDays <= 31) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
    }

    // 31일 초과: 년/월/일로 계산
    let years = endDate.getFullYear() - startDate.getFullYear();
    let months = endDate.getMonth() - startDate.getMonth();
    let days = endDate.getDate() - startDate.getDate();

    // 음수 일수 조정
    if (days < 0) {
      const lastMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 0);
      days += lastMonth.getDate();
      months--;
    }

    // 음수 월수 조정
    if (months < 0) {
      months += 12;
      years--;
    }

    return this.formatDateDifference(years, months, days);
  }

  /**
   * 지정된 타임존에서의 오늘 날짜를 가져옵니다.
   * 로컬 필드(getFullYear 등)를 읽으면 해당 타임존의 벽시계 날짜가 나오는
   * Date 객체를 돌려줍니다.
   *
   * @param {string} timezone - 타임존 문자열 ('local', 'UTC', 'UTC+9' 등)
   * @returns {Date} 해당 타임존의 오늘 날짜 객체
   *
   * @example
   * DateCalculator.getTodayInTimezone('local') // returns local today
   * DateCalculator.getTodayInTimezone('UTC') // returns UTC today (offset 0)
   */
  static getTodayInTimezone(timezone) {
    const now = new Date();

    if (timezone === 'local') {
      return now;
    }

    // 'UTC' 는 오프셋 0으로 처리한다.
    // 예전에는 'local' 과 같은 분기에 묶여 있어서, UTC 를 선택해도 로컬 날짜가 나왔다.
    // (KST 기준 00:00~09:00 사이에는 하루가 어긋난다)
    const offset = timezone === 'UTC' ? 0 : parseInt(timezone.replace('UTC', ''), 10);

    if (isNaN(offset)) {
      return now;
    }

    const utcTime = new Date(now.getTime() + now.getTimezoneOffset() * 60000);
    return new Date(utcTime.getTime() + offset * 60 * 60 * 1000);
  }

  /**
   * 날짜 객체를 YYYY-MM-DD 형식의 문자열로 포맷합니다.
   *
   * @param {Date} date - 포맷할 날짜 객체
   * @returns {string} 포맷된 날짜 문자열
   *
   * @example
   * DateCalculator.formatDate(new Date('2024-01-15')) // returns '2024-01-15'
   */
  static formatDate(date) {
    if (!date || isNaN(date.getTime())) {
      throw new Error('Invalid date object');
    }

    const pad = n => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  /**
   * 년/월/일 차이를 읽기 쉬운 문자열로 포맷합니다.
   *
   * @param {number} years - 년수
   * @param {number} months - 월수
   * @param {number} days - 일수
   * @returns {string} 포맷된 차이 문자열
   *
   * @example
   * DateCalculator.formatDateDifference(1, 2, 15) // returns '1 year, 2 months, 15 days'
   * DateCalculator.formatDateDifference(0, 0, 0) // returns '0 days'
   */
  static formatDateDifference(years, months, days) {
    const parts = [];

    if (years > 0) {
      parts.push(`${years} year${years !== 1 ? 's' : ''}`);
    }
    if (months > 0) {
      parts.push(`${months} month${months !== 1 ? 's' : ''}`);
    }
    if (days > 0) {
      parts.push(`${days} day${days !== 1 ? 's' : ''}`);
    }

    return parts.length > 0 ? parts.join(', ') : '0 days';
  }
}
