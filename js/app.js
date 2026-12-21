/* ============================================================================
   صانع العقود والنماذج الرسمية الجاهزة — Shared UI & Homepage Controller
   Instant Arabic search, category filters, saved-draft badges, FAQ, mobile nav
   ============================================================================ */

(function () {
  'use strict';

  function normalizeArabic(text) {
    if (!text) return '';
    return String(text)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // remove tashkeel & tatweel
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function showToast(message) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container no-print';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  // Expose helper globally for builder.js
  window.CBP_UI = { showToast, normalizeArabic };

  // Mobile Menu Toggle
  function initMobileMenu() {
    const toggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    if (!toggle || !navLinks) return;

    toggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // FAQ Accordion
  function initFaq() {
    document.querySelectorAll('.faq-item').forEach((item) => {
      const btn = item.querySelector('.faq-question');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const isOpen = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    });
  }

  // Homepage Catalog Search & Filters
  function initCatalog() {
    const searchInput = document.getElementById('contractSearch');
    const clearBtn = document.getElementById('searchClear');
    const pills = document.querySelectorAll('.filter-pill[data-category]');
    const categoryBlocks = document.querySelectorAll('.category-block[data-category]');
    const cards = document.querySelectorAll('.contract-card[data-slug]');
    const countBadge = document.getElementById('resultsCount');
    const emptyState = document.getElementById('emptyState');
    const resetEmptyBtn = document.getElementById('resetFiltersBtn');
    const quickTags = document.querySelectorAll('.quick-tag[data-query]');

    if (!cards.length) return;

    let activeCategory = 'all';

    // Show "مسودة محفوظة" badge on cards with localStorage drafts
    cards.forEach((card) => {
      const slug = card.getAttribute('data-slug');
      try {
        const raw = localStorage.getItem('cbp_draft_' + slug);
        if (raw) {
          const parsed = JSON.parse(raw);
          const hasData = parsed && parsed.values && Object.values(parsed.values).some((v) => v && String(v).trim() !== '');
          if (hasData) {
            const badge = card.querySelector('.card-draft-badge');
            if (badge) badge.classList.add('visible');
          }
        }
      } catch (e) {
        // Ignore storage errors
      }
    });

    function applyFilter() {
      const query = normalizeArabic(searchInput ? searchInput.value : '');
      if (clearBtn) {
        clearBtn.classList.toggle('visible', query.length > 0);
      }

      let visibleTotal = 0;

      categoryBlocks.forEach((block) => {
        const blockCat = block.getAttribute('data-category');
        const blockMatchesCat = activeCategory === 'all' || activeCategory === blockCat;
        let blockVisibleCount = 0;

        block.querySelectorAll('.contract-card').forEach((card) => {
          const searchHaystack = normalizeArabic(card.getAttribute('data-search') || card.textContent);
          const matchesQuery = !query || searchHaystack.includes(query);
          const show = blockMatchesCat && matchesQuery;
          card.style.display = show ? '' : 'none';
          if (show) {
            blockVisibleCount++;
            visibleTotal++;
          }
        });

        block.style.display = blockVisibleCount > 0 ? '' : 'none';
        const countEl = block.querySelector('.category-count');
        if (countEl) {
          countEl.textContent = blockVisibleCount + (blockVisibleCount === 1 ? ' نموذج' : ' نماذج');
        }
      });

      if (countBadge) {
        countBadge.textContent = `عرض ${visibleTotal} من ${cards.length} عقداً ونموذجاً`;
      }
      if (emptyState) {
        emptyState.classList.toggle('visible', visibleTotal === 0);
      }
    }

    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.focus();
        applyFilter();
      });
    }

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        activeCategory = pill.getAttribute('data-category') || 'all';
        pills.forEach((p) => {
          const isActive = p === pill;
          p.classList.toggle('active', isActive);
          p.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        applyFilter();
      });
    });

    quickTags.forEach((tag) => {
      tag.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = tag.getAttribute('data-query') || '';
        activeCategory = 'all';
        pills.forEach((p) => {
          const isAll = p.getAttribute('data-category') === 'all';
          p.classList.toggle('active', isAll);
          p.setAttribute('aria-pressed', isAll ? 'true' : 'false');
        });
        applyFilter();
        const catalogEl = document.getElementById('catalog');
        if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (resetEmptyBtn) {
      resetEmptyBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        activeCategory = 'all';
        pills.forEach((p) => {
          const isAll = p.getAttribute('data-category') === 'all';
          p.classList.toggle('active', isAll);
          p.setAttribute('aria-pressed', isAll ? 'true' : 'false');
        });
        applyFilter();
      });
    }

    // Optional demo scroll for direct section preview / screenshot capture
    const params = new URLSearchParams(window.location.search);
    const demoScroll = params.get('demoScroll');
    if (demoScroll) {
      const target = document.getElementById(demoScroll);
      if (target) {
        const doJump = () => {
          document.documentElement.style.scrollBehavior = 'auto';
          const top = target.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo(0, Math.max(0, top));
        };
        doJump();
        window.addEventListener('load', doJump);
      }
    }

    applyFilter();
  }

  // Dark / Light Mode Toggle with LocalStorage Persistence
  function initThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    function getCurrentTheme() {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function applyTheme(theme, notify) {
      const next = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      if (metaTheme) {
        metaTheme.setAttribute('content', next === 'dark' ? '#0b1220' : '#0f294a');
      }
      if (toggle) {
        const isDark = next === 'dark';
        toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        toggle.setAttribute('aria-label', isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
        const label = toggle.querySelector('.theme-toggle-label');
        if (label) label.textContent = isDark ? 'الوضع النهاري' : 'الوضع الليلي';
      }
      if (notify) {
        try {
          localStorage.setItem('cbp_theme', next);
        } catch (e) {
          // ignore
        }
        showToast(next === 'dark' ? 'تم تفعيل الوضع الليلي (ورقة A4 تبقى بيضاء للطباعة)' : 'تم تفعيل الوضع النهاري');
      }
    }

    applyTheme(getCurrentTheme(), false);

    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initMobileMenu();
    initFaq();
    initCatalog();
    if ('serviceWorker' in navigator && location.pathname.includes('/contracts-builder-pro')) {
      navigator.serviceWorker.register('/contracts-builder-pro/sw.js').catch(() => {});
    }
  });
})();
