(function () {
  "use strict";

  const state = {
    language: "",
    content: null,
    gallery: [],
    lightboxIndex: 0,
    lastFocused: null,
    revealObserver: null,
    navObserver: null
  };

  const dom = {};

  function cacheDom() {
    dom.header = document.querySelector("[data-header]");
    dom.brand = document.querySelector("[data-brand]");
    dom.nav = document.querySelector("[data-nav]");
    dom.navList = dom.nav.querySelector("ul");
    dom.navToggle = document.querySelector("[data-nav-toggle]");
    dom.langSwitcher = document.querySelector("[data-lang-switcher]");
    dom.skipLink = document.querySelector("[data-skip-link]");
    dom.progress = document.querySelector("[data-progress]");
    dom.footer = document.querySelector('[data-section="footer"]');
    dom.sections = {
      hero: document.querySelector('[data-section="hero"]'),
      intro: document.querySelector('[data-section="intro"]'),
      timeline: document.querySelector('[data-section="timeline"]'),
      school: document.querySelector('[data-section="school"]'),
      gallery: document.querySelector('[data-section="gallery"]'),
      video: document.querySelector('[data-section="video"]'),
      quote: document.querySelector('[data-section="quote"]'),
      closing: document.querySelector('[data-section="closing"]')
    };
    dom.lightbox = document.querySelector("[data-lightbox]");
    dom.lightboxImage = document.querySelector("[data-lightbox-image]");
    dom.lightboxCaption = document.querySelector("[data-lightbox-caption]");
    dom.lightboxCounter = document.querySelector("[data-lightbox-counter]");
    dom.lightboxClose = document.querySelector("[data-lightbox-close]");
    dom.lightboxPrev = document.querySelector("[data-lightbox-prev]");
    dom.lightboxNext = document.querySelector("[data-lightbox-next]");
  }

  function init() {
    cacheDom();

    I18n.init({
      languages: window.SITE_CONTENT.languages,
      defaultLanguage: window.SITE_CONTENT.defaultLanguage,
      content: window.SITE_CONTENT.content
    });

    I18n.onChange(render);
    render(I18n.getLanguage());
    bindEvents();
    updateHeader();
    updateProgress();
  }

  function render(language) {
    state.language = language;
    state.content = I18n.getContent();

    closeLightbox();
    closeMenu();

    document.documentElement.lang = language;
    document.title = state.content.meta.title;
    updateMetaDescription(state.content.meta.description);

    renderLanguageSwitcher();
    renderHeader();
    renderSections();
    attachImageFallbacks();
    refreshRevealObserver();
    refreshNavObserver();
  }

  function renderLanguageSwitcher() {
    const { ui } = state.content;
    const languages = I18n.getLanguages();

    if (languages.length < 2) {
      dom.langSwitcher.hidden = true;
      dom.langSwitcher.innerHTML = "";
      return;
    }

    dom.langSwitcher.hidden = false;
    dom.langSwitcher.setAttribute("aria-label", ui.language);
    dom.langSwitcher.innerHTML = languages.map((language) => {
      const isActive = language.code === state.language;
      return `
        <button class="lang-btn${isActive ? " is-active" : ""}" type="button"
          data-lang="${language.code}" lang="${language.code}"
          title="${language.name}" aria-label="${language.name}"
          aria-pressed="${isActive}">${language.label}</button>
      `;
    }).join("");
  }

  function renderHeader() {
    const { brand, nav, ui } = state.content;

    dom.brand.textContent = brand;
    dom.brand.href = "#hero";
    dom.nav.setAttribute("aria-label", ui.navigation);
    dom.navList.innerHTML = nav.map((item) => (
      `<li><a href="${item.href}">${item.label}</a></li>`
    )).join("");
    dom.navToggle.setAttribute("aria-label", ui.menu);
    dom.navToggle.setAttribute("aria-expanded", "false");
    dom.skipLink.textContent = ui.skip;
    dom.skipLink.href = "#story";
  }

  function renderSections() {
    const content = state.content;

    dom.sections.hero.innerHTML = heroTemplate(content.hero, content.ui);
    dom.sections.intro.innerHTML = introTemplate(content.intro);
    dom.sections.timeline.innerHTML = timelineTemplate(content.timeline);
    dom.sections.school.innerHTML = schoolTemplate(content.school);
    dom.sections.gallery.innerHTML = galleryTemplate(content.gallery);
    dom.sections.video.innerHTML = videoTemplate(content.video);
    dom.sections.quote.innerHTML = quoteTemplate(content.quote);
    dom.sections.closing.innerHTML = closingTemplate(content.closing);
    dom.footer.innerHTML = footerTemplate(content.footer, content.brand, content.ui);
  }

  function heroTemplate(hero, ui) {
    return `
      <div class="hero-media">
        <img src="${hero.image}" alt="${hero.imageAlt}" fetchpriority="high" data-image>
      </div>
      <div class="container hero-inner">
        <p class="hero-eyebrow">${hero.eyebrow}</p>
        <h1 class="hero-title">${hero.title}</h1>
        <p class="hero-subtitle">${hero.subtitle}</p>
        <div class="hero-actions">
          <a class="btn" href="${hero.cta.href}">${hero.cta.label}<span aria-hidden="true">→</span></a>
          <span class="scroll-hint">${ui.scroll}<span class="scroll-hint-line" aria-hidden="true"></span></span>
        </div>
      </div>
    `;
  }

  function introTemplate(intro) {
    const paragraphs = intro.paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("");
    const stats = intro.stats.map((stat, index) => `
      <div class="stat reveal" style="--delay: ${index * 90}ms">
        <span class="stat-value">${stat.value}</span>
        <span class="stat-label">${stat.label}</span>
      </div>
    `).join("");

    return `
      <div class="container">
        <div class="intro-grid">
          <div class="intro-heading reveal">
            <p class="eyebrow">${intro.eyebrow}</p>
            <h2 class="section-title">${intro.title}</h2>
            <p class="intro-lead">${intro.lead}</p>
          </div>
          <div class="intro-body reveal" style="--delay: 120ms">
            ${paragraphs}
            <div class="stats">${stats}</div>
          </div>
        </div>
      </div>
    `;
  }

  function timelineTemplate(timeline) {
    const items = timeline.items.map((item, index) => {
      const position = item.imagePosition ? ` style="object-position: ${item.imagePosition}"` : "";
      const media = item.image
        ? `<div class="timeline-media"><img src="${item.image}" alt="${item.imageAlt || ""}" loading="lazy" data-image${position}></div>`
        : "";

      return `
        <li class="timeline-item reveal" style="--delay: ${Math.min(index, 3) * 80}ms">
          <article class="timeline-card${item.image ? "" : " timeline-card--text"}">
            ${media}
            <div class="timeline-body">
              <span class="timeline-year">${item.year}</span>
              <h3 class="timeline-title">${item.title}</h3>
              <p class="timeline-text">${item.text}</p>
            </div>
          </article>
        </li>
      `;
    }).join("");

    return `
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">${timeline.eyebrow}</p>
          <h2 class="section-title">${timeline.title}</h2>
          <p class="section-subtitle">${timeline.subtitle}</p>
        </header>
        <ol class="timeline">${items}</ol>
      </div>
    `;
  }

  function schoolTemplate(school) {
    const buttons = school.languages.map((lang, index) => {
      const isActive = lang.code === school.defaultLang;
      return `
        <button class="school-lang-btn${isActive ? " is-active" : ""}" type="button"
          data-school-lang="${lang.code}" aria-pressed="${isActive}">
          ${lang.label}
        </button>
      `;
    }).join("");

    const paragraphs = school.texts[school.defaultLang].paragraphs
      .map((p) => `<p>${p}</p>`).join("");

    return `
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">${school.eyebrow}</p>
          <h2 class="section-title">${school.title}</h2>
          <p class="section-subtitle">${school.subtitle}</p>
        </header>
        <article class="school-card reveal">
          <div class="school-lang-switcher" role="group" aria-label="Язык справки">
            ${buttons}
          </div>
          <div class="school-text" data-school-text lang="${school.defaultLang}">
            ${paragraphs}
          </div>
        </article>
      </div>
    `;
  }

  function galleryTemplate(gallery) {
    state.gallery = gallery.items;

    const items = gallery.items.map((item, index) => {
      const position = item.imagePosition ? ` style="object-position: ${item.imagePosition}"` : "";
      return `
        <button class="gallery-item reveal" type="button" data-gallery-index="${index}"
          style="--delay: ${(index % 3) * 90}ms" aria-label="${item.alt || item.caption}">
          <img src="${item.image}" alt="${item.alt || ""}" loading="lazy" data-image${position}>
          <span class="gallery-caption">${item.caption}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow">${gallery.eyebrow}</p>
          <h2 class="section-title">${gallery.title}</h2>
          <p class="section-subtitle">${gallery.subtitle}</p>
        </header>
        <div class="gallery-grid">${items}</div>
      </div>
    `;
  }

  function videoTemplate(video) {
  return `
    <div class="container">
      <header class="section-head reveal">
        <p class="eyebrow">${video.eyebrow}</p>
        <h2 class="section-title">${video.title}</h2>
        <p class="section-subtitle">${video.subtitle}</p>
      </header>
      <figure class="video-frame reveal">
        <div class="video-player">
          <video
            class="video-el"
            controls
            playsinline
            preload="metadata"
            poster="${video.poster}"
            data-video>
            <source src="${video.src}" type="video/mp4">
          </video>
        </div>
        <figcaption class="video-caption">
          <span class="video-caption-text">${video.caption}</span>
          <a class="video-link" href="${video.cta.href}" target="_blank" rel="noopener">
            ${video.cta.label}<span aria-hidden="true">↗</span>
          </a>
        </figcaption>
      </figure>
    </div>
  `;
}

  function quoteTemplate(quote) {
    return `
      <div class="container">
        <blockquote class="quote reveal">
          <p class="quote-text">${quote.text}</p>
          <footer class="quote-author">${quote.author}</footer>
        </blockquote>
      </div>
    `;
  }

  function closingTemplate(closing) {
    return `
      <div class="container">
        <div class="closing-card reveal">
          <p class="eyebrow">${closing.eyebrow}</p>
          <h2 class="section-title">${closing.title}</h2>
          <p class="closing-text">${closing.text}</p>
          <a class="btn" href="${closing.cta.href}">${closing.cta.label}<span aria-hidden="true">→</span></a>
        </div>
      </div>
    `;
  }

  function footerTemplate(footer, brand, ui) {
    return `
      <div class="container footer-inner">
        <p class="footer-brand">${brand}</p>
        <p class="footer-note">${footer.note}</p>
        <p class="footer-copy">© ${new Date().getFullYear()} ${footer.copyright}</p>
        <a class="footer-top" href="#hero">${ui.toTop}<span aria-hidden="true">↑</span></a>
      </div>
    `;
  }

  function updateMetaDescription(text) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = text;
  }

  function attachImageFallbacks() {
    document.querySelectorAll("img[data-image]").forEach((image) => {
      image.addEventListener("error", () => {
        image.classList.add("is-missing");
        const frame = image.closest(".hero-media, .timeline-media, .gallery-item");
        if (frame) frame.classList.add("is-missing");
      }, { once: true });
    });
  }

  function refreshRevealObserver() {
    if (state.revealObserver) state.revealObserver.disconnect();

    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    state.revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

    elements.forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        element.classList.add("is-visible");
      } else {
        state.revealObserver.observe(element);
      }
    });
  }

  function refreshNavObserver() {
    if (state.navObserver) state.navObserver.disconnect();

    const links = Array.from(dom.nav.querySelectorAll('a[href^="#"]'));
    const sections = links
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if (!("IntersectionObserver" in window) || !sections.length) return;

    const setActiveLink = (id) => {
      links.forEach((link) => {
        if (link.getAttribute("href") === `#${id}`) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    state.navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });

    sections.forEach((section) => state.navObserver.observe(section));
  }

  function bindEvents() {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    dom.langSwitcher.addEventListener("click", (event) => {
      const button = event.target.closest("[data-lang]");
      if (!button) return;
      const code = button.dataset.lang;
      if (code === I18n.getLanguage()) return;

      I18n.setLanguage(code);

      const activeButton = dom.langSwitcher.querySelector(".lang-btn.is-active");
      if (activeButton) activeButton.focus();
    });

    dom.navToggle.addEventListener("click", () => {
      if (document.body.classList.contains("nav-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    dom.nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    dom.brand.addEventListener("click", closeMenu);

    dom.sections.school.addEventListener("click", (event) => {
      const button = event.target.closest("[data-school-lang]");
      if (!button) return;

      const code = button.dataset.schoolLang;
      const school = state.content.school;
      if (!school || !school.texts[code]) return;

      dom.sections.school.querySelectorAll("[data-school-lang]").forEach((btn) => {
        const isActive = btn.dataset.schoolLang === code;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });

      const textEl = dom.sections.school.querySelector("[data-school-text]");
      if (!textEl) return;
      textEl.setAttribute("lang", code);
      textEl.innerHTML = school.texts[code].paragraphs
        .map((p) => `<p>${p}</p>`).join("");
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    dom.sections.gallery.addEventListener("click", (event) => {
      const item = event.target.closest("[data-gallery-index]");
      if (!item) return;
      openLightbox(Number(item.dataset.galleryIndex));
    });

    dom.lightboxClose.addEventListener("click", closeLightbox);
    dom.lightboxPrev.addEventListener("click", () => showLightboxImage(-1));
    dom.lightboxNext.addEventListener("click", () => showLightboxImage(1));

    dom.lightbox.addEventListener("click", (event) => {
      if (event.target === dom.lightbox) closeLightbox();
    });

    dom.lightbox.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showLightboxImage(-1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        showLightboxImage(1);
      }
    });

    dom.lightbox.addEventListener("close", () => {
      if (state.lastFocused && typeof state.lastFocused.focus === "function") {
        state.lastFocused.focus();
      }
    });
  }

  function openMenu() {
    document.body.classList.add("nav-open");
    dom.navToggle.setAttribute("aria-expanded", "true");
    dom.navToggle.setAttribute("aria-label", state.content.ui.closeMenu);
  }

  function closeMenu() {
    if (!document.body.classList.contains("nav-open")) return;
    document.body.classList.remove("nav-open");
    dom.navToggle.setAttribute("aria-expanded", "false");
    dom.navToggle.setAttribute("aria-label", state.content.ui.menu);
  }

  function onScroll() {
    updateHeader();
    updateProgress();
  }

  function updateHeader() {
    dom.header.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  function updateProgress() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
    dom.progress.style.transform = `scaleX(${progress})`;
  }

  function openLightbox(index) {
    const item = state.gallery[index];
    if (!item) return;

    state.lightboxIndex = index;
    state.lastFocused = document.activeElement;

    updateLightbox();
    if (!dom.lightbox.open) dom.lightbox.showModal();
  }

  function updateLightbox() {
    const item = state.gallery[state.lightboxIndex];
    if (!item) return;

    const { ui } = state.content;

    dom.lightboxImage.src = item.image;
    dom.lightboxImage.alt = item.alt || item.caption;
    dom.lightboxCaption.textContent = item.caption;
    dom.lightboxCounter.textContent = `${state.lightboxIndex + 1} / ${state.gallery.length}`;
    dom.lightboxClose.setAttribute("aria-label", ui.close);
    dom.lightboxPrev.setAttribute("aria-label", ui.previous);
    dom.lightboxNext.setAttribute("aria-label", ui.next);

    const hasSeveral = state.gallery.length > 1;
    dom.lightboxPrev.disabled = !hasSeveral;
    dom.lightboxNext.disabled = !hasSeveral;
  }

  function showLightboxImage(step) {
    if (!state.gallery.length) return;
    const total = state.gallery.length;
    state.lightboxIndex = (state.lightboxIndex + step + total) % total;
    updateLightbox();
  }

  function closeLightbox() {
    if (dom.lightbox && dom.lightbox.open) dom.lightbox.close();
  }

  init();
})();
