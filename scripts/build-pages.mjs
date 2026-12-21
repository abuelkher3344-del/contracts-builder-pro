/* ============================================================================
   Static Page Generator — صانع العقود والنماذج الرسمية الجاهزة
   Reads js/contracts-data.js and generates:
   - index.html
   - calculators.html (Employee & EOS Calculators + Printable A4 Report)
   - contracts/<slug>.html (all standalone SEO pages + FAQPage Schema)
   - privacy.html
   - sitemap.xml, robots.txt, manifest.webmanifest, ads.txt, .nojekyll
   - README.md, .gitignore
   Zero external npm dependencies required.
   ============================================================================ */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DATA = require(path.join(ROOT, 'js', 'contracts-data.js'));
const { SITE_CONFIG, CATEGORIES, CATEGORY_MAP, CONTRACTS } = DATA;
const BASE = SITE_CONFIG.baseUrl;
const TODAY = DATA.todayISO();

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function writeUtf8(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

// Crisp inline SVG icons (no external icon library needed)
const ICONS = {
  car: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  wallet: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
  briefcase: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  building: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>',
  file: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
  alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  print: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>',
  copy: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  share: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>',
  arrowLeft: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  globe: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  zap: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  type: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
  invoice: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
  scan: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>',
  quran: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  calculator: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/></svg>'
};

function renderHeader(prefix = '', activePage = 'home') {
  return `
<a class="skip-link" href="#mainContent">الانتقال إلى المحتوى الرئيسي</a>
<header class="site-header no-print">
  <div class="container header-inner">
    <a class="brand" href="${prefix}index.html" aria-label="${esc(SITE_CONFIG.name)}">
      <img class="brand-icon" src="${prefix}assets/icon.svg" alt="شعار ${esc(SITE_CONFIG.name)}" width="44" height="44">
      <div class="brand-text">
        <span class="brand-title">${esc(SITE_CONFIG.name)}</span>
        <span class="brand-sub">عامة • السعودية • مصر | طباعة A4 وPDF فورية</span>
      </div>
    </a>

    <nav aria-label="التنقل الرئيسي">
      <ul class="nav-links" id="navLinks">
        <li><a href="${prefix}index.html#catalog"${activePage === 'home' ? ' class="active"' : ''}>جميع العقود (${CONTRACTS.length})</a></li>
        <li><a href="${prefix}calculators.html"${activePage === 'calculators' ? ' class="active nav-highlight"' : ' class="nav-highlight"'}>حاسبات الموظفين</a></li>
        <li><a href="${prefix}index.html#platforms">المنصات والتطبيقات</a></li>
        <li><a href="${prefix}index.html#faq">الأسئلة الشائعة</a></li>
        <li><a href="${prefix}privacy.html"${activePage === 'privacy' ? ' class="active"' : ''}>الخصوصية</a></li>
      </ul>
    </nav>

    <div class="header-actions">
      <button class="theme-toggle" id="themeToggle" type="button" aria-label="التبديل إلى الوضع الليلي" aria-pressed="false">
        <span class="icon-moon">${ICONS.moon}</span>
        <span class="icon-sun">${ICONS.sun}</span>
        <span class="theme-toggle-label">الوضع الليلي</span>
      </button>
      <a class="btn btn-install-app btn-sm" href="https://abuelkher3344-del.github.io/contracts-builder-app/?install=1" title="تثبيت التطبيق المستقل (خزنة أوفلاين + سجل الأطراف + مفكرة الأقساط)" aria-label="تثبيت تطبيق صانع العقود والنماذج برو المستقل">📲 تثبيت التطبيق</a>
      <a class="btn btn-primary btn-sm" href="${prefix}index.html#catalog">تصفّح النماذج</a>
      <button class="menu-toggle" id="menuToggle" type="button" aria-label="فتح القائمة" aria-expanded="false">${ICONS.menu}</button>
    </div>
  </div>
</header>`;
}

function renderDisclaimer() {
  return `
<div class="disclaimer-bar no-print" role="note" aria-label="تنويه قانوني">
  ${ICONS.alert}
  <div>
    <strong>تنويه قانوني مهم:</strong> جميع العقود والنماذج المتاحة في هذا الموقع هي <strong>نماذج استرشادية</strong> صُممت لتسهيل صياغة المسودات الأولية وتوفير الوقت، ولا تُغني عن استشارة محامٍ مختص في الحالات القانونية المعقدة أو التوثيق الرسمي لدى الجهات المعتمدة في بلدك (مثل منصات <em>ناجز</em> و<em>إيجار</em> و<em>قوى</em> و<em>أبشر/تم</em> في السعودية، أو <em>الشهر العقاري</em> والمحاكم المختصة في مصر).
  </div>
</div>`;
}

function renderAdSlot(slotName, note = 'مساحة مخصصة لإعلانات Google AdSense — خارج منطقة الطباعة') {
  const slotMap = {
    'home-top': 'header',
    'contract-top': 'header',
    'calc-top': 'header',
    'home-mid': 'inContent',
    'contract-mid': 'inContent',
    'home-bottom': 'beforeFooter',
    'contract-bottom': 'beforeFooter',
    'calc-bottom': 'beforeFooter'
  };
  const slotKey = slotMap[slotName] || 'header';
  return `
<aside class="akt-ad-slot no-print" aria-label="مساحة إعلانية" data-ad-site="contracts" data-ad-slot="${esc(slotKey)}" data-ad-position="${esc(slotName)}" data-ads-active="false">
  <span class="akt-ad-slot-label">إعلان | ADVERTISEMENT</span>
  <div class="akt-ad-slot-inner" aria-label="${esc(note)}"></div>
</aside>`;
}

function renderPlatformsAndAppsSection() {
  const apps = SITE_CONFIG.publishedApps;
  return `
<section class="section apps-section no-print" id="platforms">
  <div class="container">
    <div class="section-header">
      <div>
        <span class="section-kicker">منظومة أبو الخير للتقنية</span>
        <h2 class="section-title">تطبيقات ومنصات محمود أبو الخير</h2>
        <p class="section-desc">مواقعنا الرسمية وتطبيقاتنا المنشورة والجاهزة للاستخدام المباشر حالياً.</p>
      </div>
      <a class="btn btn-secondary btn-sm" href="https://abuelkher3344-del.github.io/" target="_blank" rel="noopener noreferrer">بوابة التطبيقات الرسمية ${ICONS.arrowLeft}</a>
    </div>

    <div class="sister-grid" id="sites">
      ${SITE_CONFIG.sisterSites.map((s) => `
        <article class="sister-card${s.altStyle ? ' alt' : ''}">
          <span class="sister-kicker">${esc(s.kicker)}</span>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
          <div class="sister-url">${esc(s.url)}</div>
          <a class="btn btn-sm" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.cta)} ${ICONS.arrowLeft}</a>
        </article>`).join('')}
    </div>

    <div class="apps-subsection-title" id="apps">
      <span>التطبيقات المنشورة والجاهزة (${apps.length} تطبيقات)</span>
    </div>

    <div class="apps-notice">
      التزاماً بالدقة والشفافية: تُعرض هنا فقط التطبيقات المنشورة والجاهزة للفتح والتنزيل المباشر حالياً — دون أي روابط غير جاهزة.
    </div>

    <div class="apps-grid">
      ${apps.map((app) => `
        <article class="app-promo-card">
          <div class="app-promo-head">
            <div class="app-icon-badge accent-${esc(app.accent || 'navy')}">${ICONS[app.icon] || ICONS.zap}</div>
            <div class="app-promo-titles">
              <h3>${esc(app.name)}</h3>
              <span class="status-badge">${esc(app.status)}</span>
            </div>
          </div>
          <p>${esc(app.description)}</p>
          <div class="app-promo-actions">
            <a class="btn btn-primary btn-sm" href="${esc(app.openUrl)}" target="_blank" rel="noopener noreferrer">فتح التطبيق</a>
            <a class="btn btn-secondary btn-sm" href="${esc(app.detailsUrl)}" target="_blank" rel="noopener noreferrer">التفاصيل والتحميل</a>
          </div>
        </article>`).join('')}
    </div>
  </div>
</section>`;
}

