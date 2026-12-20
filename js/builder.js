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

  const formMount = document.getElementById('builderFormMount');
  const paperEl = document.getElementById('a4Paper');
  const workspaceEl = document.getElementById('builderWorkspace');
  const saveStatusEl = document.getElementById('saveStatusText');

  if (!formMount || !paperEl) return;

  let state = {
    jurisdiction: 'general',
    values: {},
    extraClauses: '',
    showBasmala: true,
    showWitnesses: true,
    fontSize: 'font-md'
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

  // Load saved draft or optional ?demo=sa|eg|general preview param
  function loadInitialState() {
    const params = new URLSearchParams(window.location.search);
    const demoJur = params.get('demo');
    if (demoJur && DATA.JURISDICTIONS[demoJur] && contract.sampleData && contract.sampleData[demoJur]) {
      state.jurisdiction = demoJur;
      state.values = { ...contract.sampleData[demoJur] };
      updateSaveStatus('معاينة تجريبية جاهزة');
      return;
    }

    try {
      const preferred = localStorage.getItem(globalJurKey);
      if (preferred && DATA.JURISDICTIONS[preferred]) {
        state.jurisdiction = preferred;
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
          updateSaveStatus('تم استرجاع مسودتك المحفوظة');
          return;
        }
      }
    } catch (e) {
      // Ignore storage errors
    }

    // Default today's date only if empty? Leave doc_date empty for blank print option OR set today.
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
          updatedAt: new Date().toISOString()
        }));
        localStorage.setItem(globalJurKey, state.jurisdiction);
        updateSaveStatus(`تم الحفظ محلياً ${formatTimeNow()}`);
      } catch (e) {
        updateSaveStatus('الحفظ المحلي غير متاح');
      }
    }, 240);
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

        return `
          <div class="${cls}">
            <label for="${inputId}">${escapeHtml(label)}</label>
            <input id="${inputId}" type="${escapeHtml(f.type || 'text')}" data-field-id="${f.id}" value="${escapeHtml(val)}" placeholder="${escapeHtml(f.placeholder || '')}">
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
        <button type="button" class="btn btn-danger-outline btn-sm" id="resetFormBtn">مسح وإعادة ضبط</button>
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

  function bindFormEvents() {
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
      el.addEventListener(eventName, () => {
        state.values[el.getAttribute('data-field-id')] = el.value;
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

  function renderPaper() {
    const jur = DATA.JURISDICTIONS[state.jurisdiction];
    paperEl.className = `a4-paper ${state.fontSize}`;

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

    const extraHtml = state.extraClauses && state.extraClauses.trim() !== ''
      ? `<div class="doc-extra-box">
           <div class="doc-article-title">شروط وبنود إضافية متفق عليها:</div>
           <div>${escapeHtml(state.extraClauses.trim()).replace(/\n/g, '<br>')}</div>
         </div>`
      : '';

    const witnessesHtml = state.showWitnesses
      ? `<div class="doc-witnesses">
           <div class="sig-box">
             <h4>الشاهد الأول</h4>
             <div class="sig-line">الاسم: .................................</div>
             <div class="sig-line">${escapeHtml(jur.idLabel)}: ...................</div>
             <div class="sig-space"></div>
           </div>
           <div class="sig-box">
             <h4>الشاهد الثاني</h4>
             <div class="sig-line">الاسم: .................................</div>
             <div class="sig-line">${escapeHtml(jur.idLabel)}: ...................</div>
             <div class="sig-space"></div>
           </div>
         </div>`
      : '';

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
            <div style="font-size:0.8em;color:#64748b;margin-top:4px;">التوقيع / الختم</div>
          </div>
          <div class="sig-box">
            <h4>${escapeHtml(contract.party2Label)}</h4>
            <div class="sig-line">الاسم: ${p2Name}</div>
            <div class="sig-space"></div>
            <div style="font-size:0.8em;color:#64748b;margin-top:4px;">التوقيع / الختم</div>
          </div>
        </div>

        ${witnessesHtml}

        <div class="doc-footer-note">
          تم إنشاء هذه الوثيقة الاسترشادية عبر منصة «${escapeHtml(DATA.SITE_CONFIG.name)}» — يُنصح بمراجعة المختصين وتوثيق العقود الرسمية لدى الجهات المعتمدة.
        </div>
      </div>
    `;
  }

  function buildPlainText() {
    const jur = DATA.JURISDICTIONS[state.jurisdiction];
    const articles = contract.articles(plainValue, jur);
    const lines = [];
    if (state.showBasmala) lines.push('بسم الله الرحمن الرحيم', '');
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
