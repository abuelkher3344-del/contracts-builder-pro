/* ============================================================================
   صانع العقود والنماذج الرسمية الجاهزة — حاسبات الموظفين ومكافأة نهاية الخدمة
   Zero-dependency UMD module:
   - Exports pure calculation core (window.CBP_CALC_CORE / module.exports)
   - Initializes interactive 4-tab UI + live printable A4 report in browser
   ============================================================================ */

(function (root, factory) {
  const tafqeet = (typeof module === 'object' && module.exports)
    ? require('./tafqeet.js')
    : (root && root.CBP_TAFQEET);
  const core = factory(tafqeet);
  if (typeof module === 'object' && module.exports) {
    module.exports = core;
  }
  if (root) {
    root.CBP_CALC_CORE = core;
  }
})(typeof window !== 'undefined' ? window : null, function (TAF) {
  'use strict';

  function round2(n) {
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }

  function toNum(v, fallback = 0) {
    if (TAF && typeof TAF.parseAmount === 'function') {
      const p = TAF.parseAmount(v);
      return Number.isFinite(p) ? p : fallback;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function fmt(n, decimals = 2) {
    if (TAF && typeof TAF.formatNumber === 'function') {
      return TAF.formatNumber(n, decimals);
    }
    return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: decimals });
  }

  function taf(n, country) {
    if (TAF && typeof TAF.tafqeetCurrency === 'function') {
      return TAF.tafqeetCurrency(n, country === 'sa' ? 'sa' : 'eg');
    }
    return '';
  }

  function parseISODate(str) {
    if (!str) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str).trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return null;
    }
    return dt;
  }

  function daysInMonthUTC(year, monthIndex) {
    return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  }

  function calcServiceDuration(startISO, endISO) {
    const start = parseISODate(startISO);
    const end = parseISODate(endISO);
    if (!start || !end) {
      return { valid: false, error: 'يُرجى إدخال تاريخ بداية وتاريخ نهاية صحيحين.', years: 0, months: 0, days: 0, totalDays: 0, yearsExact: 0 };
    }
    if (end.getTime() < start.getTime()) {
      return { valid: false, error: 'تاريخ نهاية الخدمة يجب أن يكون بعد أو مساوياً لتاريخ البداية.', years: 0, months: 0, days: 0, totalDays: 0, yearsExact: 0 };
    }

    const totalDays = Math.floor((end.getTime() - start.getTime()) / 86400000);
    let years = end.getUTCFullYear() - start.getUTCFullYear();
    let months = end.getUTCMonth() - start.getUTCMonth();
    let days = end.getUTCDate() - start.getUTCDate();

    if (days < 0) {
      months -= 1;
      const prevMonth = end.getUTCMonth() - 1;
      const prevYear = prevMonth < 0 ? end.getUTCFullYear() - 1 : end.getUTCFullYear();
      const normalizedPrevMonth = (prevMonth + 12) % 12;
      days += daysInMonthUTC(prevYear, normalizedPrevMonth);
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const yearsExact = years + (months / 12) + (days / 365);

    return {
      valid: true,
      error: '',
      years,
      months,
      days,
      totalDays,
      yearsExact
    };
  }

  function calcEOS(input) {
    const opts = input || {};
    const country = opts.country === 'eg' ? 'eg' : 'sa';
    const contractType = opts.contractType === 'fixed' ? 'fixed' : 'indefinite';
    const reason = opts.reason || 'expiry';
    const basicSalary = Math.max(0, toNum(opts.basicSalary, 0));
    const allowances = Math.max(0, toNum(opts.allowances, 0));
    const totalWage = round2(basicSalary + allowances);
    const remainingMonths = Math.max(0, toNum(opts.remainingMonths, 0));
    const duration = calcServiceDuration(opts.startDate, opts.endDate);

    if (!duration.valid) {
      return {
        valid: false,
        error: duration.error,
        duration,
        country,
        contractType,
        reason,
        basicSalary,
        allowances,
        totalWage,
        first5Award: 0,
        after5Award: 0,
        fullAward: 0,
        ratio: 0,
        ratioLabel: '0%',
        ratioPercent: 0,
        eosAmount: 0,
        compensationAmount: 0,
        totalWithComp: 0,
        tafqeet: '',
        legalNote: ''
      };
    }

    const y = duration.yearsExact;
    const first5Years = Math.min(y, 5);
    const after5Years = Math.max(0, y - 5);
    const first5Award = round2(first5Years * 0.5 * totalWage);
    const after5Award = round2(after5Years * 1.0 * totalWage);
    const fullAward = round2(first5Award + after5Award);

    let ratio = 1;
    let ratioLabel = '100% (كاملة)';
    let compensationAmount = 0;
    let legalNote = '';

    if (country === 'sa') {
      if (reason === 'art80') {
        ratio = 0;
        ratioLabel = '0% (المادة 80)';
        legalNote = 'نظام العمل السعودي (المادة 80): لا يستحق العامل مكافأة نهاية خدمة في حالات الفسخ التأديبي المشروع المنصوص عليها حصراً في المادة 80، مع بقاء حقه في الأجور المتأخرة وبدل الإجازات غير المستخدمة.';
      } else if (reason === 'resignation') {
        if (y < 2) {
          ratio = 0;
          ratioLabel = '0% (أقل من سنتين)';
        } else if (y < 5) {
          ratio = 1 / 3;
          ratioLabel = '⅓ (ثلث المكافأة — 33.33%)';
        } else if (y < 10) {
          ratio = 2 / 3;
          ratioLabel = '⅔ (ثلثا المكافأة — 66.67%)';
        } else {
          ratio = 1;
          ratioLabel = '100% (10 سنوات فأكثر)';
        }
        legalNote = contractType === 'fixed'
          ? 'نظام العمل السعودي (المادة 85): أُحتسبت النسبة التدرجية للاستقالة؛ مع ملاحظة أنه في العقود محددة المدة لا يُتاح الإنهاء بالإرادة المنفردة قبل انتهاء المدة إلا باتفاق الطرفين أو لمبرر نظامي (وقد يترتب تعويض للطرف المتضرر).'
          : 'نظام العمل السعودي (المادة 85): عند استقالة العامل في العقد غير محدد المدة يستحق: 0% لأقل من سنتين، ثلث المكافأة (2 إلى أقل من 5 سنوات)، ثلثا المكافأة (5 إلى أقل من 10 سنوات)، وكامل المكافأة عند 10 سنوات فأكثر.';
      } else if (reason === 'art77') {
        ratio = 1;
        ratioLabel = '100% + تعويض المادة 77';
        compensationAmount = contractType === 'fixed'
          ? round2(Math.max(2 * totalWage, remainingMonths * totalWage))
          : round2(Math.max(2 * totalWage, 0.5 * totalWage * y));
        legalNote = contractType === 'fixed'
          ? 'نظام العمل السعودي (المادة 77 — عقد محدد المدة): يستحق العامل كامل المكافأة بالإضافة إلى تعويض يعادل أجر المدة المتبقية من العقد (وبحد أدنى أجر شهرين ما لم يتفق العقد على تعويض أكبر).'
          : 'نظام العمل السعودي (المادة 77 — عقد غير محدد المدة): يستحق العامل كامل المكافأة بالإضافة إلى تعويض يعادل أجر 15 يوماً عن كل سنة خدمة (وبحد أدنى أجر شهرين ما لم يتفق العقد على تعويض أكبر).';
      } else if (reason === 'employer_termination') {
        ratio = 1;
        ratioLabel = '100% (كاملة — م 84)';
        legalNote = 'نظام العمل السعودي (المادة 84): عند إنهاء العقد من قبل صاحب العمل لسبب غير مشمول بالمادة 80 يستحق العامل كامل المكافأة (نصف شهر عن كل سنة من السنوات الخمس الأولى، وشهر عن كل سنة تالية).';
      } else {
        ratio = 1;
        ratioLabel = '100% (كاملة — م 84)';
        legalNote = 'نظام العمل السعودي (المادة 84): عند انتهاء مدة العقد أو الإنهاء بالتراضي أو الحالات المنصوص عليها في المادة 87 يستحق العامل كامل مكافأة نهاية الخدمة.';
      }
    } else {
      // Egypt Labor Law guidance
      if (reason === 'art80') {
        ratio = 0;
        ratioLabel = '0% (فصل تأديبي / م 69)';
        legalNote = 'قانون العمل المصري (المادة 69): لا يستحق العامل مكافأة نهاية الخدمة في حالة الفصل التأديبي المشروع بحكم المحكمة العمالية، مع احتفاظه بحقوقه المكتسبة كالأجور المتأخرة وبدل الإجازات المستحقة.';
      } else if (reason === 'resignation') {
        if (y < 2) {
          ratio = 0;
          ratioLabel = '0% (أقل من سنتين)';
        } else if (y < 5) {
          ratio = 1 / 3;
          ratioLabel = '⅓ (ثلث المكافأة — 33.33%)';
        } else if (y < 10) {
          ratio = 2 / 3;
          ratioLabel = '⅔ (ثلثا المكافأة — 66.67%)';
        } else {
          ratio = 1;
          ratioLabel = '100% (10 سنوات فأكثر)';
        }
        legalNote = 'تنويه قانوني لمصر: يخضع العاملون بالقطاع الخاص لنظام التأمينات الاجتماعية والمعاشات، وفي حالة الاستقالة تُحتسب المكافأة وفق لائحة المنشأة أو العقد أو العرف الموضح أعلاه، مع وجوب مراجعة أحكام الاستمارة (6) ومستحقات رصيد الإجازات.';
      } else if (reason === 'art77') {
        ratio = 1;
        ratioLabel = '100% + تعويض الفصل التعسفي (م 122)';
        compensationAmount = round2(2 * totalWage * y);
        legalNote = 'قانون العمل المصري (المادة 122): عند الإنهاء غير المشروع (الفصل التعسفي) يستحق العامل تعويضاً لا يقل عن أجر شهرين من الأجر الشامل عن كل سنة خدمة، إضافةً للمكافأة المنصوص عليها بلائحة المنشأة أو العقد.';
      } else if (reason === 'employer_termination') {
        ratio = 1;
        ratioLabel = '100% (كاملة — استرشادية)';
        legalNote = 'قانون العمل المصري (المادة 126 / العرف واللوائح): حُسبت المكافأة بواقع نصف شهر عن أول 5 سنوات وشهر عن كل سنة تالية كحسبة استرشادية شائعة للعاملين بالقطاع الخاص أو ما بعد سن التقاعد.';
      } else {
        ratio = 1;
        ratioLabel = '100% (كاملة — استرشادية)';
        legalNote = 'قانون العمل المصري (المادة 126 / العرف العقاري والعمالي): عند انتهاء المدة تُحسب المكافأة الاسترشادية بواقع نصف شهر عن كل سنة من الخمس سنوات الأولى وشهر عن كل سنة بعد ذلك، وتُراعى شروط العقد الفردي والتأمينات الاجتماعية.';
      }
    }

    const eosAmount = round2(fullAward * ratio);
    const totalWithComp = round2(eosAmount + compensationAmount);
    const ratioPercent = round2(ratio * 100);

    return {
      valid: true,
      error: '',
      country,
      contractType,
      reason,
      duration,
      basicSalary,
      allowances,
      totalWage,
      first5Award,
      after5Award,
      fullAward,
      ratio,
      ratioPercent,
      ratioLabel,
      eosAmount,
      compensationAmount,
      totalWithComp,
      tafqeet: taf(totalWithComp, country),
      legalNote
    };
  }

  function calcLeave(input) {
    const opts = input || {};
    const country = opts.country === 'eg' ? 'eg' : 'sa';
    const monthlySalary = Math.max(0, toNum(opts.monthlySalary, 0));
    const dayBasis = Math.max(1, toNum(opts.dayBasis, 30));
    const remainingDays = Math.max(0, toNum(opts.remainingDays, 0));
    const dailyRate = round2(monthlySalary / dayBasis);
    const total = round2((monthlySalary / dayBasis) * remainingDays);

    return {
      country,
      monthlySalary,
      dayBasis,
      remainingDays,
      dailyRate,
      total,
      tafqeet: taf(total, country)
    };
  }

  function calcOvertimeAndDeductions(input) {
    const opts = input || {};
    const country = opts.country === 'eg' ? 'eg' : 'sa';
    const basicSalary = Math.max(0, toNum(opts.basicSalary, 0));
    const allowances = Math.max(0, toNum(opts.allowances, 0));
    const totalWage = round2(basicSalary + allowances);
    const monthDays = Math.max(1, toNum(opts.monthDays, 30));
    const dailyHours = Math.max(1, toNum(opts.dailyHours, 8));
    const regularOtHours = Math.max(0, toNum(opts.regularOtHours, 0));
    const specialOtHours = Math.max(0, toNum(opts.specialOtHours, 0));
    const absenceDays = Math.max(0, toNum(opts.absenceDays, 0));
    const lateHours = Math.max(0, toNum(opts.lateHours, 0));
    const otherDeductions = Math.max(0, toNum(opts.otherDeductions, 0));

    const dailyRate = totalWage / monthDays;
    const hourlyTotal = dailyRate / dailyHours;
    const hourlyBasic = (basicSalary / monthDays) / dailyHours;

    let regularOtRate = 0;
    let specialOtRate = 0;
    let formulaNote = '';

    if (country === 'sa') {
      // Saudi Labor Law Art. 107: Actual hourly wage + 50% of basic hourly wage
      regularOtRate = hourlyTotal + (0.5 * hourlyBasic);
      specialOtRate = hourlyTotal * 2;
      formulaNote = 'نظام العمل السعودي (المادة 107): أجر الساعة الإضافية العادية = أجر الساعة الفعلي + 50% من أجر الساعة الأساسي (وأيام الإجازات الرسمية مضاعفة استرشادياً 200%).';
    } else {
      // Egypt Labor Law Art. 85: +35% daytime OT, +70% night/holiday OT
      regularOtRate = hourlyTotal * 1.35;
      specialOtRate = hourlyTotal * 1.70;
      formulaNote = 'قانون العمل المصري (المادة 85): أجر الساعة الإضافية النهارية = 135% من أجر الساعة، والليلية أو الإجازات = 170% استرشادياً.';
    }

    const regularOtTotal = round2(regularOtHours * regularOtRate);
    const specialOtTotal = round2(specialOtHours * specialOtRate);
    const overtimeTotal = round2(regularOtTotal + specialOtTotal);

    const absenceDeduction = round2(absenceDays * dailyRate);
    const lateDeduction = round2(lateHours * hourlyTotal);
    const totalDeductions = round2(absenceDeduction + lateDeduction + otherDeductions);
    const netImpact = round2(overtimeTotal - totalDeductions);

    return {
      country,
      basicSalary,
      allowances,
      totalWage,
      monthDays,
      dailyHours,
      dailyRate: round2(dailyRate),
      hourlyBasic: round2(hourlyBasic),
      hourlyTotal: round2(hourlyTotal),
      regularOtHours,
      specialOtHours,
      regularOtRate: round2(regularOtRate),
      specialOtRate: round2(specialOtRate),
      regularOtTotal,
      specialOtTotal,
      overtimeTotal,
      absenceDays,
      lateHours,
      absenceDeduction,
      lateDeduction,
      otherDeductions: round2(otherDeductions),
      totalDeductions,
      netImpact,
      tafqeet: taf(netImpact, country),
      formulaNote
    };
  }

  function calcFinalSettlement(input) {
    const opts = input || {};
    const country = opts.country === 'eg' ? 'eg' : 'sa';
    const eosAmount = Math.max(0, toNum(opts.eosAmount, 0));
    const compensationAmount = Math.max(0, toNum(opts.compensationAmount, 0));
    const leaveAmount = Math.max(0, toNum(opts.leaveAmount, 0));
    const unpaidSalary = Math.max(0, toNum(opts.unpaidSalary, 0));
    const overtimeBonus = Math.max(0, toNum(opts.overtimeBonus, 0));
    const absenceDeduction = Math.max(0, toNum(opts.absenceDeduction, 0));
    const socialInsurance = Math.max(0, toNum(opts.socialInsurance, 0));
    const otherDeductions = Math.max(0, toNum(opts.otherDeductions, 0));

    const grossEntitlements = round2(eosAmount + compensationAmount + leaveAmount + unpaidSalary + overtimeBonus);
    const totalDeductions = round2(absenceDeduction + socialInsurance + otherDeductions);
    const rawNet = round2(grossEntitlements - totalDeductions);
    const netPayable = round2(Math.max(0, rawNet));

    return {
      country,
      eosAmount: round2(eosAmount),
      compensationAmount: round2(compensationAmount),
      leaveAmount: round2(leaveAmount),
      unpaidSalary: round2(unpaidSalary),
      overtimeBonus: round2(overtimeBonus),
      absenceDeduction: round2(absenceDeduction),
      socialInsurance: round2(socialInsurance),
      otherDeductions: round2(otherDeductions),
      grossEntitlements,
      totalDeductions,
      rawNet,
      netPayable,
      tafqeet: taf(netPayable, country)
    };
  }

  const CURRENCY_META = {
    sa: { name: 'ريال سعودي', short: 'ر.س', countryName: 'المملكة العربية السعودية', lawName: 'نظام العمل السعودي', idLabel: 'رقم الهوية الوطنية / الإقامة' },
    eg: { name: 'جنيه مصري', short: 'ج.م', countryName: 'جمهورية مصر العربية', lawName: 'قانون العمل المصري', idLabel: 'الرقم القومي (14 رقم)' }
  };

  const REASON_LABELS = {
    expiry: 'انتهاء مدة العقد / الاتفاق بالتراضي',
    employer_termination: 'إنهاء الخدمة من قِبل صاحب العمل',
    resignation: 'استقالة الموظف',
    art77: 'إنهاء غير مشروع / المادة 77 (أو تعسفي م 122)',
    art80: 'فسخ تأديبي / المادة 80 (أو م 69)'
  };

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // ==========================================================================
  // Browser Interactive UI Controller
  // ==========================================================================
  function initUI() {
    if (typeof document === 'undefined') return;
    const mount = document.getElementById('calculatorsMount');
    if (!mount) return;

    const STORAGE_KEY = 'cbp_calculators_state';
    const FONT_KEY = 'cbp_preferred_doc_font';
    const ALLOWED_FONTS = {
      'doc-font-naskh': 'نسخ رسمي (Amiri / Naskh)',
      'doc-font-ruqaa': 'رقعة أنيق (Aref Ruqaa)',
      'doc-font-modern': 'حديث واضح (Cairo)'
    };

    const defaultState = {
      activeTab: 'eos',
      country: 'sa',
      docFont: 'doc-font-naskh',
      autoSync: true,
      meta: {
        employeeName: '',
        employeeId: '',
        jobTitle: '',
        companyName: '',
        city: '',
        reportDate: todayISO()
      },
      eos: {
        contractType: 'indefinite',
        reason: 'employer_termination',
        basicSalary: '8000',
        allowances: '2000',
        startDate: '2021-01-01',
        endDate: todayISO(),
        remainingMonths: '0'
      },
      leave: {
        monthlySalary: '10000',
        dayBasis: '30',
        remainingDays: '15'
      },
      overtime: {
        basicSalary: '8000',
        allowances: '2000',
        dailyHours: '8',
        monthDays: '30',
        regularOtHours: '10',
        specialOtHours: '0',
        absenceDays: '0',
        lateHours: '0',
        otherDeductions: '0'
      },
      settlement: {
        eosAmount: '0',
        compensationAmount: '0',
        leaveAmount: '0',
        unpaidSalary: '0',
        overtimeBonus: '0',
        absenceDeduction: '0',
        socialInsurance: '0',
        otherDeductions: '0'
      }
    };

    const SAMPLE_DATA = {
      sa: {
        meta: {
          employeeName: 'فهد سعد الدوسري',
          employeeId: '1093847265',
          jobTitle: 'مهندس مشاريع',
          companyName: 'شركة الآفاق الحديثة للتجارة',
          city: 'الرياض',
          reportDate: todayISO()
        },
        eos: {
          contractType: 'indefinite',
          reason: 'employer_termination',
          basicSalary: '9000',
          allowances: '3000',
          startDate: '2020-01-01',
          endDate: '2026-12-20',
          remainingMonths: '0'
        },
        leave: { monthlySalary: '12000', dayBasis: '30', remainingDays: '21' },
        overtime: { basicSalary: '9000', allowances: '3000', dailyHours: '8', monthDays: '30', regularOtHours: '12', specialOtHours: '4', absenceDays: '1', lateHours: '2', otherDeductions: '0' },
        settlement: { unpaidSalary: '6000', socialInsurance: '0', otherDeductions: '0' }
      },
      eg: {
        meta: {
          employeeName: 'أحمد حسن عبد الرحمن السيد',
          employeeId: '29104150102345',
          jobTitle: 'محاسب مالي أول',
          companyName: 'شركة النيل للحلول المتكاملة',
          city: 'القاهرة',
          reportDate: todayISO()
        },
        eos: {
          contractType: 'fixed',
          reason: 'expiry',
          basicSalary: '18000',
          allowances: '6000',
          startDate: '2021-01-01',
          endDate: '2026-12-20',
          remainingMonths: '0'
        },
        leave: { monthlySalary: '24000', dayBasis: '30', remainingDays: '18' },
        overtime: { basicSalary: '18000', allowances: '6000', dailyHours: '8', monthDays: '30', regularOtHours: '15', specialOtHours: '5', absenceDays: '1', lateHours: '0', otherDeductions: '0' },
        settlement: { unpaidSalary: '12000', socialInsurance: '1200', otherDeductions: '0' }
      }
    };

    function deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    let state = deepClone(defaultState);

    function loadState() {
      try {
        const savedFont = localStorage.getItem(FONT_KEY);
        if (savedFont && ALLOWED_FONTS[savedFont]) {
          state.docFont = savedFont;
        }
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (parsed.country === 'sa' || parsed.country === 'eg') state.country = parsed.country;
            if (['eos', 'leave', 'overtime', 'settlement'].includes(parsed.activeTab)) state.activeTab = parsed.activeTab;
            if (typeof parsed.autoSync === 'boolean') state.autoSync = parsed.autoSync;
            if (parsed.docFont && ALLOWED_FONTS[parsed.docFont]) state.docFont = parsed.docFont;
            if (parsed.meta) state.meta = { ...state.meta, ...parsed.meta };
            if (parsed.eos) state.eos = { ...state.eos, ...parsed.eos };
            if (parsed.leave) state.leave = { ...state.leave, ...parsed.leave };
            if (parsed.overtime) state.overtime = { ...state.overtime, ...parsed.overtime };
            if (parsed.settlement) state.settlement = { ...state.settlement, ...parsed.settlement };
          }
        }
      } catch (e) {
        // ignore storage errors
      }

      const hash = (window.location.hash || '').replace('#', '').trim();
      if (['eos', 'leave', 'overtime', 'settlement'].includes(hash)) {
        state.activeTab = hash;
      }
    }

    let saveTimer = null;
    function saveState() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          localStorage.setItem(FONT_KEY, state.docFont);
        } catch (e) {
          // ignore
        }
      }, 220);
    }

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function toast(msg) {
      if (window.CBP_UI && typeof window.CBP_UI.showToast === 'function') {
        window.CBP_UI.showToast(msg);
      }
    }

    function computeAll() {
      const eosRes = calcEOS({ country: state.country, ...state.eos });
      const leaveRes = calcLeave({ country: state.country, ...state.leave });
      const otRes = calcOvertimeAndDeductions({ country: state.country, ...state.overtime });

      if (state.autoSync) {
        state.settlement.eosAmount = String(eosRes.valid ? eosRes.eosAmount : 0);
        state.settlement.compensationAmount = String(eosRes.valid ? eosRes.compensationAmount : 0);
        state.settlement.leaveAmount = String(leaveRes.total);
        state.settlement.overtimeBonus = String(otRes.overtimeTotal);
        state.settlement.absenceDeduction = String(round2(otRes.absenceDeduction + otRes.lateDeduction));
        if (toNum(otRes.otherDeductions, 0) > 0 && toNum(state.settlement.otherDeductions, 0) === 0) {
          state.settlement.otherDeductions = String(otRes.otherDeductions);
        }
      }

      const settRes = calcFinalSettlement({ country: state.country, ...state.settlement });
      return { eosRes, leaveRes, otRes, settRes };
    }

    function syncInputsFromState() {
      mount.querySelectorAll('[data-bind]').forEach((el) => {
        const path = el.getAttribute('data-bind').split('.');
        const val = path.reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : ''), state);
        if (document.activeElement !== el) {
          if (el.type === 'checkbox') {
            el.checked = Boolean(val);
          } else {
            el.value = String(val);
          }
        }
      });

      const remWrap = document.getElementById('eosRemainingMonthsWrap');
      if (remWrap) {
        remWrap.style.display = (state.country === 'sa' && state.eos.reason === 'art77' && state.eos.contractType === 'fixed')
          ? ''
          : 'none';
      }

      document.querySelectorAll('[data-country-btn]').forEach((btn) => {
        const active = btn.getAttribute('data-country-btn') === state.country;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      document.querySelectorAll('[data-calc-tab]').forEach((btn) => {
        const active = btn.getAttribute('data-calc-tab') === state.activeTab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      document.querySelectorAll('[data-calc-panel]').forEach((panel) => {
        const active = panel.getAttribute('data-calc-panel') === state.activeTab;
        panel.hidden = !active;
        panel.classList.toggle('active', active);
      });

      document.querySelectorAll('[data-calc-font]').forEach((btn) => {
        const active = btn.getAttribute('data-calc-font') === state.docFont;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      const idLabelEl = document.getElementById('metaEmployeeIdLabel');
      if (idLabelEl) idLabelEl.textContent = CURRENCY_META[state.country].idLabel;
    }

    function renderResults(results) {
      const { eosRes, leaveRes, otRes, settRes } = results;
      const cm = CURRENCY_META[state.country];

      // 1. EOS Output
      const eosOut = document.getElementById('eosResults');
      if (eosOut) {
        if (!eosRes.valid) {
          eosOut.innerHTML = `<div class="calc-alert-error">${esc(eosRes.error)}</div>`;
        } else {
          const d = eosRes.duration;
          eosOut.innerHTML = `
            <div class="calc-kpi-grid">
              <div class="calc-kpi-card is-primary">
                <span class="kpi-label">إجمالي المكافأة المستحقة</span>
                <strong class="kpi-value">${fmt(eosRes.eosAmount)} <small>${esc(cm.short)}</small></strong>
                <span class="kpi-sub">نسبة الاستحقاق: ${esc(eosRes.ratioLabel)}</span>
              </div>
              <div class="calc-kpi-card">
                <span class="kpi-label">مدة الخدمة الدقيقة</span>
                <strong class="kpi-value kpi-sm">${d.years} سنة • ${d.months} شهر • ${d.days} يوم</strong>
                <span class="kpi-sub">إجمالي الأيام: ${fmt(d.totalDays, 0)} يوماً</span>
              </div>
              <div class="calc-kpi-card">
                <span class="kpi-label">الأجر الشامل للراتب</span>
                <strong class="kpi-value">${fmt(eosRes.totalWage)} <small>${esc(cm.short)}</small></strong>
                <span class="kpi-sub">الأساسي ${fmt(eosRes.basicSalary)} + البدلات ${fmt(eosRes.allowances)}</span>
              </div>
              ${eosRes.compensationAmount > 0 ? `
                <div class="calc-kpi-card is-gold">
                  <span class="kpi-label">تعويض المادة 77 / الفصل التعسفي</span>
                  <strong class="kpi-value">${fmt(eosRes.compensationAmount)} <small>${esc(cm.short)}</small></strong>
                  <span class="kpi-sub">الإجمالي شامل التعويض: ${fmt(eosRes.totalWithComp)} ${esc(cm.short)}</span>
                </div>` : `
                <div class="calc-kpi-card">
                  <span class="kpi-label">المكافأة الكاملة قبل النسبة</span>
                  <strong class="kpi-value">${fmt(eosRes.fullAward)} <small>${esc(cm.short)}</small></strong>
                  <span class="kpi-sub">أول 5 سنوات: ${fmt(eosRes.first5Award)} | بعدها: ${fmt(eosRes.after5Award)}</span>
                </div>`}
            </div>
            <div class="calc-tafqeet-box">
              <span class="tafqeet-title">التفقيط بالعربي (${eosRes.compensationAmount > 0 ? 'المكافأة + التعويض' : 'المكافأة المستحقة'}):</span>
              <strong>${esc(eosRes.tafqeet)}</strong>
            </div>
            <div class="calc-note-box">${esc(eosRes.legalNote)}</div>
          `;
        }
      }

      // 2. Leave Output
      const leaveOut = document.getElementById('leaveResults');
      if (leaveOut) {
        leaveOut.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi-card is-primary">
              <span class="kpi-label">قيمة بدل الإجازات المستحقة</span>
              <strong class="kpi-value">${fmt(leaveRes.total)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">عن ${fmt(leaveRes.remainingDays, 2)} يوماً متبقياً</span>
            </div>
            <div class="calc-kpi-card">
              <span class="kpi-label">أجر اليوم الواحد</span>
              <strong class="kpi-value">${fmt(leaveRes.dailyRate)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">على أساس قسمة الراتب ÷ ${fmt(leaveRes.dayBasis, 0)} يوماً</span>
            </div>
          </div>
          <div class="calc-tafqeet-box">
            <span class="tafqeet-title">التفقيط بالعربي:</span>
            <strong>${esc(leaveRes.tafqeet)}</strong>
          </div>
        `;
      }

      // 3. Overtime & Deductions Output
      const otOut = document.getElementById('overtimeResults');
      if (otOut) {
        otOut.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi-card is-primary">
              <span class="kpi-label">إجمالي بدل ساعات العمل الإضافي</span>
              <strong class="kpi-value">${fmt(otRes.overtimeTotal)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">عادية: ${fmt(otRes.regularOtTotal)} | ليلية/إجازة: ${fmt(otRes.specialOtTotal)}</span>
            </div>
            <div class="calc-kpi-card is-danger">
              <span class="kpi-label">إجمالي الخصومات والغياب</span>
              <strong class="kpi-value">${fmt(otRes.totalDeductions)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">غياب: ${fmt(otRes.absenceDeduction)} | تأخير: ${fmt(otRes.lateDeduction)}</span>
            </div>
            <div class="calc-kpi-card">
              <span class="kpi-label">سعر الساعة الإضافية (العادية)</span>
              <strong class="kpi-value">${fmt(otRes.regularOtRate)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">الساعة العادية الشاملة: ${fmt(otRes.hourlyTotal)} ${esc(cm.short)}</span>
            </div>
            <div class="calc-kpi-card ${otRes.netImpact >= 0 ? 'is-gold' : 'is-danger'}">
              <span class="kpi-label">صافي أثر الإضافي والخصومات</span>
              <strong class="kpi-value">${fmt(otRes.netImpact)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">${otRes.netImpact >= 0 ? 'صافي إضافة مستحقة' : 'صافي خصم من الراتب'}</span>
            </div>
          </div>
          <div class="calc-tafqeet-box">
            <span class="tafqeet-title">التفقيط بالعربي لصافي الأثر:</span>
            <strong>${esc(otRes.tafqeet)}</strong>
          </div>
          <div class="calc-note-box">${esc(otRes.formulaNote)}</div>
        `;
      }

      // 4. Final Settlement Output
      const settOut = document.getElementById('settlementResults');
      if (settOut) {
        settOut.innerHTML = `
          <div class="calc-kpi-grid">
            <div class="calc-kpi-card is-primary">
              <span class="kpi-label">الصافي النهائي المستحق للموظف</span>
              <strong class="kpi-value">${fmt(settRes.netPayable)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">${settRes.rawNet < 0 ? 'ملاحظة: الخصومات أكبر من المستحقات' : 'بعد طرح جميع الاستقطاعات'}</span>
            </div>
            <div class="calc-kpi-card">
              <span class="kpi-label">إجمالي المستحقات (قبل الخصم)</span>
              <strong class="kpi-value">${fmt(settRes.grossEntitlements)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">مكافأة + تعويض + إجازات + رواتب + إضافي</span>
            </div>
            <div class="calc-kpi-card is-danger">
              <span class="kpi-label">إجمالي الخصومات والاستقطاعات</span>
              <strong class="kpi-value">${fmt(settRes.totalDeductions)} <small>${esc(cm.short)}</small></strong>
              <span class="kpi-sub">غياب + تأمينات + خصومات أخرى</span>
            </div>
          </div>
          <div class="calc-tafqeet-box">
            <span class="tafqeet-title">الصافي النهائي كتابةً (تفقيط تلقائي):</span>
            <strong>${esc(settRes.tafqeet)}</strong>
          </div>
        `;
      }

      // Printable A4 Formal Settlement Report
      renderPrintableReport(results);
    }

    function renderPrintableReport(results) {
      const paper = document.getElementById('calcA4Paper');
      if (!paper) return;
      const { eosRes, leaveRes, otRes, settRes } = results;
      const cm = CURRENCY_META[state.country];
      const m = state.meta;
      const valOrDots = (v) => (v && String(v).trim() !== '' ? esc(String(v).trim()) : '........................');
      const d = eosRes.duration;
      const durText = eosRes.valid
        ? `${d.years} سنة و ${d.months} شهر و ${d.days} يوم (إجمالي ${fmt(d.totalDays, 0)} يوماً)`
        : '—';

      paper.className = `a4-paper font-md ${state.docFont}`;
      paper.innerHTML = `
        <div class="a4-inner-frame multipage calc-report-frame">
          <div class="doc-basmala">بسم الله الرحمن الرحيم</div>

          <header class="doc-header">
            <h2 class="doc-title">تقرير تصفية ومستحقات نهاية الخدمة</h2>
            <div class="doc-subtitle">وفق ${esc(cm.lawName)} (${esc(cm.countryName)}) — تقرير استرشادي رسمي</div>
            <div class="doc-meta-row">
              <span>تاريخ التقرير: <strong>${valOrDots(m.reportDate || todayISO())}</strong></span>
              <span>المدينة: <strong>${valOrDots(m.city)}</strong></span>
              <span>العملة: <strong>${esc(cm.name)} (${esc(cm.short)})</strong></span>
            </div>
          </header>

          <table class="doc-parties-table">
            <thead>
              <tr>
                <th>بيانات الموظف</th>
                <th>بيانات المنشأة / جهة العمل</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div><strong>الاسم الكامل:</strong> ${valOrDots(m.employeeName)}</div>
                  <div><strong>${esc(cm.idLabel)}:</strong> ${valOrDots(m.employeeId)}</div>
                  <div><strong>المسمى الوظيفي:</strong> ${valOrDots(m.jobTitle)}</div>
                </td>
                <td>
                  <div><strong>اسم المنشأة:</strong> ${valOrDots(m.companyName)}</div>
                  <div><strong>نوع العقد:</strong> ${state.eos.contractType === 'fixed' ? 'محدد المدة' : 'غير محدد المدة'}</div>
                  <div><strong>سبب انتهاء الخدمة:</strong> ${esc(REASON_LABELS[state.eos.reason] || state.eos.reason)}</div>
                </td>
              </tr>
            </tbody>
          </table>

          <table class="doc-specs-table calc-report-table">
            <tbody>
              <tr>
                <th>تاريخ بداية الخدمة</th><td>${valOrDots(state.eos.startDate)}</td>
                <th>تاريخ نهاية الخدمة</th><td>${valOrDots(state.eos.endDate)}</td>
              </tr>
              <tr>
                <th>مدة الخدمة الدقيقة</th><td colspan="3"><strong>${esc(durText)}</strong></td>
              </tr>
              <tr>
                <th>الراتب الأساسي</th><td>${fmt(eosRes.basicSalary)} ${esc(cm.short)}</td>
                <th>البدلات الشهرية</th><td>${fmt(eosRes.allowances)} ${esc(cm.short)}</td>
              </tr>
              <tr>
                <th>الأجر الشهري الشامل</th><td><strong>${fmt(eosRes.totalWage)} ${esc(cm.short)}</strong></td>
                <th>نسبة استحقاق المكافأة</th><td><strong>${esc(eosRes.ratioLabel)}</strong></td>
              </tr>
            </tbody>
          </table>

          <table class="calc-breakdown-table calc-report-table">
            <thead>
              <tr>
                <th>البند</th>
                <th>التفاصيل / الملاحظة</th>
                <th>المبلغ (${esc(cm.short)})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>مكافأة نهاية الخدمة</strong></td>
                <td>من أصل مكافأة كاملة (${fmt(eosRes.fullAward)} ${esc(cm.short)}) × ${esc(eosRes.ratioLabel)}</td>
                <td class="num-col is-plus">${fmt(settRes.eosAmount)}</td>
              </tr>
              ${settRes.compensationAmount > 0 ? `
              <tr>
                <td><strong>تعويض المادة 77 / الفصل التعسفي</strong></td>
                <td>تعويض اتفاقي/نظامي محسوب حسب نوع العقد ومدة الخدمة</td>
                <td class="num-col is-plus">${fmt(settRes.compensationAmount)}</td>
              </tr>` : ''}
              <tr>
                <td><strong>بدل الإجازات السنوية</strong></td>
                <td>${fmt(leaveRes.remainingDays, 2)} يوماً × أجر اليوم (${fmt(leaveRes.dailyRate)} ${esc(cm.short)})</td>
                <td class="num-col is-plus">${fmt(settRes.leaveAmount)}</td>
              </tr>
              <tr>
                <td><strong>رواتب متأخرة / مستحقة</strong></td>
                <td>أجور فترات عمل سابقة لم تُصرف</td>
                <td class="num-col is-plus">${fmt(settRes.unpaidSalary)}</td>
              </tr>
              <tr>
                <td><strong>ساعات العمل الإضافي / مكافآت</strong></td>
                <td>إضافي عادي (${fmt(otRes.regularOtHours, 1)} س) + ليل/إجازة (${fmt(otRes.specialOtHours, 1)} س)</td>
                <td class="num-col is-plus">${fmt(settRes.overtimeBonus)}</td>
              </tr>
              <tr class="subtotal-row">
                <td colspan="2"><strong>إجمالي المستحقات (قبل الخصومات)</strong></td>
                <td class="num-col"><strong>${fmt(settRes.grossEntitlements)}</strong></td>
              </tr>
              <tr>
                <td>خصم الغياب والتأخير</td>
                <td>غياب (${fmt(otRes.absenceDays, 1)} يوم) + تأخير (${fmt(otRes.lateHours, 1)} ساعة)</td>
                <td class="num-col is-minus">-${fmt(settRes.absenceDeduction)}</td>
              </tr>
              <tr>
                <td>استقطاع التأمينات الاجتماعية</td>
                <td>حصة الموظف المستحقة إن وجدت</td>
                <td class="num-col is-minus">-${fmt(settRes.socialInsurance)}</td>
              </tr>
              <tr>
                <td>خصومات / سلف / عُهد أخرى</td>
                <td>أي استقطاعات أو مديونيات موثقة</td>
                <td class="num-col is-minus">-${fmt(settRes.otherDeductions)}</td>
              </tr>
              <tr class="subtotal-row">
                <td colspan="2"><strong>إجمالي الخصومات والاستقطاعات</strong></td>
                <td class="num-col is-minus"><strong>-${fmt(settRes.totalDeductions)}</strong></td>
              </tr>
              <tr class="grand-total-row">
                <td colspan="2"><strong>الصافي النهائي المستحق للدفع</strong></td>
                <td class="num-col"><strong>${fmt(settRes.netPayable)} ${esc(cm.short)}</strong></td>
              </tr>
            </tbody>
          </table>

          <div class="doc-extra-box calc-report-totals">
            <div class="doc-article-title">الصافي النهائي كتابةً (التفقيط الرسمي):</div>
            <div><strong>${esc(settRes.tafqeet)}</strong></div>
          </div>

          <div class="doc-signatures">
            <div class="sig-box">
              <h4>إعداد واعتماد الموارد البشرية / صاحب العمل</h4>
              <div class="sig-line">الاسم / الصفة: ............................</div>
              <div class="sig-space"></div>
              <div class="sig-caption">التوقيع والختم</div>
            </div>
            <div class="sig-box">
              <h4>إقرار ومراجعة الموظف</h4>
              <div class="sig-line">الاسم: ${valOrDots(m.employeeName)}</div>
              <div class="sig-space"></div>
              <div class="sig-caption">التوقيع والتاريخ</div>
            </div>
          </div>

          <div class="doc-jurisdiction-note">
            <strong>تنويه قانوني استرشادي:</strong> ${esc(eosRes.legalNote || 'تقرير استرشادي للمراجعة المبدئية ولا يُغني عن مراجعة مختص عمالي أو الجهة الرسمية المختصة.')}
          </div>

          <div class="doc-footer-note">
            تم إعداد هذا التقرير عبر قسم «حاسبات الموظفين ومكافأة نهاية الخدمة» في منصة «صانع العقود والنماذج الرسمية الجاهزة».
          </div>
        </div>
      `;
    }

    function buildSummaryPlainText(results) {
      const { eosRes, leaveRes, otRes, settRes } = results;
      const cm = CURRENCY_META[state.country];
      const d = eosRes.duration;
      const lines = [
        `تقرير مستحقات الموظف ونهاية الخدمة (${cm.lawName})`,
        `التاريخ: ${state.meta.reportDate || todayISO()}${state.meta.employeeName ? ' | الموظف: ' + state.meta.employeeName : ''}${state.meta.companyName ? ' | المنشأة: ' + state.meta.companyName : ''}`,
        '────────────────────────────────',
        eosRes.valid ? `مدة الخدمة: ${d.years} سنة و ${d.months} شهر و ${d.days} يوم` : '',
        `سبب انتهاء الخدمة: ${REASON_LABELS[state.eos.reason] || state.eos.reason}`,
        `نسبة الاستحقاق: ${eosRes.ratioLabel}`,
        `مكافأة نهاية الخدمة: ${fmt(settRes.eosAmount)} ${cm.short}`,
        settRes.compensationAmount > 0 ? `تعويض المادة 77 / الفصل التعسفي: ${fmt(settRes.compensationAmount)} ${cm.short}` : '',
        `بدل الإجازات (${fmt(leaveRes.remainingDays, 2)} يوم): ${fmt(settRes.leaveAmount)} ${cm.short}`,
        `رواتب متأخرة: ${fmt(settRes.unpaidSalary)} ${cm.short}`,
        `ساعات عمل إضافي: ${fmt(settRes.overtimeBonus)} ${cm.short}`,
        `إجمالي المستحقات: ${fmt(settRes.grossEntitlements)} ${cm.short}`,
        `إجمالي الخصومات: ${fmt(settRes.totalDeductions)} ${cm.short}`,
        `الصافي النهائي المستحق: ${fmt(settRes.netPayable)} ${cm.short}`,
        `التفقيط: ${settRes.tafqeet}`,
        '',
        '— أُعدّ عبر: صانع العقود والنماذج الرسمية الجاهزة',
        'https://abuelkher3344-del.github.io/contracts-builder-pro/calculators.html'
      ];
      return lines.filter((l, idx) => l !== '' || idx === 2 || idx === 14).join('\n');
    }

    function createClearanceHandoff() {
      const results = computeAll();
      const { eosRes, leaveRes, otRes, settRes } = results;
      const cm = CURRENCY_META[state.country];
      const detailsParts = [];
      detailsParts.push(`تشمل جميع المستحقات العمالية ونهاية الخدمة حتى تاريخ ${state.eos.endDate || todayISO()}:`);
      detailsParts.push(`• مكافأة نهاية الخدمة: ${fmt(settRes.eosAmount)} ${cm.short} (${eosRes.ratioLabel}).`);
      if (settRes.compensationAmount > 0) {
        detailsParts.push(`• تعويض إنهاء العقد: ${fmt(settRes.compensationAmount)} ${cm.short}.`);
      }
      if (settRes.leaveAmount > 0) {
        detailsParts.push(`• بدل الإجازات السنوية غير المستخدمة (${fmt(leaveRes.remainingDays, 2)} يوماً): ${fmt(settRes.leaveAmount)} ${cm.short}.`);
      }
      if (settRes.unpaidSalary > 0) {
        detailsParts.push(`• رواتب متأخرة مستحقة: ${fmt(settRes.unpaidSalary)} ${cm.short}.`);
      }
      if (settRes.overtimeBonus > 0) {
        detailsParts.push(`• ساعات العمل الإضافي: ${fmt(settRes.overtimeBonus)} ${cm.short}.`);
      }
      if (settRes.totalDeductions > 0) {
        detailsParts.push(`• بعد خصم استقطاعات وغياب وتأمينات بقيمة: ${fmt(settRes.totalDeductions)} ${cm.short}.`);
      }

      const handoff = {
        jurisdiction: state.country,
        values: {
          doc_date: state.meta.reportDate || todayISO(),
          doc_city: state.meta.city || (state.country === 'sa' ? 'الرياض' : 'القاهرة'),
          doc_ref: `CLR-${todayISO().replace(/-/g, '')}`,
          p1_name: state.meta.employeeName || '',
          p1_id: state.meta.employeeId || '',
          p2_name: state.meta.companyName || '',
          relation_type: 'مخالصة مستحقات عمل ونهاية خدمة',
          final_amount: `${fmt(settRes.netPayable)} ${cm.name}`,
          amount_words: settRes.tafqeet,
          payment_method: 'تحويل بنكي',
          settlement_details: detailsParts.join('\n')
        }
      };

      try {
        localStorage.setItem('cbp_calc_to_clearance', JSON.stringify(handoff));
      } catch (e) {
        // ignore
      }
      window.location.href = 'contracts/financial-clearance.html?from=calculators';
    }

    function copySummary() {
      const text = buildSummaryPlainText(computeAll());
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(() => toast('تم نسخ ملخص تقرير المستحقات إلى الحافظة'))
          .catch(() => fallbackCopy(text));
      } else {
        fallbackCopy(text);
      }
    }

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast('تم نسخ ملخص تقرير المستحقات إلى الحافظة');
      } catch (e) {
        toast('تعذر النسخ التلقائي');
      }
      ta.remove();
    }

    function shareWhatsApp() {
      const text = buildSummaryPlainText(computeAll());
      window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
    }

    function updateAll() {
      const results = computeAll();
      syncInputsFromState();
      renderResults(results);
      saveState();
    }

    function renderSkeleton() {
      mount.innerHTML = `
        <div class="calc-shell no-print">
          <!-- Country & Meta Controls -->
          <div class="calc-country-bar">
            <div class="calc-country-group">
              <span class="jurisdiction-label">نظام العمل المعتمد للحساب:</span>
              <div class="jur-segmented" role="group" aria-label="اختيار نظام العمل">
                <button type="button" class="jur-btn" data-country-btn="sa" aria-pressed="true">نظام العمل السعودي (ر.س)</button>
                <button type="button" class="jur-btn" data-country-btn="eg" aria-pressed="false">نظام العمل المصري (ج.م)</button>
              </div>
            </div>
            <div class="calc-quick-tools">
              <button type="button" class="btn btn-gold btn-sm" id="calcFillSampleBtn">تعبئة مثال تجريبي</button>
              <button type="button" class="btn btn-danger-outline btn-sm" id="calcResetBtn">تفريغ وإعادة ضبط</button>
            </div>
          </div>

          <fieldset class="field-group calc-meta-group">
            <legend>بيانات التقرير (تظهر في تقرير PDF والمخالصة النهائية — اختياري)</legend>
            <div class="calc-meta-grid">
              <div class="field-item">
                <label for="cm_name">اسم الموظف</label>
                <input id="cm_name" type="text" data-bind="meta.employeeName" placeholder="الاسم الكامل للموظف">
              </div>
              <div class="field-item">
                <label for="cm_id" id="metaEmployeeIdLabel">رقم الهوية الوطنية / الإقامة</label>
                <input id="cm_id" type="text" data-bind="meta.employeeId" placeholder="رقم الهوية أو الرقم القومي">
              </div>
              <div class="field-item">
                <label for="cm_job">المسمى الوظيفي</label>
                <input id="cm_job" type="text" data-bind="meta.jobTitle" placeholder="مثال: مهندس / محاسب">
              </div>
              <div class="field-item">
                <label for="cm_company">اسم المنشأة / الشركة</label>
                <input id="cm_company" type="text" data-bind="meta.companyName" placeholder="اسم صاحب العمل أو الشركة">
              </div>
              <div class="field-item">
                <label for="cm_city">المدينة</label>
                <input id="cm_city" type="text" data-bind="meta.city" placeholder="الرياض / القاهرة">
              </div>
              <div class="field-item">
                <label for="cm_date">تاريخ التقرير</label>
                <input id="cm_date" type="date" data-bind="meta.reportDate">
              </div>
            </div>
          </fieldset>

          <!-- Tabs Bar -->
          <div class="calc-tabs" role="tablist" aria-label="تبويبات حاسبات الموظفين">
            <button type="button" class="calc-tab-btn" role="tab" data-calc-tab="eos" aria-selected="true">1. مكافأة نهاية الخدمة</button>
            <button type="button" class="calc-tab-btn" role="tab" data-calc-tab="leave" aria-selected="false">2. بدل الإجازات السنوية</button>
            <button type="button" class="calc-tab-btn" role="tab" data-calc-tab="overtime" aria-selected="false">3. الإضافي والخصومات</button>
            <button type="button" class="calc-tab-btn" role="tab" data-calc-tab="settlement" aria-selected="false">4. التصفية النهائية والصافي</button>
          </div>

          <!-- Panel 1: End of Service -->
          <section class="calc-panel" role="tabpanel" data-calc-panel="eos">
            <div class="calc-card">
              <div class="calc-card-head">
                <h2>حاسبة مكافأة نهاية الخدمة</h2>
                <p>حساب دقيق للمدة (سنوات، شهور، أيام)، نسبة الاستحقاق، وتفقيط المبلغ بالعربي مع دعم النظامين السعودي والمصري.</p>
              </div>
              <div class="fields-grid calc-fields-3">
                <div class="field-item">
                  <label for="eos_type">نوع العقد</label>
                  <select id="eos_type" data-bind="eos.contractType">
                    <option value="indefinite">غير محدد المدة</option>
                    <option value="fixed">محدد المدة</option>
                  </select>
                </div>
                <div class="field-item full-span-2">
                  <label for="eos_reason">سبب انتهاء الخدمة</label>
                  <select id="eos_reason" data-bind="eos.reason">
                    <option value="expiry">انتهاء مدة العقد / الاتفاق بالتراضي</option>
                    <option value="employer_termination">إنهاء من صاحب العمل</option>
                    <option value="resignation">استقالة الموظف</option>
                    <option value="art77">المادة 77 (إنهاء غير مشروع / فصل تعسفي م 122)</option>
                    <option value="art80">المادة 80 (فسخ تأديبي / م 69)</option>
                  </select>
                </div>
                <div class="field-item">
                  <label for="eos_basic">الراتب الأساسي الشهري</label>
                  <input id="eos_basic" type="number" min="0" step="any" data-bind="eos.basicSalary" placeholder="مثال: 8000">
                </div>
                <div class="field-item">
                  <label for="eos_allow">إجمالي البدلات الثابتة (سكن/مواصلات/غيرها)</label>
                  <input id="eos_allow" type="number" min="0" step="any" data-bind="eos.allowances" placeholder="مثال: 2000">
                </div>
                <div class="field-item" id="eosRemainingMonthsWrap" style="display:none;">
                  <label for="eos_rem_months">الأشهر المتبقية في العقد المحدد (للمادة 77)</label>
                  <input id="eos_rem_months" type="number" min="0" step="0.5" data-bind="eos.remainingMonths" placeholder="مثال: 6">
                </div>
                <div class="field-item">
                  <label for="eos_start">تاريخ بداية العمل (المباشرة)</label>
                  <input id="eos_start" type="date" data-bind="eos.startDate">
                </div>
                <div class="field-item">
                  <label for="eos_end">تاريخ نهاية الخدمة (آخر يوم عمل)</label>
                  <input id="eos_end" type="date" data-bind="eos.endDate">
                </div>
              </div>
              <div id="eosResults" class="calc-results-area"></div>
            </div>
          </section>

          <!-- Panel 2: Leave Encashment -->
          <section class="calc-panel" role="tabpanel" data-calc-panel="leave" hidden>
            <div class="calc-card">
              <div class="calc-card-head">
                <h2>حاسبة بدل الإجازات السنوية المستحقة</h2>
                <p>احسب قيمة رصيد الإجازات غير المستخدمة بدقة بناءً على الأجر اليومي وعدد الأيام المتبقية.</p>
              </div>
              <div class="fields-grid calc-fields-3">
                <div class="field-item">
                  <label for="lv_salary">الراتب الشهري المعتمد للإجازة (أساسي + بدلات)</label>
                  <input id="lv_salary" type="number" min="0" step="any" data-bind="leave.monthlySalary" placeholder="مثال: 10000">
                </div>
                <div class="field-item">
                  <label for="lv_basis">أساس أيام الشهر</label>
                  <select id="lv_basis" data-bind="leave.dayBasis">
                    <option value="30">30 يوماً (المعيار القياسي)</option>
                    <option value="26">26 يوماً (أيام العمل الفعلية)</option>
                  </select>
                </div>
                <div class="field-item">
                  <label for="lv_days">عدد أيام الإجازة المتبقية وغير المستخدمة</label>
                  <input id="lv_days" type="number" min="0" step="0.5" data-bind="leave.remainingDays" placeholder="مثال: 15">
                </div>
              </div>
              <div class="calc-helper-row">
                <button type="button" class="btn btn-secondary btn-sm" id="copySalaryToLeaveBtn">نسخ الراتب الشامل من حاسبة المكافأة</button>
              </div>
              <div id="leaveResults" class="calc-results-area"></div>
            </div>
          </section>

          <!-- Panel 3: Overtime & Deductions -->
          <section class="calc-panel" role="tabpanel" data-calc-panel="overtime" hidden>
            <div class="calc-card">
              <div class="calc-card-head">
                <h2>حاسبة ساعات العمل الإضافي (Overtime) والخصومات / الغياب</h2>
                <p>احتساب ساعات الإضافي العادية والليلية/الإجازات وخصومات الغياب والتأخير حسب نظام العمل المختار.</p>
              </div>
              <div class="fields-grid calc-fields-3">
                <div class="field-item">
                  <label for="ot_basic">الراتب الأساسي الشهري</label>
                  <input id="ot_basic" type="number" min="0" step="any" data-bind="overtime.basicSalary">
                </div>
                <div class="field-item">
                  <label for="ot_allow">البدلات الشهرية</label>
                  <input id="ot_allow" type="number" min="0" step="any" data-bind="overtime.allowances">
                </div>
                <div class="field-item">
                  <label for="ot_hours">ساعات العمل اليومية</label>
                  <input id="ot_hours" type="number" min="1" max="16" step="0.5" data-bind="overtime.dailyHours">
                </div>
                <div class="field-item">
                  <label for="ot_mdays">أيام الشهر المعتمدة</label>
                  <select id="ot_mdays" data-bind="overtime.monthDays">
                    <option value="30">30 يوماً</option>
                    <option value="26">26 يوماً</option>
                  </select>
                </div>
                <div class="field-item">
                  <label for="ot_reg">ساعات إضافي عادية / نهارية</label>
                  <input id="ot_reg" type="number" min="0" step="0.5" data-bind="overtime.regularOtHours">
                </div>
                <div class="field-item">
                  <label for="ot_spec">ساعات إضافي ليلية / عطلات رسمية</label>
                  <input id="ot_spec" type="number" min="0" step="0.5" data-bind="overtime.specialOtHours">
                </div>
                <div class="field-item">
                  <label for="ot_abs">أيام الغياب بدون عذر</label>
                  <input id="ot_abs" type="number" min="0" step="0.5" data-bind="overtime.absenceDays">
                </div>
                <div class="field-item">
                  <label for="ot_late">ساعات التأخير المستقطعة</label>
                  <input id="ot_late" type="number" min="0" step="0.5" data-bind="overtime.lateHours">
                </div>
                <div class="field-item">
                  <label for="ot_other">خصومات / سلف / جزاءات أخرى</label>
                  <input id="ot_other" type="number" min="0" step="any" data-bind="overtime.otherDeductions">
                </div>
              </div>
              <div class="calc-helper-row">
                <button type="button" class="btn btn-secondary btn-sm" id="copySalaryToOtBtn">نسخ الراتب والبدلات من حاسبة المكافأة</button>
              </div>
              <div id="overtimeResults" class="calc-results-area"></div>
            </div>
          </section>

          <!-- Panel 4: Net Salary & Final Settlement -->
          <section class="calc-panel" role="tabpanel" data-calc-panel="settlement" hidden>
            <div class="calc-card">
              <div class="calc-card-head">
                <h2>حاسبة صافي الراتب ومستحقات التصفية النهائية</h2>
                <p>مكافأة نهاية الخدمة + بدل الإجازات + الرواتب المتأخرة + الإضافي − الخصومات والاستقطاعات = الصافي النهائي المستحق.</p>
              </div>
              <div class="calc-sync-bar">
                <label class="checkbox-label">
                  <input type="checkbox" id="calcAutoSync" data-bind="autoSync">
                  <span>مزامنة تلقائية للأرقام من التبويبات الثلاثة السابقة (مكافأة، إجازات، إضافي وغياب)</span>
                </label>
                <button type="button" class="btn btn-secondary btn-sm" id="syncNowBtn">تحديث من الحاسبات الآن</button>
              </div>
              <div class="fields-grid calc-fields-3">
                <div class="field-item">
                  <label for="st_eos">مكافأة نهاية الخدمة (+)</label>
                  <input id="st_eos" type="number" min="0" step="any" data-bind="settlement.eosAmount">
                </div>
                <div class="field-item">
                  <label for="st_comp">تعويض م 77 / فصل تعسفي (+)</label>
                  <input id="st_comp" type="number" min="0" step="any" data-bind="settlement.compensationAmount">
                </div>
                <div class="field-item">
                  <label for="st_leave">بدل الإجازات السنوية (+)</label>
                  <input id="st_leave" type="number" min="0" step="any" data-bind="settlement.leaveAmount">
                </div>
                <div class="field-item">
                  <label for="st_unpaid">رواتب متأخرة / مستحقة (+)</label>
                  <input id="st_unpaid" type="number" min="0" step="any" data-bind="settlement.unpaidSalary">
                </div>
                <div class="field-item">
                  <label for="st_ot">ساعات إضافي / مكافآت (+)</label>
                  <input id="st_ot" type="number" min="0" step="any" data-bind="settlement.overtimeBonus">
                </div>
                <div class="field-item">
                  <label for="st_abs">خصم الغياب والتأخير (−)</label>
                  <input id="st_abs" type="number" min="0" step="any" data-bind="settlement.absenceDeduction">
                </div>
                <div class="field-item">
                  <label for="st_ins">استقطاع التأمينات الاجتماعية (−)</label>
                  <input id="st_ins" type="number" min="0" step="any" data-bind="settlement.socialInsurance">
                </div>
                <div class="field-item">
                  <label for="st_other">خصومات / سلف / عُهد أخرى (−)</label>
                  <input id="st_other" type="number" min="0" step="any" data-bind="settlement.otherDeductions">
                </div>
              </div>
              <div id="settlementResults" class="calc-results-area"></div>
            </div>
          </section>

          <!-- Shared Main Action Bar -->
          <div class="calc-action-bar">
            <button type="button" class="btn btn-primary" data-calc-action="print">طباعة تقرير المستحقات / حفظ PDF</button>
            <button type="button" class="btn btn-gold" data-calc-action="clearance">إنشاء مخالصة نهائية بهذه الأرقام</button>
            <button type="button" class="btn btn-whatsapp" data-calc-action="whatsapp">مشاركة عبر واتساب</button>
            <button type="button" class="btn btn-secondary" data-calc-action="copy">نسخ ملخص التقرير</button>
          </div>
        </div>

        <!-- Live Printable A4 Settlement Report -->
        <section class="calc-print-section" aria-label="معاينة تقرير المستحقات للطباعة A4">
          <div class="preview-font-bar no-print" role="group" aria-label="اختيار خط تقرير الطباعة">
            <span class="preview-font-label">معاينة التقرير الرسمي A4 للطباعة — خط الورقة:</span>
            <div class="font-segmented">
              <button type="button" class="font-btn" data-calc-font="doc-font-naskh" aria-pressed="true">نسخ رسمي</button>
              <button type="button" class="font-btn" data-calc-font="doc-font-ruqaa" aria-pressed="false">رقعة أنيق</button>
              <button type="button" class="font-btn" data-calc-font="doc-font-modern" aria-pressed="false">حديث واضح</button>
            </div>
          </div>
          <div class="a4-scroll-wrap">
            <article class="a4-paper font-md doc-font-naskh" id="calcA4Paper"></article>
          </div>
        </section>
      `;
    }

    function bindEvents() {
      // Country switcher
      mount.querySelectorAll('[data-country-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-country-btn');
          if (next === 'sa' || next === 'eg') {
            state.country = next;
            updateAll();
            toast(`تم التحويل إلى ${CURRENCY_META[next].lawName}`);
          }
        });
      });

      // Tabs
      mount.querySelectorAll('[data-calc-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-calc-tab');
          state.activeTab = tab;
          if (history.replaceState) {
            history.replaceState(null, '', '#' + tab);
          }
          updateAll();
        });
      });

      // Inputs
      mount.querySelectorAll('[data-bind]').forEach((el) => {
        const eventName = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
        el.addEventListener(eventName, () => {
          const key = el.getAttribute('data-bind');
          const parts = key.split('.');
          if (parts.length === 2) {
            if (el.type === 'checkbox') {
              state[parts[0]][parts[1]] = el.checked;
            } else {
              state[parts[0]][parts[1]] = el.value;
            }
            // If user manually edits a synced settlement field, disable autoSync so their override persists
            if (parts[0] === 'settlement' && ['eosAmount', 'compensationAmount', 'leaveAmount', 'overtimeBonus', 'absenceDeduction'].includes(parts[1])) {
              state.autoSync = false;
            }
          } else if (parts.length === 1) {
            state[parts[0]] = el.type === 'checkbox' ? el.checked : el.value;
          }
          updateAll();
        });
      });

      // Copy salary helpers
      const copyLeaveBtn = document.getElementById('copySalaryToLeaveBtn');
      if (copyLeaveBtn) {
        copyLeaveBtn.addEventListener('click', () => {
          const total = round2(toNum(state.eos.basicSalary, 0) + toNum(state.eos.allowances, 0));
          state.leave.monthlySalary = String(total);
          updateAll();
          toast('تم نسخ الراتب الشامل إلى حاسبة الإجازات');
        });
      }

      const copyOtBtn = document.getElementById('copySalaryToOtBtn');
      if (copyOtBtn) {
        copyOtBtn.addEventListener('click', () => {
          state.overtime.basicSalary = String(toNum(state.eos.basicSalary, 0));
          state.overtime.allowances = String(toNum(state.eos.allowances, 0));
          updateAll();
          toast('تم نسخ الراتب والبدلات إلى حاسبة الإضافي والخصومات');
        });
      }

      const syncNowBtn = document.getElementById('syncNowBtn');
      if (syncNowBtn) {
        syncNowBtn.addEventListener('click', () => {
          state.autoSync = true;
          updateAll();
          toast('تم تحديث جميع الأرقام تلقائياً من الحاسبات السابقة');
        });
      }

      // Sample / Reset
      const sampleBtn = document.getElementById('calcFillSampleBtn');
      if (sampleBtn) {
        sampleBtn.addEventListener('click', () => {
          const s = SAMPLE_DATA[state.country];
          state.meta = deepClone(s.meta);
          state.eos = deepClone(s.eos);
          state.leave = deepClone(s.leave);
          state.overtime = deepClone(s.overtime);
          state.settlement = { ...state.settlement, ...deepClone(s.settlement) };
          state.autoSync = true;
          updateAll();
          toast('تمت تعبئة مثال تجريبي كامل للمعاينة');
        });
      }

      const resetBtn = document.getElementById('calcResetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          const keepCountry = state.country;
          const keepTab = state.activeTab;
          const keepFont = state.docFont;
          state = deepClone(defaultState);
          state.country = keepCountry;
          state.activeTab = keepTab;
          state.docFont = keepFont;
          state.eos.basicSalary = '0';
          state.eos.allowances = '0';
          state.leave.monthlySalary = '0';
          state.leave.remainingDays = '0';
          state.overtime.basicSalary = '0';
          state.overtime.allowances = '0';
          state.overtime.regularOtHours = '0';
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch (e) {
            // ignore
          }
          updateAll();
          toast('تم تفريغ جميع الحقول وإعادة الضبط');
        });
      }

      // Font switcher
      mount.querySelectorAll('[data-calc-font]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextFont = btn.getAttribute('data-calc-font');
          if (ALLOWED_FONTS[nextFont]) {
            state.docFont = nextFont;
            updateAll();
            toast(`تم تغيير خط التقرير إلى: ${ALLOWED_FONTS[nextFont]}`);
          }
        });
      });

      // Actions (including mobile sticky bar outside mount)
      document.querySelectorAll('[data-calc-action="print"]').forEach((b) => b.addEventListener('click', () => window.print()));
      document.querySelectorAll('[data-calc-action="clearance"]').forEach((b) => b.addEventListener('click', createClearanceHandoff));
      document.querySelectorAll('[data-calc-action="whatsapp"]').forEach((b) => b.addEventListener('click', shareWhatsApp));
      document.querySelectorAll('[data-calc-action="copy"]').forEach((b) => b.addEventListener('click', copySummary));
    }

    loadState();
    renderSkeleton();
    bindEvents();
    updateAll();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUI);
    } else {
      initUI();
    }
  }

  return {
    calcServiceDuration,
    calcEOS,
    calcLeave,
    calcOvertimeAndDeductions,
    calcFinalSettlement,
    CURRENCY_META,
    REASON_LABELS
  };
});