function renderFooter(prefix = '') {
  return `
<footer class="site-footer no-print">
  <div class="container">
    <div class="footer-grid">
      <div>
        <div class="footer-brand-row">
          <img src="${prefix}assets/icon.svg" alt="شعار ${esc(SITE_CONFIG.name)}" width="44" height="44">
          <div>
            <strong>${esc(SITE_CONFIG.name)}</strong>
            <span>${CONTRACTS.length} عقداً ونموذجاً عربياً • 100% محلي وسريع</span>
          </div>
        </div>
        <p class="footer-about">
          منصة عربية مجانية لإعداد العقود والنماذج والخطابات الرسمية الجاهزة بصياغة عامة أو سعودية أو مصرية، مع معاينة A4 فورية، حفظ تلقائي محلي على جهازك، وطباعة PDF نظيفة بدون أي خادم أو تسجيل.
        </p>
      </div>

      <div class="footer-col">
        <h4>أقسام العقود</h4>
        <ul class="footer-links">
          ${CATEGORIES.map((c) => `<li><a href="${prefix}index.html#cat-${c.id}">${esc(c.name)}</a></li>`).join('')}
        </ul>
      </div>

      <div class="footer-col">
        <h4>مواقعنا وروابط مهمة</h4>
        <ul class="footer-links">
          <li><a href="https://abuelkher3344-del.github.io/contracts-builder-app/?install=1">تثبيت التطبيق المستقل (Contracts Builder Pro App)</a></li>
          <li><a href="${prefix}calculators.html">حاسبات الموظفين ومكافأة نهاية الخدمة</a></li>
          <li><a href="${prefix}contracts/egypt-apartment-sale.html">عقد بيع وتمليك شقة سكنية (مصر)</a></li>
          <li><a href="https://abuelkher3344-del.github.io/" target="_blank" rel="noopener noreferrer">موقع أبو الخير للتقنية</a></li>
          <li><a href="https://abuelkher3344-del.github.io/fast-safe-moving-sa/" target="_blank" rel="noopener noreferrer">موقع نقل العفش (FastSafe Moving)</a></li>
          <li><a href="https://abuelkher3344-del.github.io/#apps" target="_blank" rel="noopener noreferrer">التطبيقات الجاهزة للتحميل</a></li>
          <li><a href="${prefix}privacy.html">سياسة الخصوصية</a></li>
          <li><a href="https://abuelkher3344-del.github.io/privacy-policy.html" target="_blank" rel="noopener noreferrer">سياسة المنظومة وAdSense</a></li>
          <li><a href="https://abuelkher3344-del.github.io/terms.html" target="_blank" rel="noopener noreferrer">الشروط والأحكام</a></li>
          <li><a href="https://abuelkher3344-del.github.io/about.html" target="_blank" rel="noopener noreferrer">من نحن</a></li>
          <li><a href="https://abuelkher3344-del.github.io/contact.html" target="_blank" rel="noopener noreferrer">اتصل بنا</a></li>
          <li><a href="${prefix}sitemap.xml">خريطة الموقع (Sitemap)</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4>التواصل والمطوّر</h4>
        <ul class="footer-links">
          <li><a href="mailto:${esc(SITE_CONFIG.email)}">${esc(SITE_CONFIG.email)}</a></li>
          <li><a href="${esc(SITE_CONFIG.githubProfile)}" target="_blank" rel="noopener noreferrer">حساب GitHub الرسمي</a></li>
          <li><a href="${esc(SITE_CONFIG.repoUrl)}" target="_blank" rel="noopener noreferrer">مستودع المشروع على GitHub</a></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="footer-signature">${esc(SITE_CONFIG.signature)}</div>
      <div>© 2026 جميع الحقوق محفوظة — النماذج استرشادية وقابلة للتخصيص.</div>
    </div>
  </div>
</footer>`;
}

function renderFaqList(faqs) {
  return `
<div class="faq-list">
  ${faqs.map((f, idx) => `
    <div class="faq-item${idx === 0 ? ' open' : ''}">
      <button type="button" class="faq-question" aria-expanded="${idx === 0 ? 'true' : 'false'}">
        <span>${esc(f.q)}</span>
        <span class="faq-chevron" aria-hidden="true">▾</span>
      </button>
      <div class="faq-answer">${esc(f.a)}</div>
    </div>`).join('')}
</div>`;
}

