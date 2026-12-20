/* ============================================================================
   صانع العقود والنماذج الرسمية الجاهزة — Arabic Tafqeet (Number-to-Words)
   Zero-dependency UMD module (window.CBP_TAFQEET & module.exports)
   Handles integers 0..999,999,999,999, decimals (halala/piaster),
   Arabic-Indic digits (٠-٩), and Saudi / Egyptian / General currencies.
   ============================================================================ */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CBP_TAFQEET = api;
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const ARABIC_DIGITS = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'
  };

  function normalizeDigits(str) {
    return String(str == null ? '' : str)
      .replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_DIGITS[ch] || ch)
      .replace(/[٬،]/g, ',')
      .replace(/٫/g, '.');
  }

  function parseAmount(input) {
    if (typeof input === 'number') {
      return Number.isFinite(input) ? input : NaN;
    }
    const raw = normalizeDigits(input).trim();
    if (!raw) return NaN;

    // Extract the first numeric literal (allows optional sign, commas, and one decimal dot)
    const match = raw.match(/-?\d[\d,]*(?:\.\d+)?|-?\.\d+/);
    if (!match) return NaN;

    const cleaned = match[0].replace(/,/g, '');
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  function formatNumber(num, decimals = 2) {
    if (!Number.isFinite(num)) return '0';
    const factor = Math.pow(10, decimals);
    const rounded = Math.round(num * factor) / factor;
    const isInt = Math.abs(rounded - Math.round(rounded)) < 1e-9;
    return rounded.toLocaleString('en-US', {
      minimumFractionDigits: isInt ? 0 : Math.min(2, decimals),
      maximumFractionDigits: decimals
    });
  }

  // Arabic words tables (masculine default for currency like ريال / جنيه)
  const ONES_M = [
    '', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة',
    'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
    'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر',
    'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'
  ];

  // Feminine words for subunits like هللة
  const ONES_F = [
    '', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس',
    'ست', 'سبع', 'ثمان', 'تسع', 'عشر',
    'إحدى عشرة', 'اثنتا عشرة', 'ثلاث عشرة', 'أربع عشرة', 'خمس عشرة',
    'ست عشرة', 'سبع عشرة', 'ثماني عشرة', 'تسع عشرة'
  ];

  const TENS = [
    '', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون',
    'ستون', 'سبعون', 'ثمانون', 'تسعون'
  ];

  const HUNDREDS = [
    '', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة',
    'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'
  ];

  function convertUnder1000(n, feminine = false) {
    n = Math.floor(n);
    if (n <= 0 || n >= 1000) return '';
    const ones = feminine ? ONES_F : ONES_M;
    const parts = [];

    const h = Math.floor(n / 100);
    const rem = n % 100;

    if (h > 0) parts.push(HUNDREDS[h]);

    if (rem > 0) {
      if (rem < 20) {
        parts.push(ones[rem]);
      } else {
        const u = rem % 10;
        const t = Math.floor(rem / 10);
        if (u > 0) {
          parts.push(ones[u] + ' و' + TENS[t]);
        } else {
          parts.push(TENS[t]);
        }
      }
    }

    return parts.join(' و');
  }

  function scaleWord(groupVal, singular, dual, plural, accusativeSingular) {
    if (groupVal === 1) return singular;
    if (groupVal === 2) return dual;
    const mod100 = groupVal % 100;
    if (mod100 >= 3 && mod100 <= 10) return plural;
    if (mod100 >= 11 && mod100 <= 99) return accusativeSingular;
    return singular;
  }

  const SCALES = [
    { value: 1e9, singular: 'مليار', dual: 'ملياران', plural: 'مليارات', acc: 'ملياراً' },
    { value: 1e6, singular: 'مليون', dual: 'مليونان', plural: 'ملايين', acc: 'مليوناً' },
    { value: 1e3, singular: 'ألف', dual: 'ألفان', plural: 'آلاف', acc: 'ألفاً' }
  ];

  function numberToArabicWords(num, feminine = false) {
    const parsed = Math.floor(Math.abs(parseAmount(num)));
    if (!Number.isFinite(parsed)) return '';
    if (parsed === 0) return 'صفر';
    if (parsed > 999999999999) {
      return formatNumber(parsed, 0);
    }

    const parts = [];
    let rem = parsed;

    for (const sc of SCALES) {
      if (rem >= sc.value) {
        const group = Math.floor(rem / sc.value);
        rem %= sc.value;

        if (group === 1) {
          parts.push(sc.singular);
        } else if (group === 2) {
          parts.push(sc.dual);
        } else {
          const words = convertUnder1000(group, false);
          parts.push(words + ' ' + scaleWord(group, sc.singular, sc.dual, sc.plural, sc.acc));
        }
      }
    }

    if (rem > 0) {
      parts.push(convertUnder1000(rem, feminine));
    }

    return parts.join(' و');
  }

  const CURRENCIES = {
    sa: {
      singular: 'ريال سعودي',
      dual: 'ريالان سعوديان',
      plural: 'ريالات سعودية',
      acc: 'ريالاً سعودياً',
      subSingular: 'هللة',
      subDual: 'هللتان',
      subPlural: 'هللات',
      subAcc: 'هللة',
      subFeminine: true
    },
    eg: {
      singular: 'جنيه مصري',
      dual: 'جنيهان مصريان',
      plural: 'جنيهات مصرية',
      acc: 'جنيهاً مصرياً',
      subSingular: 'قرش',
      subDual: 'قرشان',
      subPlural: 'قروش',
      subAcc: 'قرشاً',
      subFeminine: false
    },
    general: {
      singular: 'وحدة نقدية',
      dual: 'وحدتان نقديتان',
      plural: 'وحدات نقدية',
      acc: 'وحدة نقدية',
      subSingular: 'جزء',
      subDual: 'جزءان',
      subPlural: 'أجزاء',
      subAcc: 'جزءاً',
      subFeminine: false,
      mainFeminine: true
    }
  };

  function currencyLabel(amountInt, cur, isSub = false) {
    if (amountInt === 0) return isSub ? cur.subSingular : cur.singular;
    if (amountInt === 1) return isSub ? cur.subSingular : cur.singular;
    if (amountInt === 2) return isSub ? cur.subDual : cur.dual;
    const mod100 = amountInt % 100;
    if (mod100 >= 3 && mod100 <= 10) return isSub ? cur.subPlural : cur.plural;
    if (mod100 >= 11 && mod100 <= 99) return isSub ? cur.subAcc : cur.acc;
    return isSub ? cur.subSingular : cur.singular;
  }

  function tafqeetCurrency(amount, currencyCode = 'eg') {
    const parsed = parseAmount(amount);
    if (!Number.isFinite(parsed)) return '';

    const cur = CURRENCIES[currencyCode] || CURRENCIES.eg;
    const isNeg = parsed < 0;
    const absVal = Math.abs(parsed);

    // Round to 2 decimal places safely
    const totalMinor = Math.round(absVal * 100);
    const intPart = Math.floor(totalMinor / 100);
    const fracPart = totalMinor % 100;

    let result = '';
    if (intPart === 0 && fracPart === 0) {
      result = 'صفر ' + cur.singular;
    } else {
      const chunks = [];
      if (intPart > 0) {
        if (intPart === 1) {
          chunks.push(cur.singular);
        } else if (intPart === 2) {
          chunks.push(cur.dual);
        } else {
          const w = numberToArabicWords(intPart, Boolean(cur.mainFeminine));
          // Arabic construct state (إضافة) before a currency noun:
          // - "خمسون ألفاً" -> "خمسون ألف جنيه"
          // - "ألفان / مليونان / ملياران" -> "ألفا / مليونا / مليارا جنيه"
          const wConstruct = w
            .replace(/(^| )(ألف|مليون|مليار)اً$/, '$1$2')
            .replace(/(^| )(ألف|مليون|مليار)ان$/, '$1$2ا');
          const label = /(^| )(ألف|مليون|مليار|ألفا|مليونا|مليارا|آلاف|ملايين|مليارات)$/.test(wConstruct)
            ? cur.singular
            : currencyLabel(intPart, cur, false);
          chunks.push(wConstruct + ' ' + label);
        }
      }
      if (fracPart > 0) {
        if (fracPart === 1) {
          chunks.push(cur.subSingular);
        } else if (fracPart === 2) {
          chunks.push(cur.subDual);
        } else {
          const sw = numberToArabicWords(fracPart, Boolean(cur.subFeminine));
          chunks.push(sw + ' ' + currencyLabel(fracPart, cur, true));
        }
      }
      result = chunks.join(' و');
    }

    if (isNeg) {
      result = 'سالب ' + result;
    }
    return `فقط ${result} لا غير`;
  }

  return {
    normalizeDigits,
    parseAmount,
    formatNumber,
    numberToArabicWords,
    tafqeetCurrency,
    CURRENCIES
  };
});
