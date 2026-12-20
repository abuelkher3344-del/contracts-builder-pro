/* ============================================================================
   صانع العقود والنماذج الرسمية الجاهزة — Interactive Contract Builder Engine
   - Jurisdiction Switcher: عامة / السعودية / مصر
   - Instant Live A4 Document Preview (XSS-safe escaping)
   - LocalStorage Auto-Save & Draft Restore
   - Print / Clean PDF (@media print) + Copy Text + WhatsApp Share
   - Sample Data Fill + Reset + Mobile Form/Preview Tabs
   ============================================================================ */

(function () {
  'use strict';

  const DATA = window.CONTRACTS_DATA;
  if (!DATA) return;

  const slug = document.body.getAttribute('data-contract-slug');
  if (!slug || !DATA.CONTRACT_MAP[slug]) return;

  const contract = DATA.CONTRACT_MAP[slug];
  const storageKey = 'cbp_draft_' + slug;
  const globalJurKey = 'cbp_preferred_jurisdiction';
  const globalFontKey = 'cbp_preferred_doc_font';

  const ALLOWED_FONTS = {
    'doc-font-naskh': 'نسخ رسمي (Amiri / Naskh)',
    'doc-font-ruqaa': 'رقعة أنيق (Aref Ruqaa)',
    'doc-font-modern': 'حديث واضح (Cairo)'
  };

  const formMount = document.getElementById('builderFormMount');
  const paperEl = document.getElementById('a4Paper');
  const workspaceEl = document.getElementById('builderWorkspace');
  const saveStatusEl = document.getElementById('saveStatusText');

  if (!formMount || !paperEl) return;

  let state = {
    jurisdiction: contract.defaultJurisdiction && DATA.JURISDICTIONS[contract.defaultJurisdiction]
      ? contract.defaultJurisdiction
      : 'general',
    values: {},
    extraClauses: '',
    showBasmala: true,
    showWitnesses: true,
    fontSize: 'font-md',
    docFont: 'doc-font-naskh'
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTimeNow() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function updateSaveStatus(text) {
    if (saveStatusEl) saveStatusEl.textContent = text;
  }

  function toast(msg) {
    if (window.CBP_UI && typeof window.CBP_UI.showToast === 'function') {
      window.CBP_UI.showToast(msg);
    }
  }

  // Load saved draft, calculators handoff, or optional ?demo=sa|eg|general preview param
  function loadInitialState() {
    const params = new URLSearchParams(window.location.search);
    const demoJur = params.get('demo');

    try {
      const savedFont = localStorage.getItem(globalFontKey);
      if (savedFont && ALLOWED_FONTS[savedFont]) {
        state.docFont = savedFont;
      }
    } catch (e) {
      // ignore
    }

    // One-shot handoff from Employee & EOS Calculators -> Financial Clearance
    if (slug === 'financial-clearance' && params.get('from') === 'calculators') {
      try {
        const handoffRaw = localStorage.getItem('cbp_calc_to_clearance');
        if (handoffRaw) {
          const handoff = JSON.parse(handoffRaw);
          if (handoff && typeof handoff === 'object') {
            if (handoff.jurisdiction && DATA.JURISDICTIONS[handoff.jurisdiction]) {
              state.jurisdiction = handoff.jurisdiction;
            }
            if (handoff.values && typeof handoff.values === 'object') {
              state.values = { ...handoff.values };
            }
            state.values.doc_date = state.values.doc_date || DATA.todayISO();
            localStorage.setItem(storageKey, JSON.stringify({
              jurisdiction: state.jurisdiction,
              values: state.values,
              extraClauses: state.extraClauses,
              showBasmala: state.showBasmala,
              showWitnesses: state.showWitnesses,
              fontSize: state.fontSize,
              docFont: state.docFont,
              updatedAt: new Date().toISOString()
            }));
            localStorage.removeItem('cbp_calc_to_clearance');
            updateSaveStatus('تم استيراد أرقام التصفية النهائية');
            setTimeout(() => toast('تم استيراد أرقام التصفية النهائية من حاسبات الموظفين تلقائياً'), 180);
            return;
          }
        }
      } catch (e) {
        // ignore handoff parsing errors
      }
    }

    if (demoJur && DATA.JURISDICTIONS[demoJur] && contract.sampleData && contract.sampleData[demoJur]) {
      state.jurisdiction = demoJur;
      state.values = { ...contract.sampleData[demoJur] };
      updateSaveStatus('معاينة تجريبية جاهزة');
      return;
    }

    try {
      if (contract.defaultJurisdiction && DATA.JURISDICTIONS[contract.defaultJurisdiction]) {
        state.jurisdiction = contract.defaultJurisdiction;
      } else {
        const preferred = localStorage.getItem(globalJurKey);
        if (preferred && DATA.JURISDICTIONS[preferred]) {
          state.jurisdiction = preferred;
        }
      }
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          if (saved.jurisdiction && DATA.JURISDICTIONS[saved.jurisdiction]) {
            state.jurisdiction = saved.jurisdiction;
          }
          if (saved.values && typeof saved.values === 'object') {
            state.values = saved.values;
          }
          if (typeof saved.extraClauses === 'string') state.extraClauses = saved.extraClauses;
          if (typeof saved.showBasmala === 'boolean') state.showBasmala = saved.showBasmala;
          if (typeof saved.showWitnesses === 'boolean') state.showWitnesses = saved.showWitnesses;
          if (saved.fontSize) state.fontSize = saved.fontSize;
          if (saved.docFont && ALLOWED_FONTS[saved.docFont]) state.docFont = saved.docFont;
          updateSaveStatus('تم استرجاع مسودتك المحفوظة');
          return;
        }
      }
    } catch (e) {
      // Ignore storage errors
    }

    state.values.doc_date = state.values.doc_date || DATA.todayISO();
    updateSaveStatus('حفظ تلقائي محلي مفعّل');
  }

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          jurisdiction: state.jurisdiction,
          values: state.values,
          extraClauses: state.extraClauses,
          showBasmala: state.showBasmala,
          showWitnesses: state.showWitnesses,
          fontSize: state.fontSize,
          docFont: state.docFont,
          updatedAt: new Date().toISOString()
        }));
        if (!contract.defaultJurisdiction) {
          localStorage.setItem(globalJurKey, state.jurisdiction);
        }
        localStorage.setItem(globalFontKey, state.docFont);
        updateSaveStatus(`تم الحفظ محلياً ${formatTimeNow()}`);
      } catch (e) {
        updateSaveStatus('الحفظ المحلي غير متاح');
      }
    }, 240);
  }

  function syncFontSwitcherUI() {
    document.querySelectorAll('[data-doc-font]').forEach((btn) => {
      const isActive = btn.getAttribute('data-doc-font') === state.docFont;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function getFieldLabel(field, jur) {
    if (field.labelKey && jur[field.labelKey]) return jur[field.labelKey];
    return field.label;
  }

  // Group fields while preserving order
  function groupFields(fields) {
    const groups = [];
    const map = new Map();
    fields.forEach((f) => {
      const g = f.group || 'بيانات العقد';
      if (!map.has(g)) {
        const entry = { title: g, fields: [] };
        map.set(g, entry);
        groups.push(entry);
      }
      map.get(g).fields.push(f);
    });
    return groups;
  }

  function buildForm() {
    const jur = DATA.JURISDICTIONS[state.jurisdiction];
    const groups = groupFields(contract.fields);

    const jurButtons = Object.values(DATA.JURISDICTIONS).map((j) => {
      const active = j.code === state.jurisdiction ? ' active' : '';
      return `<button type="button" class="jur-btn${active}" data-jur="${j.code}" aria-pressed="${j.code === state.jurisdiction}">${escapeHtml(j.shortLabel)}</button>`;
    }).join('');

    const groupsHtml = groups.map((g) => {
      const fieldsHtml = g.fields.map((f) => {
        const val = state.values[f.id] || '';
        const label = getFieldLabel(f, jur);
        const cls = f.full ? 'field-item full' : 'field-item';
        const inputId = 'fld_' + f.id;

        if (f.type === 'select') {
          const opts = (f.options || []).map((opt) => {
            const sel = val === opt ? ' selected' : '';
            return `<option value="${escapeHtml(opt)}"${sel}>${escapeHtml(opt)}</option>`;
          }).join('');
          return `
            <div class="${cls}">
              <label for="${inputId}">${escapeHtml(label)}</label>
              <select id="${inputId}" data-field-id="${f.id}">
                <option value="">— اختر —</option>
                ${opts}
              </select>
            </div>`;
        }

        if (f.type === 'textarea') {
          return `
            <div class="${cls}">
              <label for="${inputId}">${escapeHtml(label)}</label>
              <textarea id="${inputId}" data-field-id="${f.id}" placeholder="${escapeHtml(f.placeholder || '')}">${escapeHtml(val)}</textarea>
            </div>`;
        }

        const maxAttr = f.maxlength ? ` maxlength="${escapeHtml(f.maxlength)}"` : '';
        const modeAttr = f.inputmode ? ` inputmode="${escapeHtml(f.inputmode)}"` : '';
        const nidHint = f.nid14
          ? `<small class="nid-hint" id="hint_${f.id}"></small>`
          : '';
        return `
          <div class="${cls}">
            <label for="${inputId}">${escapeHtml(label)}</label>
            <input id="${inputId}" type="${escapeHtml(f.type || 'text')}" data-field-id="${f.id}" value="${escapeHtml(val)}" placeholder="${escapeHtml(f.placeholder || '')}"${maxAttr}${modeAttr}>
            ${nidHint}
          </div>`;
      }).join('');

      return `
        <fieldset class="field-group">
          <legend>${escapeHtml(g.title)}</legend>
          <div class="fields-grid">${fieldsHtml}</div>
        </fieldset>`;
    }).join('');

    formMount.innerHTML = `
      <div class="jurisdiction-box">
        <span class="jurisdiction-label">اختر صياغة العقد والمرجعية النظامية:</span>
        <div class="jur-segmented" role="group" aria-label="اختيار الصياغة القانونية">
          ${jurButtons}
        </div>
        <div class="jur-note" id="jurNotePreview">${escapeHtml(contract.jurisdictionNotes[state.jurisdiction] || jur.subtitle)}</div>
      </div>

      <div class="form-quick-actions">
        <button type="button" class="btn btn-gold btn-sm" id="fillSampleBtn">تعبئة بيانات تجريبية</button>
        <button type="button" class="btn btn-danger-outline btn-sm" id="resetFormBtn">تفريغ الحقول / عقد جديد</button>
      </div>

      <form id="contractForm" autocomplete="off">
        ${groupsHtml}

        <fieldset class="field-group">
          <legend>شروط إضافية وخيارات الإخراج</legend>
          <div class="fields-grid">
            <div class="field-item full">
              <label for="fld_extraClauses">شروط أو بنود إضافية مخصصة (اختياري)</label>
              <textarea id="fld_extraClauses" placeholder="اكتب أي شروط خاصة إضافية متفق عليها بين الطرفين...">${escapeHtml(state.extraClauses)}</textarea>
            </div>
          </div>
          <div class="options-row" style="margin-top:12px;">
            <label class="checkbox-label">
              <input type="checkbox" id="optBasmala"${state.showBasmala ? ' checked' : ''}>
              <span>إظهار البسملة</span>
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="optWitnesses"${state.showWitnesses ? ' checked' : ''}>
              <span>خانات الشهود</span>
            </label>
            <div class="font-size-control" role="group" aria-label="حجم خط الطباعة">
              <span>حجم الخط:</span>
              <button type="button" class="size-btn${state.fontSize === 'font-sm' ? ' active' : ''}" data-size="font-sm">صغير</button>
              <button type="button" class="size-btn${state.fontSize === 'font-md' ? ' active' : ''}" data-size="font-md">متوسط</button>
              <button type="button" class="size-btn${state.fontSize === 'font-lg' ? ' active' : ''}" data-size="font-lg">كبير</button>
            </div>
          </div>
        </fieldset>
      </form>
    `;

    bindFormEvents();
  }

  function updateNidHint(fieldId) {
    const hintEl = document.getElementById('hint_' + fieldId);
    if (!hintEl) return;
    const raw = String(state.values[fieldId] || '').trim();
    const taf = window.CBP_TAFQEET;
    const normalized = taf ? taf.normalizeDigits(raw) : raw;
    const digitsOnly = normalized.replace(/\D/g, '');
    if (!raw) {
      hintEl.textContent = '';
      hintEl.className = 'nid-hint';
    } else if (digitsOnly.length === 14 && normalized.length === 14) {
      hintEl.textContent = '✓ رقم قومي صحيح (14 رقماً)';
      hintEl.className = 'nid-hint is-valid';
    } else {
      hintEl.textContent = `أدخلت ${digitsOnly.length} من 14 رقماً للرقم القومي`;
      hintEl.className = 'nid-hint is-warn';
    }
  }

  function applySmartFieldSideEffects(field) {
    if (!field) return;
    const taf = window.CBP_TAFQEET;

    if (field.nid14) {
      updateNidHint(field.id);
    }

    if (field.autoTafqeetTarget && taf) {
      const targetId = field.autoTafqeetTarget;
      const num = taf.parseAmount(state.values[field.id]);
      const curCode = state.jurisdiction === 'sa' ? 'sa' : state.jurisdiction === 'general' ? 'eg' : 'eg';
      const words = Number.isFinite(num) && num >= 0 ? taf.tafqeetCurrency(num, contract.customLayout === 'egypt-apartment-sale' ? 'eg' : curCode) : '';
      state.values[targetId] = words;
      const targetInput = document.getElementById('fld_' + targetId);
      if (targetInput) targetInput.value = words;
    }

    if (field.autoCalcRemaining && taf) {
      const total = taf.parseAmount(state.values.total_price_num);
      const down = taf.parseAmount(state.values.down_payment);
      const remEl = document.getElementById('fld_remaining_amount');
      if (Number.isFinite(total)) {
        const paid = Number.isFinite(down) ? Math.max(0, down) : 0;
        const rem = Math.max(0, total - paid);
        const formatted = rem === 0 ? '0 (مدفوع بالكامل عند التوقيع)' : taf.formatNumber(rem, 2);
        state.values.remaining_amount = formatted;
        if (remEl) remEl.value = formatted;
      }
    }
  }

  function bindFormEvents() {
    const fieldMap = {};
    contract.fields.forEach((f) => {
      fieldMap[f.id] = f;
      if (f.nid14) updateNidHint(f.id);
    });

    // Jurisdiction Switcher
    formMount.querySelectorAll('.jur-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextJur = btn.getAttribute('data-jur');
        if (!nextJur || !DATA.JURISDICTIONS[nextJur]) return;
        state.jurisdiction = nextJur;
        buildForm();
        renderPaper();
        scheduleSave();
        toast(`تم تحويل الصياغة إلى: ${DATA.JURISDICTIONS[nextJur].label}`);
      });
    });

    // Dynamic Inputs
    formMount.querySelectorAll('[data-field-id]').forEach((el) => {
      const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
      const fid = el.getAttribute('data-field-id');
      el.addEventListener(eventName, () => {
        state.values[fid] = el.value;
        applySmartFieldSideEffects(fieldMap[fid]);
        renderPaper();
        scheduleSave();
      });
    });

    // Extra clauses
    const extraEl = document.getElementById('fld_extraClauses');
    if (extraEl) {
      extraEl.addEventListener('input', () => {
        state.extraClauses = extraEl.value;
        renderPaper();
        scheduleSave();
      });
    }

    // Checkboxes
    const basmalaEl = document.getElementById('optBasmala');
    if (basmalaEl) {
      basmalaEl.addEventListener('change', () => {
        state.showBasmala = basmalaEl.checked;
        renderPaper();
        scheduleSave();
      });
    }
    const witEl = document.getElementById('optWitnesses');
    if (witEl) {
      witEl.addEventListener('change', () => {
        state.showWitnesses = witEl.checked;
        renderPaper();
        scheduleSave();
      });
    }

    // Font Size
    formMount.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fontSize = btn.getAttribute('data-size') || 'font-md';
        formMount.querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderPaper();
        scheduleSave();
      });
    });

    // Fill Sample Data
    const fillBtn = document.getElementById('fillSampleBtn');
    if (fillBtn) {
      fillBtn.addEventListener('click', () => {
        const sample = (contract.sampleData && (contract.sampleData[state.jurisdiction] || contract.sampleData.general)) || {};
        state.values = { ...sample };
        buildForm();
        renderPaper();
        scheduleSave();
        toast('تمت تعبئة بيانات تجريبية للمعاينة');
      });
    }

    // Reset Form
    const resetBtn = document.getElementById('resetFormBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.values = {};
        state.extraClauses = '';
        try {
          localStorage.removeItem(storageKey);
        } catch (e) {
          // ignore
        }
        buildForm();
        renderPaper();
        updateSaveStatus('تم المسح — جاهز للطباعة فارغاً');
        toast('تم مسح جميع الحقول وإعادة الضبط');
      });
    }
  }

  function htmlValue(key) {
    const raw = state.values[key];
    if (raw && String(raw).trim() !== '') {
      return `<span class="doc-val">${escapeHtml(String(raw).trim()).replace(/\n/g, '<br>')}</span>`;
    }
    return `<span class="doc-val empty">........................</span>`;
  }

  function plainValue(key) {
    const raw = state.values[key];
    return raw && String(raw).trim() !== '' ? String(raw).trim() : '........................';
  }

  function renderSaudiSanad(jur, extraHtml, witnessesHtml) {
    const rawAmount = state.values.amount_num && String(state.values.amount_num).trim() !== ''
      ? escapeHtml(String(state.values.amount_num).trim())
      : '..................';
    const hijriLine = state.values.hijri_date && String(state.values.hijri_date).trim() !== ''
      ? `<div><strong>الموافق هجرياً:</strong> ${htmlValue('hijri_date')}</div>`
      : `<div><strong>الموافق هجرياً:</strong> ${htmlValue('hijri_date')}</div>`;
    const reasonBlock = `<div><strong>سبب السند / القيمة وصلتنا:</strong> ${htmlValue('reason')}</div>`;
    const noteText = contract.jurisdictionNotes[state.jurisdiction] || 'تنويه قانوني: هذا النموذج استرشادي للتنظيم والصياغة فقط وللمراجعة المختصة.';

    return `
      <div class="a4-inner-frame sanad-frame">
        ${state.showBasmala ? '<div class="doc-basmala">بسم الله الرحمن الرحيم</div>' : ''}

        <header class="doc-header sanad-header">
          <div class="sanad-top-grid">
            <div class="sanad-top-meta">
              <div><strong>مكان الإنشاء:</strong> ${htmlValue('doc_city')}</div>
              <div><strong>تاريخ الإنشاء:</strong> ${htmlValue('doc_date')}</div>
              ${hijriLine}
              <div><strong>رقم السند:</strong> ${htmlValue('doc_ref')}</div>
            </div>
            <div class="sanad-title-col">
              <h2 class="doc-title sanad-title">سند لأمر</h2>
              <div class="doc-subtitle">وفق الشكل التنظيمي المعمول به في المملكة العربية السعودية (نموذج استرشادي)</div>
            </div>
            <div class="sanad-amount-box">
              <span class="sanad-amount-label">المبلغ (ريال سعودي)</span>
              <strong class="sanad-amount-value">${rawAmount}</strong>
              <span class="sanad-amount-currency">ر.س / SAR</span>
            </div>
          </div>
        </header>

        <section class="sanad-promise-box">
          <p class="sanad-promise-text">
            أتعهد أنا الموقع أدناه تعهداً <strong>غير معلق على شرط</strong> بأن أدفع بموجب هذا <strong>السند لأمر</strong> لأمر المستفيد السيد/السادة: ${htmlValue('p2_name')}، رقم الهوية الوطنية / السجل التجاري: ${htmlValue('p2_id')}، مبلغاً وقدره: <strong>${htmlValue('amount_num')}</strong> ريال سعودي (فقط وقدره كتابةً: ${htmlValue('amount_words')} لا غير)، وذلك في موعد الاستحقاق الموافق: ${htmlValue('due_date')}، وفي مكان الوفاء: ${htmlValue('payment_place')}، (${htmlValue('payment_clause')}).
          </p>
          <div class="sanad-reason-row">${reasonBlock}</div>
        </section>

        <table class="doc-parties-table">
          <thead>
            <tr>
              <th>بيانات المحرّر (المدين)</th>
              <th>بيانات المستفيد (الدائن)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div><strong>الاسم الكامل:</strong> ${htmlValue('p1_name')}</div>
                <div><strong>الهوية الوطنية / الإقامة:</strong> ${htmlValue('p1_id')}</div>
                <div><strong>رقم الجوال:</strong> ${htmlValue('p1_phone')}</div>
                <div><strong>العنوان الوطني:</strong> ${htmlValue('p1_address')}</div>
              </td>
              <td>
                <div><strong>الاسم / المنشأة:</strong> ${htmlValue('p2_name')}</div>
                <div><strong>الهوية / السجل التجاري:</strong> ${htmlValue('p2_id')}</div>
                <div><strong>رقم الجوال:</strong> ${htmlValue('p2_phone')}</div>
                <div><strong>العنوان:</strong> ${htmlValue('p2_address')}</div>
              </td>
            </tr>
          </tbody>
        </table>

        ${extraHtml}

        <div class="doc-signatures sanad-sig-row">
          <div class="sig-box sanad-maker-sig">
            <h4>إقرار وتوقيع المحرّر (المدين)</h4>
            <div class="sig-line">الاسم: ${htmlValue('p1_name')}</div>
            <div class="sig-line">رقم الهوية الوطنية / الإقامة: ${htmlValue('p1_id')}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">توقيع المحرّر / البصمة / الختم</div>
          </div>
          <div class="sig-box">
            <h4>ختم أو استلام المستفيد (اختياري)</h4>
            <div class="sig-line">الاسم: ${htmlValue('p2_name')}</div>
            <div class="sig-line">تاريخ التحرير: ${htmlValue('doc_date')}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">توقيع / ختم المستفيد</div>
          </div>
        </div>

        ${witnessesHtml}

        <div class="doc-jurisdiction-note"><strong>تنويه قانوني:</strong> ${escapeHtml(noteText)}</div>

        <div class="doc-footer-note">
          تم إنشاء هذه الوثيقة الاسترشادية عبر منصة «${escapeHtml(DATA.SITE_CONFIG.name)}» — نموذج استرشادي للمراجعة المختصة ولا يُغني عن منصة «نافذ» المعتمدة.
        </div>
      </div>
    `;
  }

  function renderEgyptAmana(jur, extraHtml, witnessesHtml) {
    const noteText = contract.jurisdictionNotes[state.jurisdiction] || 'تنويه قانوني: هذا النموذج استرشادي للتنظيم فقط ولا يُغني عن استشارة محامٍ مختص.';

    return `
      <div class="a4-inner-frame amana-frame">
        ${state.showBasmala ? '<div class="doc-basmala">بسم الله الرحمن الرحيم</div>' : ''}

        <header class="doc-header">
          <h2 class="doc-title amana-title">إيصال أمانة</h2>
          <div class="doc-subtitle">صياغة رسمية مصرية معتادة — نموذج استرشادي</div>
          <div class="doc-meta-row">
            <span>تحريراً في: ${htmlValue('doc_date')}</span>
            <span>المحافظة / المدينة: ${htmlValue('doc_city')}</span>
            <span>رقم الإيصال: ${htmlValue('doc_ref')}</span>
          </div>
        </header>

        <section class="amana-body">
          <p class="amana-text">
            أقرّ أنا / ${htmlValue('p1_name')}<br>
            المقيم في / ${htmlValue('p1_address')}<br>
            وأحمل بطاقة رقم قومي / ${htmlValue('p1_id')} &nbsp;—&nbsp; رقم الهاتف / ${htmlValue('p1_phone')}<br>
            بأنني قد استلمت من السيد / ${htmlValue('p2_name')} (المقيم في: ${htmlValue('p2_address')} — رقم قومي: ${htmlValue('p2_id')})<br>
            مبلغاً وقدره / <strong>${htmlValue('amount_num')}</strong> (فقط وقدره كتابةً: ${htmlValue('amount_words')} لا غير)<br>
            وذلك على سبيل الأمانة لتوصيله وتسليمه إلى السيد / ${htmlValue('third_party_name')} (المقيم في: ${htmlValue('third_party_address')} — رقم قومي: ${htmlValue('third_party_id')})، وفي حالة عدم توصيله أكون خائناً للأمانة وأتحمل كافة المسؤولية المدنية والجنائية المترتبة على ذلك.<br>
            <strong>وهذا إيصال مني بالاستلام.</strong>
          </p>
        </section>

        ${extraHtml}

        <div class="amana-sig-grid">
          <div class="sig-box amana-maker-box">
            <h4>المُقِر بما فيه (المستلِم)</h4>
            <div class="sig-line">الاسم الرباعي: ${htmlValue('p1_name')}</div>
            <div class="sig-line">الرقم القومي: ${htmlValue('p1_id')}</div>
            <div class="sig-line">التاريخ: ${htmlValue('doc_date')}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">التوقيع</div>
          </div>
          <div class="sig-box thumbprint-box-wrap">
            <h4>بصمة الإبهام</h4>
            <div class="thumbprint-box" aria-label="خانة بصمة الإبهام">
              <span>بصمة إبهام اليد اليمنى للمُقِر</span>
            </div>
          </div>
        </div>

        ${witnessesHtml}

        <div class="doc-jurisdiction-note"><strong>تنويه قانوني مهم:</strong> ${escapeHtml(noteText)}</div>

        <div class="doc-footer-note">
          تم إنشاء هذه الوثيقة الاسترشادية عبر منصة «${escapeHtml(DATA.SITE_CONFIG.name)}» — نموذج استرشادي للمراجعة القانونية المختصة، ويُرجى عدم ترك أي خانة فارغة عند التوقيع.
        </div>
      </div>
    `;
  }

  function renderEgyptApartmentSale(jur, extraHtml, witnessesHtml) {
    const taf = window.CBP_TAFQEET;
    const noteText = contract.jurisdictionNotes[state.jurisdiction] || contract.jurisdictionNotes.eg || '';

    const totalNum = taf ? taf.parseAmount(state.values.total_price_num) : NaN;
    const downNum = taf ? taf.parseAmount(state.values.down_payment) : NaN;
    const totalFormatted = Number.isFinite(totalNum) ? `${escapeHtml(taf.formatNumber(totalNum, 2))} جنيه مصري` : null;
    const downFormatted = Number.isFinite(downNum) ? `${escapeHtml(taf.formatNumber(downNum, 2))} جنيه مصري` : null;
    const downWords = Number.isFinite(downNum) ? taf.tafqeetCurrency(downNum, 'eg') : '';
    const remRaw = state.values.remaining_amount && String(state.values.remaining_amount).trim() !== ''
      ? escapeHtml(String(state.values.remaining_amount).trim())
      : (Number.isFinite(totalNum) && Number.isFinite(downNum) ? escapeHtml(taf.formatNumber(Math.max(0, totalNum - downNum), 2)) : '');
    const remNumVal = taf ? taf.parseAmount(remRaw) : NaN;
    const remWords = Number.isFinite(remNumVal) && remNumVal > 0 ? taf.tafqeetCurrency(remNumVal, 'eg') : '';

    const utilitiesDefault = 'يلتزم الطرف الأول (البائع) بسداد كافة مستحقات وفواتير الكهرباء والمياه والغاز الطبيعي ومصاريف الصيانة واتحاد الشاغلين والضريبة العقارية المستحقة على الشقة حتى تاريخ التسليم الفعلي، وتنتقل جميعها على عاتق الطرف الثاني (المشتري) اعتباراً من تاريخ الاستلام، مع التزام البائع بالتنازل عن عدادات المرافق لصالح المشتري أو تقديم ما يفيد السداد.';
    const utilitiesHtml = state.values.utilities_clause && String(state.values.utilities_clause).trim() !== ''
      ? `<span class="doc-val">${escapeHtml(String(state.values.utilities_clause).trim()).replace(/\n/g, '<br>')}</span>`
      : utilitiesDefault;

    const courtHtml = state.values.competent_court && String(state.values.competent_court).trim() !== ''
      ? htmlValue('competent_court')
      : '<span class="doc-val">المحاكم المصرية المختصة بدائرة موقع العقار</span>';

    const docDateDisplay = state.values.doc_date && String(state.values.doc_date).trim() !== ''
      ? htmlValue('doc_date')
      : `<span class="doc-val">${escapeHtml(DATA.todayISO())}</span>`;

    return `
      <div class="a4-inner-frame egypt-sale-frame multipage">
        ${state.showBasmala ? '<div class="doc-basmala">بسم الله الرحمن الرحيم</div>' : ''}

        <header class="doc-header">
          <h2 class="doc-title">عقد بيع وتمليك شقة سكنية</h2>
          <div class="doc-subtitle">وفق أحكام القانون المدني والعرف العقاري بجمهورية مصر العربية — نموذج استرشادي</div>
          <div class="doc-meta-row">
            <span>تحريراً في: ${docDateDisplay}</span>
            <span>المحافظة / المدينة: ${htmlValue('doc_city')}</span>
            <span>الرقم المرجعي: ${htmlValue('doc_ref')}</span>
          </div>
        </header>

        <p class="doc-preamble">
          إنه في يوم ${docDateDisplay}، بمدينة ${htmlValue('doc_city')}، وبكامل الأهلية المعتبرة قانوناً للتعاقد والتصرف، تحرّر هذا العقد بين كلٍّ من الطرف الأول (البائع) والطرف الثاني (المشتري) الموضحة بياناتهما أدناه، وذلك بعد أن أقرّ الطرفان بخلو إرادتهما من أي عيب من عيوب الرضا، واتفقا على بيع وتمليك الشقة السكنية الموصوفة بهذا العقد وفقاً للتمهيد والبنود التالية:
        </p>

        <table class="doc-parties-table">
          <thead>
            <tr>
              <th>الطرف الأول (البائع)</th>
              <th>الطرف الثاني (المشتري)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div><strong>الاسم الرباعي:</strong> ${htmlValue('p1_name')}</div>
                <div><strong>الرقم القومي (14 رقم):</strong> ${htmlValue('p1_id')}</div>
                <div><strong>رقم الهاتف:</strong> ${htmlValue('p1_phone')}</div>
                <div><strong>محل الإقامة:</strong> ${htmlValue('p1_address')}</div>
              </td>
              <td>
                <div><strong>الاسم الرباعي:</strong> ${htmlValue('p2_name')}</div>
                <div><strong>الرقم القومي (14 رقم):</strong> ${htmlValue('p2_id')}</div>
                <div><strong>رقم الهاتف:</strong> ${htmlValue('p2_phone')}</div>
                <div><strong>محل الإقامة:</strong> ${htmlValue('p2_address')}</div>
              </td>
            </tr>
          </tbody>
        </table>

        <section class="doc-articles">
          <div class="doc-article">
            <div class="doc-article-title">تمهيد:</div>
            <span>يُعدّ هذا التمهيد وبيانات الطرفين جزءاً لا يتجزأ من هذا العقد ومتمماً ومكملاً لجميع بنوده.</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند الأول — وصف الشقة المبيعة والحدود الأربعة:</div>
            <span>باع وأسقط وتنازل الطرف الأول (البائع) بكافة الضمانات الفعلية والقانونية إلى الطرف الثاني (المشتري) القابل لذلك، كامل الشقة السكنية الموضحة أوصافها وحدودها على النحو التالي:</span>
            <table class="doc-specs-table">
              <tbody>
                <tr>
                  <th>المحافظة</th><td>${htmlValue('apt_governorate')}</td>
                  <th>المدينة / الحي</th><td>${htmlValue('apt_district')}</td>
                </tr>
                <tr>
                  <th>الشارع</th><td>${htmlValue('apt_street')}</td>
                  <th>رقم العقار</th><td>${htmlValue('apt_building_no')}</td>
                </tr>
                <tr>
                  <th>الدور</th><td>${htmlValue('apt_floor')}</td>
                  <th>رقم الشقة</th><td>${htmlValue('apt_number')}</td>
                </tr>
                <tr>
                  <th>المساحة بالمتر المربع</th><td>${htmlValue('apt_area')}</td>
                  <th>حالة التشطيب</th><td>${htmlValue('apt_finishing')}</td>
                </tr>
                <tr>
                  <th>عدد الغرف والمشتملات</th><td colspan="3">${htmlValue('apt_rooms')}</td>
                </tr>
              </tbody>
            </table>
            <div class="doc-bounds-grid">
              <div><strong>الحد البحري:</strong> ${htmlValue('bound_north')}</div>
              <div><strong>الحد القبلي:</strong> ${htmlValue('bound_south')}</div>
              <div><strong>الحد الشرقي:</strong> ${htmlValue('bound_east')}</div>
              <div><strong>الحد الغربي:</strong> ${htmlValue('bound_west')}</div>
            </div>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند الثاني — حصة الأرض والأجزاء المشتركة وسند الملكية:</div>
            <span>يشمل هذا البيع حصة الشقة في الأرض المقام عليها العقار على المشاع بواقع (${htmlValue('land_share')})، وكذا نسبة المرافق والسطح والمناور والمدخل والسلم والمصعد والأجزاء المشتركة للعقار بواقع (${htmlValue('common_parts')}). ويُقرّ البائع بأن ملكية الشقة المبيعة قد آلت إليه بموجب: ${htmlValue('ownership_chain')}.</span>
          </div>

          <div class="doc-article doc-payment-box">
            <div class="doc-article-title">البند الثالث — الثمن الإجمالي وطريقة السداد وجدول الأقساط:</div>
            <span>تمّ هذا البيع نظير ثمن إجمالي وجزافي قدره: <strong>${totalFormatted ? `<span class="doc-val">${totalFormatted}</span>` : htmlValue('total_price_num')}</strong> (${htmlValue('total_price_words')}).</span>
            <div class="doc-payment-rows">
              <div><strong>المبلغ المدفوع عند التوقيع (المقدم):</strong> ${downFormatted ? `<span class="doc-val">${downFormatted}</span>` : htmlValue('down_payment')}${downWords ? ` <span class="doc-inline-tafqeet">(${escapeHtml(downWords)})</span>` : ''} — ويُعدّ توقيع البائع على هذا العقد إيصالاً باستلامه.</div>
              <div><strong>المبلغ المتبقي من الثمن:</strong> ${remRaw ? `<span class="doc-val">${remRaw}${Number.isFinite(remNumVal) && remNumVal > 0 ? ' جنيه مصري' : ''}</span>` : htmlValue('remaining_amount')}${remWords ? ` <span class="doc-inline-tafqeet">(${escapeHtml(remWords)})</span>` : ''}.</div>
              <div><strong>جدول الأقساط ومواعيد الاستحقاق:</strong> ${htmlValue('installments_schedule')}</div>
            </div>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند الرابع — التسليم والحيازة والمعاينة التامة:</div>
            <span>يُقرّ الطرف الثاني (المشتري) بأنه عاين الشقة المبيعة المعاينة التامة النافية للجهالة شرعاً وقانوناً وقَبِلَ بحالتها الراهنة. ويلتزم الطرف الأول بتسليم الشقة والمفاتيح خالية من الشواغل والأمتعة والأشخاص في موعد: (${htmlValue('handover_date')}).</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند الخامس — الضمان وعدم التعرض وخلو الشقة من الرهون والمنازعات:</div>
            <span>يضمن الطرف الأول (البائع) عدم التعرض المادي والقانوني للمشتري، ويُقرّ بخلو الشقة المبيعة وحصتها في الأرض من كافة الحقوق العينية الأصلية والتبعية، ومن أي رهن رسمي أو حيازي أو حق امتياز أو حجز إداري أو قضائي أو ديون أو منازعات قضائية أو قرارات إزالة أو مخالفات بناء، وأنه لم يسبق له التصرف فيها أو بيعها أو التنازل عنها للغير. وفي حالة ظهور أي تعرض أو استحقاق يلتزم البائع برد كامل المبالغ المدفوعة مع التعويض القانوني المناسب.</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند السادس — سداد المرافق (كهرباء، مياه، غاز، صيانة):</div>
            <span>${utilitiesHtml}</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند السابع — نقل الملكية والتوقيع أمام الجهات الرسمية:</div>
            <span>يلتزم البائع بتسليم صور سندات الملكية ورخصة البناء، والحضور أمام الشهر العقاري أو المحكمة المختصة للتوقيع على العقد النهائي أو إصدار توكيل رسمي خاص بالبيع للنفس وللغير والتعامل مع المرافق والجهات الرسمية، متى طلب المشتري ذلك وبعد سداد كامل الثمن المتفق عليه، وتكون مصروفات التسجيل والشهر العقاري على عاتق المشتري ما لم يُتفق على خلافه.</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند الثامن — الشرط الجزائي:</div>
            <span>في حالة إخلال أو عدول أي من الطرفين عن تنفيذ أي التزام من التزاماته الجوهرية بهذا العقد دون سبب قانوني مشروع وبعد إخطاره رسمياً، يلتزم بدفع شرط جزائي اتفاقي وقدره (${htmlValue('penalty_amount')}) للطرف الآخر تعويضاً نهائياً غير خاضع لإنقاص، فضلاً عن حق الطرف الملتزم في طلب الفسخ أو التنفيذ العيني.</span>
          </div>

          <div class="doc-article">
            <div class="doc-article-title">البند التاسع — الاختصاص القضائي ونسخ العقد:</div>
            <span>يخضع هذا العقد لأحكام القانون المدني المصري والقوانين المكملة له، وتختص (${courtHtml}) وحدها دون غيرها بالفصل في أي نزاع قد ينشأ عن تفسير أو تنفيذ أي بند من بنوده. وقد حُرّر هذا العقد من نسختين أصليتين بيد كل طرف نسخة للعمل بموجبها عند اللزوم.</span>
          </div>
        </section>

        ${extraHtml}

        <div class="doc-signatures">
          <div class="sig-box">
            <h4>الطرف الأول (البائع)</h4>
            <div class="sig-line">الاسم الرباعي: ${htmlValue('p1_name')}</div>
            <div class="sig-line">الرقم القومي: ${htmlValue('p1_id')}</div>
            <div class="sig-line">التاريخ: ${docDateDisplay}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">توقيع البائع / البصمة</div>
          </div>
          <div class="sig-box">
            <h4>الطرف الثاني (المشتري)</h4>
            <div class="sig-line">الاسم الرباعي: ${htmlValue('p2_name')}</div>
            <div class="sig-line">الرقم القومي: ${htmlValue('p2_id')}</div>
            <div class="sig-line">التاريخ: ${docDateDisplay}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">توقيع المشتري / البصمة</div>
          </div>
        </div>

        ${witnessesHtml}

        ${noteText ? `<div class="doc-jurisdiction-note"><strong>تنويه قانوني مهم:</strong> ${escapeHtml(noteText)}</div>` : ''}

        <div class="doc-footer-note">
          تم إنشاء هذه الوثيقة الاسترشادية عبر منصة «${escapeHtml(DATA.SITE_CONFIG.name)}» — نموذج استرشادي مضبوط وفق القانون والعرف العقاري في مصر، ويُنصح بمراجعة محامٍ مختص قبل التوقيع والتسجيل بالشهر العقاري.
        </div>
      </div>
    `;
  }

  function renderPaper() {
    const jur = DATA.JURISDICTIONS[state.jurisdiction];
    paperEl.className = `a4-paper ${state.fontSize} ${state.docFont}`;

    const extraHtml = state.extraClauses && state.extraClauses.trim() !== ''
      ? `<div class="doc-extra-box">
           <div class="doc-article-title">شروط وبنود إضافية متفق عليها:</div>
           <div>${escapeHtml(state.extraClauses.trim()).replace(/\n/g, '<br>')}</div>
         </div>`
      : '';

    const witnessIdLabel = (contract.customLayout === 'egypt-amana' || contract.customLayout === 'egypt-apartment-sale')
      ? 'الرقم القومي'
      : contract.customLayout === 'saudi-sanad'
        ? 'رقم الهوية / الإقامة'
        : jur.idLabel;

    const witnessesHtml = state.showWitnesses
      ? `<div class="doc-witnesses">
           <div class="sig-box">
             <h4>الشاهد الأول</h4>
             <div class="sig-line">الاسم: .................................</div>
             <div class="sig-line">${escapeHtml(witnessIdLabel)}: ...................</div>
             <div class="sig-space"></div>
             <div class="sig-caption">التوقيع</div>
           </div>
           <div class="sig-box">
             <h4>الشاهد الثاني</h4>
             <div class="sig-line">الاسم: .................................</div>
             <div class="sig-line">${escapeHtml(witnessIdLabel)}: ...................</div>
             <div class="sig-space"></div>
             <div class="sig-caption">التوقيع</div>
           </div>
         </div>`
      : '';

    if (contract.customLayout === 'saudi-sanad') {
      paperEl.innerHTML = renderSaudiSanad(jur, extraHtml, witnessesHtml);
      syncFontSwitcherUI();
      return;
    }

    if (contract.customLayout === 'egypt-amana') {
      paperEl.innerHTML = renderEgyptAmana(jur, extraHtml, witnessesHtml);
      syncFontSwitcherUI();
      return;
    }

    if (contract.customLayout === 'egypt-apartment-sale') {
      paperEl.innerHTML = renderEgyptApartmentSale(jur, extraHtml, witnessesHtml);
      syncFontSwitcherUI();
      return;
    }

    const articles = contract.articles(htmlValue, jur);
    const preambleHtml = contract.preamble(htmlValue, jur);
    const noteText = contract.jurisdictionNotes[state.jurisdiction] || '';

    const p1Name = htmlValue('p1_name');
    const p1Id = htmlValue('p1_id');
    const p1Phone = htmlValue('p1_phone');
    const p1Addr = htmlValue('p1_address');
    const p2Name = htmlValue('p2_name');
    const p2Id = htmlValue('p2_id');
    const p2Phone = htmlValue('p2_phone');
    const p2Addr = htmlValue('p2_address');

    paperEl.innerHTML = `
      <div class="a4-inner-frame">
        ${state.showBasmala ? '<div class="doc-basmala">بسم الله الرحمن الرحيم</div>' : ''}

        <header class="doc-header">
          <h2 class="doc-title">${escapeHtml(contract.title)}</h2>
          <div class="doc-subtitle">${escapeHtml(jur.subtitle)}</div>
          <div class="doc-meta-row">
            <span>التاريخ: ${htmlValue('doc_date')}</span>
            <span>المدينة: ${htmlValue('doc_city')}</span>
            <span>الرقم المرجعي: ${htmlValue('doc_ref')}</span>
          </div>
        </header>

        <p class="doc-preamble">${preambleHtml}</p>

        <table class="doc-parties-table">
          <thead>
            <tr>
              <th>${escapeHtml(contract.party1Label)}</th>
              <th>${escapeHtml(contract.party2Label)}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div><strong>الاسم:</strong> ${p1Name}</div>
                <div><strong>${escapeHtml(jur.idLabel)}:</strong> ${p1Id}</div>
                <div><strong>الجوال:</strong> ${p1Phone}</div>
                <div><strong>العنوان:</strong> ${p1Addr}</div>
              </td>
              <td>
                <div><strong>الاسم:</strong> ${p2Name}</div>
                <div><strong>${escapeHtml(jur.idLabel)}:</strong> ${p2Id}</div>
                <div><strong>الجوال:</strong> ${p2Phone}</div>
                <div><strong>العنوان:</strong> ${p2Addr}</div>
              </td>
            </tr>
          </tbody>
        </table>

        <section class="doc-articles">
          ${articles.map((a) => `
            <div class="doc-article">
              <div class="doc-article-title">${escapeHtml(a.title)}:</div>
              <span>${a.text}</span>
            </div>
          `).join('')}
        </section>

        ${extraHtml}

        ${noteText ? `<div class="doc-jurisdiction-note"><strong>ملاحظة استرشادية:</strong> ${escapeHtml(noteText)}</div>` : ''}

        <div class="doc-signatures">
          <div class="sig-box">
            <h4>${escapeHtml(contract.party1Label)}</h4>
            <div class="sig-line">الاسم: ${p1Name}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">التوقيع / الختم</div>
          </div>
          <div class="sig-box">
            <h4>${escapeHtml(contract.party2Label)}</h4>
            <div class="sig-line">الاسم: ${p2Name}</div>
            <div class="sig-space"></div>
            <div class="sig-caption">التوقيع / الختم</div>
          </div>
        </div>

        ${witnessesHtml}

        <div class="doc-footer-note">
          تم إنشاء هذه الوثيقة الاسترشادية عبر منصة «${escapeHtml(DATA.SITE_CONFIG.name)}» — يُنصح بمراجعة المختصين وتوثيق العقود الرسمية لدى الجهات المعتمدة.
        </div>
      </div>
    `;
    syncFontSwitcherUI();
  }

  function buildPlainText() {
    const jur = DATA.JURISDICTIONS[state.jurisdiction];
    const lines = [];
    if (state.showBasmala) lines.push('بسم الله الرحمن الرحيم', '');

    if (contract.customLayout === 'saudi-sanad') {
      lines.push('سند لأمر (المملكة العربية السعودية — نموذج استرشادي)');
      lines.push(`مكان الإنشاء: ${plainValue('doc_city')} | تاريخ الإنشاء: ${plainValue('doc_date')} | هجري: ${plainValue('hijri_date')} | رقم السند: ${plainValue('doc_ref')}`);
      lines.push(`المبلغ: ${plainValue('amount_num')} ريال سعودي`);
      lines.push('────────────────────────────────');
      lines.push(`أتعهد أنا الموقع أدناه تعهداً غير معلق على شرط بأن أدفع بموجب هذا السند لأمر لأمر المستفيد السيد/السادة: ${plainValue('p2_name')}، هوية/سجل رقم: ${plainValue('p2_id')}، مبلغاً وقدره: ${plainValue('amount_num')} ريال سعودي (فقط وقدره كتابةً: ${plainValue('amount_words')} لا غير)، وذلك في موعد الاستحقاق الموافق: ${plainValue('due_date')}، وفي مكان الوفاء: ${plainValue('payment_place')}، (${plainValue('payment_clause')}).`);
      lines.push(`سبب السند / القيمة وصلتنا: ${plainValue('reason')}`, '');
      lines.push(`[المحرّر (المدين)] الاسم: ${plainValue('p1_name')} | الهوية/الإقامة: ${plainValue('p1_id')} | الجوال: ${plainValue('p1_phone')} | العنوان: ${plainValue('p1_address')}`);
      lines.push(`[المستفيد (الدائن)] الاسم: ${plainValue('p2_name')} | الهوية/السجل: ${plainValue('p2_id')} | الجوال: ${plainValue('p2_phone')} | العنوان: ${plainValue('p2_address')}`, '');
      if (state.extraClauses && state.extraClauses.trim() !== '') {
        lines.push('شروط وبنود إضافية متفق عليها:', state.extraClauses.trim(), '');
      }
      lines.push('توقيع المحرّر (المدين): ...................');
      if (state.showWitnesses) {
        lines.push('الشاهد الأول: ................... | التوقيع: ...................');
        lines.push('الشاهد الثاني: ................... | التوقيع: ...................');
      }
      lines.push('', 'تنويه قانوني: نموذج استرشادي للمراجعة المختصة ولا يُغني عن منصة «نافذ» المعتمدة.');
      lines.push(`— أُعدّ عبر: ${DATA.SITE_CONFIG.name}`, `${DATA.SITE_CONFIG.baseUrl}/contracts/${slug}.html`);
      return lines.join('\n');
    }

    if (contract.customLayout === 'egypt-amana') {
      lines.push('إيصال أمانة (صياغة رسمية مصرية — نموذج استرشادي)');
      lines.push(`التاريخ: ${plainValue('doc_date')} | المحافظة: ${plainValue('doc_city')} | رقم الإيصال: ${plainValue('doc_ref')}`);
      lines.push('────────────────────────────────');
      lines.push(`أقرّ أنا / ${plainValue('p1_name')} المقيم في / ${plainValue('p1_address')} وأحمل بطاقة رقم قومي / ${plainValue('p1_id')} (هاتف: ${plainValue('p1_phone')})، بأنني قد استلمت من السيد / ${plainValue('p2_name')} (رقم قومي: ${plainValue('p2_id')} — المقيم في: ${plainValue('p2_address')}) مبلغاً وقدره / ${plainValue('amount_num')} (فقط: ${plainValue('amount_words')} لا غير)، وذلك على سبيل الأمانة لتوصيله وتسليمه إلى السيد / ${plainValue('third_party_name')} (المقيم في: ${plainValue('third_party_address')} — رقم قومي: ${plainValue('third_party_id')})، وفي حالة عدم توصيله أكون خائناً للأمانة وأتحمل كافة المسؤولية المدنية والجنائية المترتبة على ذلك، وهذا إيصال مني بالاستلام.`, '');
      if (state.extraClauses && state.extraClauses.trim() !== '') {
        lines.push('شروط وبنود إضافية متفق عليها:', state.extraClauses.trim(), '');
      }
      lines.push(`توقيع المُقِر بما فيه: ................... | بصمة الإبهام: [      ]`);
      if (state.showWitnesses) {
        lines.push('الشاهد الأول: ................... | الرقم القومي: ................... | التوقيع: ...................');
        lines.push('الشاهد الثاني: ................... | الرقم القومي: ................... | التوقيع: ...................');
      }
      lines.push('', 'تنويه قانوني: نموذج استرشادي للمراجعة القانونية المختصة، ويُرجى عدم ترك أي خانة فارغة عند التوقيع.');
      lines.push(`— أُعدّ عبر: ${DATA.SITE_CONFIG.name}`, `${DATA.SITE_CONFIG.baseUrl}/contracts/${slug}.html`);
      return lines.join('\n');
    }

    if (contract.customLayout === 'egypt-apartment-sale') {
      const todayTxt = state.values.doc_date && String(state.values.doc_date).trim() !== '' ? plainValue('doc_date') : DATA.todayISO();
      lines.push('عقد بيع وتمليك شقة سكنية (وفق القانون والعرف العقاري في مصر)');
      lines.push(`تحريراً في: ${todayTxt} | المحافظة/المدينة: ${plainValue('doc_city')} | المرجع: ${plainValue('doc_ref')}`);
      lines.push('────────────────────────────────');
      lines.push(`[الطرف الأول — البائع]`);
      lines.push(`الاسم الرباعي: ${plainValue('p1_name')} | الرقم القومي: ${plainValue('p1_id')} | الهاتف: ${plainValue('p1_phone')}`);
      lines.push(`محل الإقامة: ${plainValue('p1_address')}`, '');
      lines.push(`[الطرف الثاني — المشتري]`);
      lines.push(`الاسم الرباعي: ${plainValue('p2_name')} | الرقم القومي: ${plainValue('p2_id')} | الهاتف: ${plainValue('p2_phone')}`);
      lines.push(`محل الإقامة: ${plainValue('p2_address')}`, '');
      lines.push(`البند الأول — وصف الشقة والحدود الأربعة:`);
      lines.push(`المحافظة: ${plainValue('apt_governorate')} | المدينة/الحي: ${plainValue('apt_district')} | الشارع: ${plainValue('apt_street')}`);
      lines.push(`رقم العقار: ${plainValue('apt_building_no')} | الدور: ${plainValue('apt_floor')} | رقم الشقة: ${plainValue('apt_number')}`);
      lines.push(`المساحة: ${plainValue('apt_area')} | الغرف والمشتملات: ${plainValue('apt_rooms')} | التشطيب: ${plainValue('apt_finishing')}`);
      lines.push(`الحد البحري: ${plainValue('bound_north')} | القبلي: ${plainValue('bound_south')} | الشرقي: ${plainValue('bound_east')} | الغربي: ${plainValue('bound_west')}`, '');
      lines.push(`البند الثاني — حصة الأرض والمرافق وسند الملكية:`);
      lines.push(`حصة الأرض (على المشاع): ${plainValue('land_share')}`);
      lines.push(`نسبة المرافق والسطح والمناور: ${plainValue('common_parts')}`);
      lines.push(`سند الملكية: ${plainValue('ownership_chain')}`, '');
      lines.push(`البند الثالث — الثمن والسداد وجدول الأقساط:`);
      lines.push(`إجمالي السعر: ${plainValue('total_price_num')} ج.م (${plainValue('total_price_words')})`);
      lines.push(`المقدم المدفوع عند التوقيع: ${plainValue('down_payment')} ج.م | المتبقي: ${plainValue('remaining_amount')}`);
      lines.push(`جدول الأقساط: ${plainValue('installments_schedule')}`, '');
      lines.push(`البند الرابع — التسليم والحيازة: ${plainValue('handover_date')}`);
      lines.push(`البند الخامس — الضمان: يضمن البائع عدم التعرض وخلو الشقة من الرهون والحجوزات والمنازعات.`);
      lines.push(`البند السادس — المرافق والصيانة: ${plainValue('utilities_clause')}`);
      lines.push(`البند السابع — الشرط الجزائي: ${plainValue('penalty_amount')}`);
      lines.push(`البند الثامن — الاختصاص القضائي: ${state.values.competent_court || 'المحاكم المصرية المختصة بدائرة موقع العقار'}`, '');
      if (state.extraClauses && state.extraClauses.trim() !== '') {
        lines.push('شروط وبنود إضافية متفق عليها:', state.extraClauses.trim(), '');
      }
      lines.push(`توقيع البائع: ................... | توقيع المشتري: ................... | التاريخ: ${todayTxt}`);
      if (state.showWitnesses) {
        lines.push('الشاهد الأول: ................... | الرقم القومي: ................... | التوقيع: ...................');
        lines.push('الشاهد الثاني: ................... | الرقم القومي: ................... | التوقيع: ...................');
      }
      lines.push('', `— أُعدّ عبر: ${DATA.SITE_CONFIG.name}`, `${DATA.SITE_CONFIG.baseUrl}/contracts/${slug}.html`);
      return lines.join('\n');
    }

    const articles = contract.articles(plainValue, jur);
    lines.push(contract.title);
    lines.push(jur.subtitle);
    lines.push(`التاريخ: ${plainValue('doc_date')} | المدينة: ${plainValue('doc_city')} | المرجع: ${plainValue('doc_ref')}`);
    lines.push('────────────────────────────────');
    lines.push(contract.preamble(plainValue, jur), '');
    lines.push(`[${contract.party1Label}]`);
    lines.push(`الاسم: ${plainValue('p1_name')} | ${jur.idLabel}: ${plainValue('p1_id')} | الجوال: ${plainValue('p1_phone')}`);
    lines.push(`العنوان: ${plainValue('p1_address')}`, '');
    lines.push(`[${contract.party2Label}]`);
    lines.push(`الاسم: ${plainValue('p2_name')} | ${jur.idLabel}: ${plainValue('p2_id')} | الجوال: ${plainValue('p2_phone')}`);
    lines.push(`العنوان: ${plainValue('p2_address')}`, '');
    articles.forEach((a) => {
      lines.push(`${a.title}:`);
      lines.push(a.text.replace(/<br\s*\/?>/gi, '\n'));
      lines.push('');
    });
    if (state.extraClauses && state.extraClauses.trim() !== '') {
      lines.push('شروط وبنود إضافية متفق عليها:');
      lines.push(state.extraClauses.trim(), '');
    }
    if (contract.jurisdictionNotes[state.jurisdiction]) {
      lines.push(`ملاحظة استرشادية: ${contract.jurisdictionNotes[state.jurisdiction]}`, '');
    }
    lines.push(`توقيع ${contract.party1Label}: ...................`);
    lines.push(`توقيع ${contract.party2Label}: ...................`);
    if (state.showWitnesses) {
      lines.push('الشاهد الأول: ................... | التوقيع: ...................');
      lines.push('الشاهد الثاني: ................... | التوقيع: ...................');
    }
    lines.push('', `— أُعدّ عبر: ${DATA.SITE_CONFIG.name}`, `${DATA.SITE_CONFIG.baseUrl}/contracts/${slug}.html`);
    return lines.join('\n');
  }

  function copyContractText() {
    const text = buildPlainText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => toast('تم نسخ نص العقد كاملاً إلى الحافظة'))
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
      toast('تم نسخ نص العقد كاملاً إلى الحافظة');
    } catch (e) {
      toast('تعذر النسخ التلقائي — يمكنك التحديد والنسخ يدوياً');
    }
    ta.remove();
  }

  function shareWhatsApp() {
    const full = buildPlainText();
    const maxLen = 1750;
    const snippet = full.length > maxLen
      ? full.slice(0, maxLen) + `\n...\n\nللاطلاع على النسخة الكاملة وطباعة PDF:\n${DATA.SITE_CONFIG.baseUrl}/contracts/${slug}.html`
      : full;
    const url = 'https://wa.me/?text=' + encodeURIComponent(snippet);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function triggerPrint() {
    window.print();
  }

  function bindActionButtons() {
    document.querySelectorAll('[data-action="print"]').forEach((btn) => btn.addEventListener('click', triggerPrint));
    document.querySelectorAll('[data-action="copy"]').forEach((btn) => btn.addEventListener('click', copyContractText));
    document.querySelectorAll('[data-action="whatsapp"]').forEach((btn) => btn.addEventListener('click', shareWhatsApp));

    // Arabic Document Font Switcher (syncs preview A4 + @media print)
    document.querySelectorAll('[data-doc-font]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFont = btn.getAttribute('data-doc-font');
        if (!nextFont || !ALLOWED_FONTS[nextFont]) return;
        state.docFont = nextFont;
        renderPaper();
        scheduleSave();
        toast(`تم تغيير خط الورقة إلى: ${ALLOWED_FONTS[nextFont]}`);
      });
    });

    // Mobile Tabs
    const tabBtns = document.querySelectorAll('.mobile-tab-btn[data-view]');
    if (tabBtns.length && workspaceEl) {
      tabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const view = btn.getAttribute('data-view');
          workspaceEl.setAttribute('data-mobile-view', view);
          tabBtns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          if (view === 'preview') {
            window.scrollTo({ top: Math.max(0, workspaceEl.offsetTop - 76), behavior: 'smooth' });
          }
        });
      });
    }
  }

  loadInitialState();
  buildForm();
  renderPaper();
  bindActionButtons();
})();