function buildHead({ title, description, canonical, ogImage, prefix = '', jsonLd, extraCss = '' }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="${esc(SITE_CONFIG.signature)}">
  <meta name="theme-color" content="#0f294a">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${esc(canonical)}">

  <!-- أيقونات الموقع -->
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/icon.svg">
  <link rel="icon" type="image/png" sizes="512x512" href="${prefix}assets/icon-512x512.png">
  <link rel="apple-touch-icon" href="${prefix}assets/icon-512x512.png">
  <link rel="manifest" href="${prefix}manifest.webmanifest">

  <!-- Open Graph & Twitter -->
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ar_AR">
  <meta property="og:site_name" content="${esc(SITE_CONFIG.name)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">

  <!-- الخطوط العربية الأصيلة (Cairo / Amiri / Noto Naskh Arabic / Aref Ruqaa) -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@400;600;700;800;900&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap" rel="stylesheet">

  <!-- تطبيق الوضع الليلي/النهاري فوراً بدون وميض -->
  <script>(function(){try{var t=localStorage.getItem('cbp_theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();</script>

  <link rel="stylesheet" href="${prefix}css/styles.css">
  ${extraCss}
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>`;
}

// ============================================================================
// 1. Generate index.html
// ============================================================================
function generateHomePage() {
  const ogImage = `${BASE}/assets/og-feature-1200x630.png`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: SITE_CONFIG.name,
        url: `${BASE}/`,
        inLanguage: 'ar',
        description: `منصة عربية مجانية لإنشاء وتعبئة وطباعة ${CONTRACTS.length} عقداً ونموذجاً رسمياً جاهزاً بصياغات عامة والسعودية ومصر مع مبدّل الخطوط العربية والوضع الليلي والنهاري.`
      },
      {
        '@type': 'Organization',
        name: 'أبو الخير للتقنية',
        url: 'https://abuelkher3344-del.github.io/',
        email: `mailto:${SITE_CONFIG.email}`,
        logo: `${BASE}/assets/icon-512x512.png`,
        founder: {
          '@type': 'Person',
          name: SITE_CONFIG.author,
          jobTitle: 'مطوّر التطبيقات والأنظمة الرقمية'
        }
      },
      {
        '@type': 'ItemList',
        name: 'قائمة العقود والنماذج الرسمية الجاهزة',
        numberOfItems: CONTRACTS.length,
        itemListElement: CONTRACTS.map((c, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: c.title,
          url: `${BASE}/contracts/${c.slug}.html`
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: SITE_CONFIG.homeFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };

  const categorySectionsHtml = CATEGORIES.map((cat) => {
    const items = CONTRACTS.filter((c) => c.category === cat.id);
    return `
      <section class="category-block" id="cat-${cat.id}" data-category="${cat.id}">
        <div class="category-block-head">
          <div class="category-icon-badge">${ICONS[cat.icon] || ICONS.file}</div>
          <div>
            <h3>${esc(cat.name)}</h3>
            <p>${esc(cat.description)}</p>
          </div>
          <span class="category-count">${items.length} نماذج</span>
        </div>

        <div class="contracts-grid">
          ${items.map((c) => {
            const searchStr = `${c.title} ${c.shortDesc} ${cat.name} ${(c.keywords || []).join(' ')}`;
            return `
            <a class="contract-card" href="contracts/${c.slug}.html" data-slug="${c.slug}" data-search="${esc(searchStr)}">
              <div class="card-top">
                <span class="card-cat-pill">${esc(cat.name)}</span>
                <span class="card-draft-badge">مسودة محفوظة</span>
              </div>
              <h4>${esc(c.title)}</h4>
              <p>${esc(c.shortDesc)}</p>
              <div class="card-meta-tags">
                ${c.countryBadge ? `<span class="card-country-badge">${esc(c.countryBadge)}</span>` : ''}
                <span class="meta-tag">عامة • السعودية • مصر</span>
                <span class="meta-tag">معاينة A4 وPDF</span>
              </div>
              <div class="card-cta">
                <span>ابدأ تعبئة النموذج</span>
                ${ICONS.arrowLeft}
              </div>
            </a>`;
          }).join('')}
        </div>
      </section>`;
  }).join('');

  const html = `${buildHead({
    title: `${SITE_CONFIG.name} — ${CONTRACTS.length} عقداً ونموذجاً جاهزاً للطباعة A4 وPDF`,
    description: `أنشئ واطبع ${CONTRACTS.length} عقداً ونموذجاً رسمياً جاهزاً (سند لأمر السعودي، إيصال أمانة مصري، عقود إيجار شقة وفيلا وعمارة ومحل، سيارات، عمل، وتجارة) مع مبدّل خطوط عربية ووضع ليلي/نهاري وطباعة PDF نظيفة.`,
    canonical: `${BASE}/`,
    ogImage,
    prefix: '',
    jsonLd
  })}
<body>
${renderHeader('', 'home')}

<main id="mainContent">
  <!-- الواجهة الرئيسية والبحث الفوري -->
  <section class="hero">
    <div class="container hero-inner">
      <div class="hero-badge">يعمل 100% داخل متصفحك • خصوصية كاملة بدون خادم أو تسجيل</div>
      <h1>صانع العقود والنماذج الرسمية الجاهزة</h1>
      <p class="hero-subtitle">
        أعدّ عقدك أو خطابك الرسمي خلال دقائق عبر <strong>${CONTRACTS.length} نموذجاً جاهزاً في 6 أقسام شاملة</strong>، مع تبديل فوري للصياغة بين <strong>العامة والسعودية ومصر</strong>، ومعاينة ورقة A4 مباشرة وحفظ PDF نظيف.
      </p>

      <div class="hero-search-wrap">
        <div class="search-box">
          <span class="search-icon">${ICONS.search}</span>
          <input type="search" id="contractSearch" placeholder="ابحث فوراً عن أي عقد (مثال: بيع سيارة، إيجار شقة، إيصال أمانة، استقالة، NDA)..." aria-label="البحث الفوري في العقود والنماذج">
          <button type="button" class="search-clear" id="searchClear" aria-label="مسح البحث">✕</button>
        </div>
      </div>

      <div class="hero-cta-row">
        <a class="btn btn-gold btn-lg" href="https://abuelkher3344-del.github.io/contracts-builder-app/?install=1">📲 تثبيت التطبيق المستقل</a>
        <a class="btn btn-hero-outline btn-lg" href="calculators.html">${ICONS.calculator} حاسبات الموظفين ونهاية الخدمة</a>
        <a class="btn btn-hero-outline btn-lg" href="#catalog">تصفّح جميع العقود (${CONTRACTS.length})</a>
      </div>
      <p class="hero-app-note">
        يفتح زر «تثبيت التطبيق» نسختنا المستقلة (<strong>Contracts Builder Pro App</strong>) المزودة بمزايا حصرية: <strong>خزنة المسودات أوفلاين</strong>، <strong>سجل الأطراف المتكرر</strong>، <strong>شيك-ليست المراجعة قبل الطباعة</strong>، و<strong>مفكرة مواعيد الأقساط وانتهاء العقود</strong>.
      </p>

      <div class="quick-tags" aria-label="عمليات بحث سريعة">
        <button type="button" class="quick-tag" data-query="بيع وتمليك شقة">بيع وتمليك شقة (مصر)</button>
        <button type="button" class="quick-tag" data-query="سند لأمر">سند لأمر (السعودية)</button>
        <button type="button" class="quick-tag" data-query="إيصال أمانة مصري">إيصال أمانة (مصر)</button>
        <button type="button" class="quick-tag" data-query="إيجار شقة">إيجار شقة</button>
        <button type="button" class="quick-tag" data-query="إيجار فيلا">إيجار فيلا</button>
        <button type="button" class="quick-tag" data-query="إيجار عمارة">إيجار عمارة</button>
        <button type="button" class="quick-tag" data-query="إيجار محل">إيجار محل</button>
        <button type="button" class="quick-tag" data-query="بيع سيارة">بيع سيارة</button>
        <button type="button" class="quick-tag" data-query="عقد عمل">عقد عمل</button>
      </div>

      <div class="hero-stats">
        <div class="stat-card">
          <div class="stat-value">${CONTRACTS.length} نموذجاً</div>
          <div class="stat-label">صفحة مستقلة لكل عقد</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">4 حاسبات</div>
          <div class="stat-label">نهاية خدمة وإجازات وإضافي</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">3 صياغات</div>
          <div class="stat-label">عامة / السعودية / مصر</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">A4 &amp; PDF</div>
          <div class="stat-label">طباعة نظيفة ونسخ وواتساب</div>
        </div>
      </div>
    </div>
  </section>

  <div class="container">
    ${renderDisclaimer()}
    ${renderAdSlot('home-top', 'مساحة إعلانية نظيفة أعلى دليل العقود — لا تظهر أبداً في الطباعة')}
  </div>

  <!-- قسم مستقل جديد: حاسبات الموظفين ومكافأة نهاية الخدمة -->
  <section class="section calc-promo-section" id="calculators-section">
    <div class="container">
      <div class="calc-promo-banner">
        <div class="calc-promo-head">
          <div>
            <span class="section-kicker">قسم جديد مستقل • السعودية ومصر</span>
            <h2 class="section-title">حاسبات الموظفين ومكافأة نهاية الخدمة</h2>
            <p class="section-desc">احسب مستحقاتك بدقة مع تفقيط عربي تلقائي، وطباعة تقرير رسمي PDF، وربط مباشر لإنشاء مخالصة نهائية بضغطة واحدة.</p>
          </div>
          <a class="btn btn-primary" href="calculators.html">${ICONS.calculator} فتح قسم الحاسبات الآن ${ICONS.arrowLeft}</a>
        </div>
        <div class="calc-promo-grid">
          <a class="calc-promo-card" href="calculators.html#eos">
            <div class="calc-promo-icon">${ICONS.briefcase}</div>
            <h3>مكافأة نهاية الخدمة</h3>
            <p>تبديل فوري بين النظام السعودي والمصري مع نوع العقد وسبب الانتهاء والمدة الدقيقة وتفقيط المبلغ.</p>
            <span class="calc-promo-link">احسب المكافأة ${ICONS.arrowLeft}</span>
          </a>
          <a class="calc-promo-card" href="calculators.html#leave">
            <div class="calc-promo-icon">${ICONS.globe}</div>
            <h3>بدل الإجازات السنوية</h3>
            <p>حساب قيمة رصيد الإجازات غير المستخدمة بناءً على أجر اليوم وعدد الأيام المتبقية.</p>
            <span class="calc-promo-link">احسب بدل الإجازة ${ICONS.arrowLeft}</span>
          </a>
          <a class="calc-promo-card" href="calculators.html#overtime">
            <div class="calc-promo-icon">${ICONS.zap}</div>
            <h3>ساعات العمل الإضافي والخصومات</h3>
            <p>حساب الإضافي العادي والليلي والعطلات وخصومات الغياب والتأخير تلقائياً.</p>
            <span class="calc-promo-link">احسب الإضافي ${ICONS.arrowLeft}</span>
          </a>
          <a class="calc-promo-card" href="calculators.html#settlement">
            <div class="calc-promo-icon">${ICONS.print}</div>
            <h3>التصفية النهائية والمخالصة</h3>
            <p>مكافأة + إجازات + رواتب متأخرة − خصومات = الصافي مع زر إنشاء مخالصة نهائية فوراً.</p>
            <span class="calc-promo-link">احسب الصافي النهائي ${ICONS.arrowLeft}</span>
          </a>
        </div>
      </div>
    </div>
  </section>

  <!-- دليل العقود والأقسام الـ 6 -->
  <section class="section" id="catalog">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-kicker">دليل النماذج الشامل</span>
          <h2 class="section-title">اختر العقد أو النموذج المطلوب</h2>
          <p class="section-desc">اضغط على أي نموذج لفتح صفحة التعبئة التفاعلية ومعاينة ورقة A4 مباشرة.</p>
        </div>
      </div>

      <div class="filter-bar">
        <div class="filter-pills" role="group" aria-label="تصفية حسب القسم">
          <button type="button" class="filter-pill active" data-category="all" aria-pressed="true">الكل (${CONTRACTS.length})</button>
          ${CATEGORIES.map((c) => `<button type="button" class="filter-pill" data-category="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}
        </div>
        <div class="results-badge" id="resultsCount">عرض ${CONTRACTS.length} من ${CONTRACTS.length} عقداً ونموذجاً</div>
      </div>

      <div id="catalogContainer">
        ${categorySectionsHtml}
      </div>

      <div class="empty-state" id="emptyState">
        <h3>لم نجد نموذجاً مطابقاً لكلمة البحث</h3>
        <p>جرّب كلمة أبسط مثل: سيارة، إيجار، سند، عمل، مقاولة، أو تنازل.</p>
        <button type="button" class="btn btn-primary btn-sm" id="resetFiltersBtn">عرض جميع العقود (${CONTRACTS.length})</button>
      </div>
    </div>
  </section>

  <div class="container">
    ${renderAdSlot('home-mid', 'مساحة إعلانية متوازنة بين الأقسام — معزولة تماماً عن نماذج الطباعة')}
  </div>

  <!-- أبرز المزايا -->
  <section class="section" id="features">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-kicker">لماذا يفضّل المستخدمون المنصة؟</span>
          <h2 class="section-title">أدوات عملية مصممة لراحة العين وسرعة الإنجاز</h2>
        </div>
      </div>
      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon">${ICONS.globe}</div>
          <h3>تبديل سريع للصياغة</h3>
          <p>حوّل العقد بضغطة واحدة بين الصياغة العامة، السعودية، والمصرية لتحديث العملة والهوية والمرجعية النظامية فوراً.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">${ICONS.shield}</div>
          <h3>خصوصية وحفظ محلي تلقائي</h3>
          <p>تُحفظ مسودتك داخل متصفحك (LocalStorage) فقط دون إرسال أي بيانات أو أرقام هوية إلى أي سيرفر خارجي.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">${ICONS.print}</div>
          <h3>طباعة A4 وحفظ PDF نظيف</h3>
          <p>مخرجات طباعة رسمية بدون قوائم أو أزرار أو إعلانات، مع خيار طباعة النموذج فارغاً لتعبئته باليد.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">${ICONS.zap}</div>
          <h3>نسخ ومشاركة واتساب فورية</h3>
          <p>انسخ نص العقد كاملاً أو أرسله مباشرة عبر واتساب لمراجعته مع الطرف الآخر قبل التوقيع والطباعة.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- تطبيقات ومنصات محمود أبو الخير -->
  ${renderPlatformsAndAppsSection()}

  <!-- الأسئلة الشائعة -->
  <section class="section faq-section" id="faq">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-kicker">إجابات واضحة</span>
          <h2 class="section-title">الأسئلة الشائعة</h2>
        </div>
      </div>
      ${renderFaqList(SITE_CONFIG.homeFaqs)}
    </div>
  </section>

  <div class="container">
    ${renderAdSlot('home-bottom', 'مساحة إعلانية سفلية نظيفة — خارج منطقة طباعة المستندات')}
  </div>
</main>

${renderFooter('')}
<script src="js/contracts-data.js" defer></script>
<script src="js/app.js" defer></script>
<script src="js/ads-config.js" defer></script>
</body>
</html>`;

  writeUtf8('index.html', html);
}

// ============================================================================
// 2. Generate Standalone SEO Contract Pages (${CONTRACTS.length})
// ============================================================================
function generateContractPages() {
  const ogImage = `${BASE}/assets/og-feature-1200x630.png`;

  CONTRACTS.forEach((c) => {
    const cat = CATEGORY_MAP[c.category];
    const related = CONTRACTS.filter((item) => item.category === c.category && item.slug !== c.slug).slice(0, 4);
    const canonical = `${BASE}/contracts/${c.slug}.html`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${BASE}/` },
            { '@type': 'ListItem', position: 2, name: cat.name, item: `${BASE}/#cat-${cat.id}` },
            { '@type': 'ListItem', position: 3, name: c.title, item: canonical }
          ]
        },
        {
          '@type': 'WebApplication',
          name: c.title,
          url: canonical,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'All',
          inLanguage: 'ar',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: c.seoDescription
        },
        {
          '@type': 'FAQPage',
          mainEntity: c.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a }
          }))
        }
      ]
    };

    const html = `${buildHead({
      title: `${c.seoTitle} | ${SITE_CONFIG.shortName}`,
      description: c.seoDescription,
      canonical,
      ogImage,
      prefix: '../',
      extraCss: '<link rel="stylesheet" href="../css/print.css">',
      jsonLd
    })}
<body class="has-builder" data-contract-slug="${c.slug}">
${renderHeader('../', 'contract')}

<section class="page-hero-compact no-print">
  <div class="container">
    <nav class="breadcrumb" aria-label="مسار التنقل">
      <a href="../index.html">الرئيسية</a>
      <span>/</span>
      <a href="../index.html#cat-${cat.id}">${esc(cat.name)}</a>
      <span>/</span>
      <span>${esc(c.title)}</span>
    </nav>
    <div class="page-title-row">
      <div>
        <h1>${esc(c.title)}</h1>
        <p>${esc(c.shortDesc)}</p>
      </div>
      <div class="save-status-pill" role="status" aria-live="polite">
        <span class="save-dot"></span>
        <span id="saveStatusText">حفظ تلقائي محلي مفعّل</span>
      </div>
    </div>
  </div>
</section>

<main id="mainContent" class="container">
  ${renderDisclaimer()}
  ${renderAdSlot('contract-top', 'مساحة إعلانية خارج منطقة الطباعة — لن تظهر في ورقة A4 أو ملف PDF')}

  <!-- تبويبات الموبايل بين التعبئة والمعاينة -->
  <div class="mobile-builder-tabs no-print" role="tablist" aria-label="التبديل بين التعبئة والمعاينة">
    <button type="button" class="mobile-tab-btn active" data-view="form" role="tab" aria-selected="true">تعبئة البيانات</button>
    <button type="button" class="mobile-tab-btn" data-view="preview" role="tab" aria-selected="false">معاينة ورقة A4</button>
  </div>

  <!-- مساحة العمل: النموذج يمين + معاينة A4 يسار -->
  <div class="builder-workspace" id="builderWorkspace" data-mobile-view="form">
    <section class="form-panel no-print" aria-label="نموذج تعبئة بيانات العقد">
      <div id="builderFormMount">
        <noscript><p>يتطلب هذا المحرر التفاعلي تفعيل JavaScript في المتصفح لمعاينة وتخصيص العقد.</p></noscript>
      </div>
    </section>

    <section class="preview-panel" aria-label="معاينة ورقة A4 المباشرة">
      <div class="preview-toolbar no-print">
        <div class="preview-toolbar-title">معاينة A4 فورية للطباعة</div>
        <div class="preview-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="print">${ICONS.print} طباعة / حفظ PDF</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="copy">${ICONS.copy} نسخ النص</button>
          <button type="button" class="btn btn-whatsapp btn-sm" data-action="whatsapp">${ICONS.share} واتساب</button>
        </div>
      </div>

      <div class="preview-font-bar no-print" role="group" aria-label="اختيار خط الورقة والطباعة">
        <span class="preview-font-label">${ICONS.type} خط الورقة والطباعة:</span>
        <div class="font-segmented" id="docFontSwitcher">
          <button type="button" class="font-btn active" data-doc-font="doc-font-naskh" aria-pressed="true">نسخ رسمي</button>
          <button type="button" class="font-btn" data-doc-font="doc-font-ruqaa" aria-pressed="false">رقعة أنيق</button>
          <button type="button" class="font-btn" data-doc-font="doc-font-modern" aria-pressed="false">حديث واضح</button>
        </div>
      </div>

      <div class="a4-scroll-wrap">
        <article class="a4-paper font-md doc-font-naskh" id="a4Paper" aria-label="مستند العقد الجاهز للطباعة">
          <div class="a4-inner-frame">
            <h2 class="doc-title">${esc(c.title)}</h2>
            <p class="doc-preamble">${esc(c.shortDesc)}</p>
          </div>
        </article>
      </div>
    </section>
  </div>

  <!-- إرشادات مختصرة لتحسين SEO والفائدة -->
  <section class="seo-summary-box no-print">
    <h2>نصائح مهمة قبل توقيع ${esc(c.title)}</h2>
    <p>${esc(c.seoDescription)}</p>
    <ul class="seo-checklist">
      <li>تأكد من مطابقة الأسماء وأرقام الهويات/السجلات مع المستندات الرسمية السارية لكل طرف.</li>
      <li>تحقق من كتابة المبالغ المالية والتواريخ رقماً وكتابةً دون ترك خانات فارغة عند التوقيع.</li>
      <li>اختر الصياغة المناسبة لبلدك (عامة / السعودية / مصر) ثم راجع البنود الإضافية أو استشر مختصاً عند الحاجة.</li>
      <li>اضغط «طباعة / حفظ PDF» واحتفظ بنسخة ورقية موقعة ونسخة رقمية آمنة لدى كل طرف.</li>
    </ul>
  </section>

  ${renderAdSlot('contract-mid', 'مساحة إعلانية أسفل منطقة المعاينة — معزولة تماماً عن الطباعة')}

  <!-- الأسئلة الشائعة الخاصة بهذا العقد -->
  <section class="section faq-section no-print" style="padding-bottom:10px;">
    <div class="section-header">
      <div>
        <span class="section-kicker">معلومات قانونية استرشادية</span>
        <h2 class="section-title">الأسئلة الشائعة حول ${esc(c.title)}</h2>
      </div>
    </div>
    ${renderFaqList(c.faqs)}
  </section>

  <!-- عقود ذات صلة -->
  <section class="section related-section no-print">
    <div class="section-header">
      <div>
        <span class="section-kicker">من نفس القسم</span>
        <h2 class="section-title">نماذج أخرى في «${esc(cat.name)}»</h2>
      </div>
      <a class="btn btn-secondary btn-sm" href="../index.html#cat-${cat.id}">عرض القسم كاملاً ${ICONS.arrowLeft}</a>
    </div>
    <div class="contracts-grid">
      ${related.map((r) => `
        <a class="contract-card" href="${r.slug}.html">
          <div class="card-top"><span class="card-cat-pill">${esc(cat.name)}</span></div>
          <h4>${esc(r.title)}</h4>
          <p>${esc(r.shortDesc)}</p>
          <div class="card-cta"><span>فتح النموذج</span>${ICONS.arrowLeft}</div>
        </a>`).join('')}
    </div>
  </section>
</main>

<!-- شريط الإجراءات الثابت على الموبايل -->
<div class="mobile-sticky-bar no-print" role="region" aria-label="إجراءات سريعة للعقد">
  <button type="button" class="btn btn-primary btn-sm" data-action="print">${ICONS.print} PDF / طباعة</button>
  <button type="button" class="btn btn-secondary btn-sm" data-action="copy">${ICONS.copy} نسخ</button>
  <button type="button" class="btn btn-whatsapp btn-sm" data-action="whatsapp">${ICONS.share} واتساب</button>
</div>

${renderPlatformsAndAppsSection()}
${renderFooter('../')}

<script src="../js/contracts-data.js"></script>
<script src="../js/tafqeet.js"></script>
<script src="../js/app.js"></script>
<script src="../js/builder.js"></script>
<script src="../js/ads-config.js" defer></script>
</body>
</html>`;

    writeUtf8(`contracts/${c.slug}.html`, html);
  });
}

// ============================================================================
// 2B. Generate calculators.html (Employee & EOS Calculators)
// ============================================================================
function generateCalculatorsPage() {
  const canonical = `${BASE}/calculators.html`;
  const ogImage = `${BASE}/assets/og-feature-1200x630.png`;
  const calcFaqs = [
    {
      q: 'هل تدعم حاسبة مكافأة نهاية الخدمة نظام العمل السعودي والمصري معاً؟',
      a: 'نعم، يمكنك التبديل الفوري بين نظام العمل السعودي (بالريال السعودي ر.س) ونظام العمل المصري (بالجنيه المصري ج.م) مع تحديث العملة والقواعد الاسترشادية والمسميات النظامية تلقائياً.'
    },
    {
      q: 'كيف تُحسب مكافأة نهاية الخدمة عند الاستقالة في السعودية؟',
      a: 'وفق المادة (85) من نظام العمل السعودي: لأقل من سنتين (0%)، من سنتين إلى أقل من 5 سنوات (ثلث المكافأة 33.33%)، من 5 إلى أقل من 10 سنوات (ثلثا المكافأة 66.67%)، وعند 10 سنوات فأكثر (100% كاملة).'
    },
    {
      q: 'هل يمكن تحويل أرقام التصفية النهائية مباشرة إلى نموذج مخالصة نهائية؟',
      a: 'نعم، بعد إتمام الحساب اضغط على زر «إنشاء مخالصة نهائية بهذه الأرقام» لينتقل المتصفح تلقائياً إلى نموذج المخالصة المالية وقد تمّت تعبئة المبلغ الصافي والتفقيط والتفاصيل جاهزة للطباعة والتوقيع.'
    },
    {
      q: 'هل تقرير المستحقات جاهز للطباعة النظيفة على Firefox وChrome؟',
      a: 'نعم، صُمم ملف التنسيق الخاص بالطباعة (@media print) لإخفاء كافة القوائم والأزرار والإعلانات وإخراج تقرير A4 رسمي أبيض ونظيف بدون تداخل صفحات أو زوائد الواجهة على متصفحات Firefox وChrome.'
    }
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'حاسبات الموظفين ومكافأة نهاية الخدمة', item: canonical }
        ]
      },
      {
        '@type': 'WebApplication',
        name: 'حاسبات الموظفين ومكافأة نهاية الخدمة (السعودية ومصر)',
        url: canonical,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        inLanguage: 'ar',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: 'حاسبات متكاملة لمكافأة نهاية الخدمة (السعودية ومصر)، بدل الإجازات السنوية، ساعات العمل الإضافي والخصومات، وصافي التصفية النهائية مع تفقيط تلقائي بالعربي وتصدير مخالصة نهائية وطباعة PDF.'
      },
      {
        '@type': 'FAQPage',
        mainEntity: calcFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };

  const html = `${buildHead({
    title: `حاسبات الموظفين ومكافأة نهاية الخدمة (السعودية ومصر) | ${SITE_CONFIG.shortName}`,
    description: 'احسب مكافأة نهاية الخدمة وفق نظام العمل السعودي والمصري، بدل الإجازات السنوية، ساعات العمل الإضافي والخصومات، وصافي التصفية النهائية مع تفقيط عربي تلقائي، طباعة PDF رسمية، وإنشاء مخالصة نهائية مباشرة.',
    canonical,
    ogImage,
    prefix: '',
    extraCss: '<link rel="stylesheet" href="css/print.css">',
    jsonLd
  })}
<body class="has-builder page-calculators">
${renderHeader('', 'calculators')}

<section class="page-hero-compact no-print">
  <div class="container">
    <nav class="breadcrumb" aria-label="مسار التنقل">
      <a href="index.html">الرئيسية</a>
      <span>/</span>
      <span>حاسبات الموظفين ومكافأة نهاية الخدمة</span>
    </nav>
    <div class="page-title-row">
      <div>
        <h1>حاسبات الموظفين ومكافأة نهاية الخدمة</h1>
        <p>حساب فوري ودقيق وفق نظام العمل السعودي والمصري: نهاية الخدمة، بدل الإجازات، الإضافي والخصومات، وصافي التصفية النهائية مع تفقيط عربي تلقائي وتقرير A4 جاهز للطباعة.</p>
      </div>
      <div class="save-status-pill" role="status" aria-live="polite">
        <span class="save-dot"></span>
        <span>حفظ تلقائي محلي مفعّل</span>
      </div>
    </div>
  </div>
</section>

<main id="mainContent" class="container">
  ${renderDisclaimer()}
  ${renderAdSlot('calc-top', 'مساحة إعلانية خارج منطقة طباعة تقرير المستحقات PDF')}

  <div id="calculatorsMount">
    <noscript><p>تتطلب حاسبات الموظفين تفعيل JavaScript في المتصفح.</p></noscript>
  </div>

  ${renderAdSlot('calc-bottom', 'مساحة إعلانية أسفل التقرير — معزولة تماماً عن الطباعة')}

  <section class="section faq-section no-print" style="padding-bottom:10px;">
    <div class="section-header">
      <div>
        <span class="section-kicker">إرشادات استرشادية</span>
        <h2 class="section-title">الأسئلة الشائعة حول حاسبات الموظفين ومكافأة نهاية الخدمة</h2>
      </div>
    </div>
    ${renderFaqList(calcFaqs)}
  </section>
</main>

<div class="mobile-sticky-bar no-print" role="region" aria-label="إجراءات سريعة لتقرير المستحقات">
  <button type="button" class="btn btn-primary btn-sm" data-calc-action="print">${ICONS.print} PDF / طباعة</button>
  <button type="button" class="btn btn-gold btn-sm" data-calc-action="clearance">مخالصة نهائية</button>
  <button type="button" class="btn btn-whatsapp btn-sm" data-calc-action="whatsapp">${ICONS.share} واتساب</button>
</div>

${renderPlatformsAndAppsSection()}
${renderFooter('')}

<script src="js/tafqeet.js"></script>
<script src="js/app.js"></script>
<script src="js/calculators.js"></script>
<script src="js/ads-config.js" defer></script>
</body>
</html>`;

  writeUtf8('calculators.html', html);
}

// ============================================================================
// 3. Generate privacy.html
// ============================================================================
function generatePrivacyPage() {
  const html = `${buildHead({
    title: `سياسة الخصوصية | ${SITE_CONFIG.name}`,
    description: 'سياسة الخصوصية لمنصة صانع العقود والنماذج الرسمية الجاهزة: معالجة محلية 100% داخل المتصفح دون إرسال بيانات المستخدمين لأي خادم.',
    canonical: `${BASE}/privacy.html`,
    ogImage: `${BASE}/assets/og-feature-1200x630.png`,
    prefix: ''
  })}
<body>
${renderHeader('', 'privacy')}
<main id="mainContent" class="container">
  <article class="prose-card">
    <h1>سياسة الخصوصية وإخلاء المسؤولية</h1>
    <p>آخر تحديث: ${TODAY}</p>
    <p>نُقدّر خصوصيتك بالكامل في موقع <strong>«${esc(SITE_CONFIG.name)}»</strong>. صُمم الموقع ليعمل بأمان وشفافية تامة داخل متصفحك فقط (Client-Side).</p>

    <h2>1. عدم جمع أو تخزين بيانات العقود على أي خادم</h2>
    <p>لا يمتلك هذا الموقع قاعدة بيانات خارجية ولا يقوم بإرسال أي بيانات تُدخلها في العقود (مثل الأسماء، أرقام الهوية، العناوين، أرقام الجوال، أو المبالغ المالية) إلى أي خادم أو طرف ثالث. جميع عمليات المعاينة والنسخ والطباعة تتم محلياً على جهازك فقط.</p>

    <h2>2. التخزين المحلي (LocalStorage)</h2>
    <p>لتسهيل عملك ومنع ضياع ما تكتبه عند تحديث الصفحة، يحفظ الموقع مسودة العقد تلقائياً داخل ذاكرة متصفحك المحلية (<code>localStorage</code>). يمكنك مسحها في أي لحظة عبر زر «مسح وإعادة ضبط» داخل صفحة العقد أو عبر حذف بيانات المتصفح.</p>

    <h2>3. ملفات تعريف الارتباط وإعلانات Google AdSense وطرق التحكم بها</h2>
    <p>قد تحتوي نسخ الويب العامة على مساحات مخصصة لخدمة إعلانات <strong>Google AdSense</strong> عند تفعيلها لدعم استمرارية تطوير المنصة مجاناً. قد تستخدم Google ومورّدوها ملفات تعريف الارتباط (Cookies) لعرض إعلانات ملائمة لزيارتك، ولا تتصل هذه الإعلانات أبداً بمحتوى العقود الذي تكتبه محلياً، كما تُخفى تماماً أثناء الطباعة وحفظ PDF وفي وضع التطبيق المستقل. يمكنك إدارة أو إيقاف الإعلانات المخصصة عبر <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">إعدادات إعلانات Google</a> أو إعدادات متصفحك.</p>
    <p>روابط قانونية مكملة: <a href="https://abuelkher3344-del.github.io/privacy-policy.html" target="_blank" rel="noopener noreferrer">سياسة الخصوصية الموحدة</a> • <a href="https://abuelkher3344-del.github.io/terms.html" target="_blank" rel="noopener noreferrer">الشروط والأحكام</a> • <a href="https://abuelkher3344-del.github.io/about.html" target="_blank" rel="noopener noreferrer">من نحن</a> • <a href="https://abuelkher3344-del.github.io/contact.html" target="_blank" rel="noopener noreferrer">اتصل بنا</a>.</p>

    <h2>4. الروابط الخارجية</h2>
    <p>يضم الموقع روابط لمواقعنا الرسمية الشقيقة وتطبيقاتنا المنشورة والجاهزة للاستخدام فقط. تخضع تلك المواقع لسياسات الخصوصية الخاصة بها.</p>

    <h2>5. إخلاء المسؤولية القانونية</h2>
    <p>جميع العقود والنماذج المتاحة هي نماذج استرشادية تهدف إلى مساعدة المستخدم في صياغة مسودات منظّمة، ولا تُعدّ استشارة قانونية متخصصة أو بديلاً عن التوثيق الرسمي لدى الجهات المختصة في بلدك.</p>

    <h2>6. التواصل</h2>
    <p>لأي استفسار أو ملاحظة أو طلب تحسين، يمكنك التواصل معنا مباشرة عبر البريد الإلكتروني: <a href="mailto:${esc(SITE_CONFIG.email)}">${esc(SITE_CONFIG.email)}</a></p>
  </article>
</main>
${renderFooter('')}
<script src="js/app.js" defer></script>
<script src="js/ads-config.js" defer></script>
</body>
</html>`;
  writeUtf8('privacy.html', html);
}

// ============================================================================
// 4. Generate SEO & Static Hosting Files
// ============================================================================
function generateMetaFiles() {
  // sitemap.xml
  const urls = [
    { loc: `${BASE}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${BASE}/calculators.html`, priority: '0.92', changefreq: 'weekly' },
    { loc: `${BASE}/privacy.html`, priority: '0.4', changefreq: 'monthly' },
    ...CONTRACTS.map((c) => ({
      loc: `${BASE}/contracts/${c.slug}.html`,
      priority: '0.85',
      changefreq: 'monthly'
    }))
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
  writeUtf8('sitemap.xml', sitemap);

  // robots.txt
  const robots = `User-agent: *
Allow: /

Sitemap: ${BASE}/sitemap.xml
`;
  writeUtf8('robots.txt', robots);

  // ads.txt
  writeUtf8('ads.txt', `# ملف التحقق من البائعين المعتمدين لإعلانات الويب (ads.txt) — منظومة أبو الخير للتقنية\n# بعد اعتماد حساب Google AdSense، أزل علامة (#) من السطر التالي واستبدل pub-XXXXXXXXXXXXXXXX بمعرّف الناشر الفعلي:\n# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n`);

  // .nojekyll
  writeUtf8('.nojekyll', '');

  // manifest.webmanifest
  const manifest = {
    id: '/contracts-builder-pro/',
    name: SITE_CONFIG.name,
    short_name: SITE_CONFIG.shortName,
    description: `${CONTRACTS.length} عقداً ونموذجاً عربياً جاهزاً بصياغات عامة والسعودية ومصر مع مبدّل خطوط عربية، وضع ليلي ونهاري، ومعاينة A4 وطباعة PDF نظيفة.`,
    lang: 'ar',
    dir: 'rtl',
    start_url: '/contracts-builder-pro/',
    scope: '/contracts-builder-pro/',
    display: 'standalone',
    background_color: '#f4f6fa',
    theme_color: '#0f294a',
    icons: [
      { src: 'assets/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: 'assets/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
    ]
  };
  writeUtf8('manifest.webmanifest', JSON.stringify(manifest, null, 2) + '\n');

  // sw.js (official site caching shell — standalone app installs via /contracts-builder-app/)
  const swJs = `const CACHE_NAME = 'cbp-site-v3';
const CORE_ASSETS = [
  './',
  './index.html',
  './calculators.html',
  './privacy.html',
  './css/styles.css',
  './css/print.css',
  './js/tafqeet.js',
  './js/contracts-data.js',
  './js/app.js',
  './js/builder.js',
  './js/calculators.js',
  './js/ads-config.js',
  './assets/icon.svg',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetched;
    })
  );
});
`;
  writeUtf8('sw.js', swJs);

  // README.md
  const readme = `# صانع العقود والنماذج الرسمية الجاهزة (Contracts Builder Pro)

موقع عربي سريع وخفيف يعمل بالكامل على جانب العميل (**Client-Side 100%**) بدون سيرفر أو تسجيل دخول، يضم **${CONTRACTS.length} عقداً ونموذجاً رسمياً استرشادياً** عبر **${CATEGORIES.length} أقسام شاملة**.

- **الرابط المباشر (GitHub Pages):** ${BASE}/
- **مستودع GitHub:** ${SITE_CONFIG.repoUrl}

## الأقسام المشمولة (${CONTRACTS.length} نموذجاً)
${CATEGORIES.map((cat) => {
  const items = CONTRACTS.filter((c) => c.category === cat.id);
  return `### ${cat.name} (${items.length})\n` + items.map((c) => `- [${c.title}](contracts/${c.slug}.html)`).join('\n');
}).join('\n\n')}

## أبرز المزايا
- **قسم مستقل لحاسبات الموظفين ومكافأة نهاية الخدمة** (\`calculators.html\`): يدعم نظام العمل السعودي والمصري، بدل الإجازات السنوية، ساعات العمل الإضافي والخصومات، والتصفية النهائية مع تفقيط تلقائي بالعربي وتصدير مباشر إلى نموذج المخالصة النهائية.
- **عقد بيع وتمليك شقة سكنية (مصر)** (\`contracts/egypt-apartment-sale.html\`): مضبوط وفق القانون والعرف العقاري المصري شاملاً الرقم القومي (14 رقم)، الحدود الأربعة، حصة الأرض، التفقيط التلقائي للثمن، جدول الأقساط، المرافق، والشرط الجزائي.
- بحث عربي فوري مع تصفية حسب القسم.
- تبديل سريع للصياغة القانونية والعملة والهويات (**عامة / السعودية / مصر**).
- مُبدّل خطوط عربية أصيلة داخل المحرر (**نسخ رسمي Amiri / Noto Naskh** — **رقعة أنيق Aref Ruqaa** — **حديث واضح Cairo**) متوافق مع الطباعة وPDF.
- زر وضع ليلي / نهاري (**Dark / Light Mode**) مع حفظ تلقائي في \`LocalStorage\` وبقاء ورقة A4 بيضاء للطباعة.
- حفظ تلقائي محلي في المتصفح (\`LocalStorage\`) مع استعادة المسودة.
- معاينة **A4** فورية وطباعة/حفظ **PDF** نظيف (\`@media print\`).
- نسخ النص الكامل ومشاركة سريعة عبر **واتساب**.
- صفحات مستقلة لكل عقد لدعم **SEO** و **FAQPage Schema** ومساحات منظّمة لـ **Google AdSense** خارج منطقة الطباعة.
- تنويه قانوني واضح أن جميع النماذج استرشادية.

## إعادة توليد الصفحات بعد تعديل البيانات
\`\`\`bash
node scripts/build-pages.mjs
\`\`\`

## روابطنا الرسمية
- **موقع أبو الخير للتقنية:** https://abuelkher3344-del.github.io/
- **موقع نقل العفش (FastSafe Moving):** https://abuelkher3344-del.github.io/fast-safe-moving-sa/

---
**${SITE_CONFIG.signature}** — ${SITE_CONFIG.email}
`;
  writeUtf8('README.md', readme);

  // .gitignore (strictly prevents committing secrets, keys, archives, or private folders)
  const gitignore = `# Secrets & credentials
.env
.env.*
*.env
*.key
*.pem
*.p12
*.pfx
*.jks
*.keystore
signing-info.txt
secrets.*
credentials.*
*secret*
*password*

# Private reference folders
05_مهم_جداً_لا_غنى_عنه/
الكلمات السرية ومفاتيح التحديثات المستقبلية/

# Build & archive bundles
*.zip
*.tar.gz
*.aab
*.apk
node_modules/
dist/
*.log
.DS_Store
Thumbs.db
`;
  writeUtf8('.gitignore', gitignore);
}

generateHomePage();
generateContractPages();
generateCalculatorsPage();
generatePrivacyPage();
generateMetaFiles();

console.log(`SUCCESS: Generated index.html, calculators.html, privacy.html, ${CONTRACTS.length} contract pages, sitemap.xml, robots.txt, ads.txt, manifest.webmanifest, README.md, .gitignore`);
