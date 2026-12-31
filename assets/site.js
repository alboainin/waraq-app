// Language, theme and menu for every page. Load it in <head> without defer, so the first paint is already right.

// The app's App Store address. Leave it empty until the app is out: every "Coming soon" label then becomes a link.
const APP_STORE_URL = "";

(() => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // Language comes from the address: #ar, or any #ar-section, is Arabic. Everything else is English.
  // A page may opt in to the visitor's own language when the address says nothing (<html data-guess-lang>).
  const fromAddress = () => {
    const hash = location.hash;
    if (/^#ar(-|$)/.test(hash)) return "ar";
    if ("guessLang" in root.dataset && !/^#en(-|$)/.test(hash) && /^ar/.test(navigator.language)) return "ar";
    return "en";
  };
  const setLanguage = (language) => {
    if (root.dataset.lang === language) return;
    root.dataset.lang = language;
    root.lang = language === "ar" ? "ar-SA" : "en";
    root.dir = language === "ar" ? "rtl" : "ltr";
    const title = document.querySelector("title");
    if (title?.dataset.ar) {
      title.dataset.en ??= title.textContent;
      document.title = title.dataset[language];
    }
    document.dispatchEvent(new CustomEvent("waraq:language", { detail: language }));
  };
  setLanguage(fromAddress());

  const savedTheme = () => { try { return localStorage.getItem("waraq-theme"); } catch { return null; } };
  const setTheme = (theme) => {
    if (theme === "light" || theme === "dark") root.dataset.theme = theme;
    else delete root.dataset.theme;
  };
  setTheme(savedTheme());

  const topOf = (element) => element.getBoundingClientRect().top;

  // Sections come in pairs, "plans" and "ar-plans". Switching language keeps the reader at the same one.
  const samePlace = (language) => {
    const from = document.getElementById(language === "ar" ? "en" : "ar");
    const reading = [...(from?.querySelectorAll("[id]") ?? [])]
      .filter((element) => topOf(element) < innerHeight * 0.4 && document.getElementById(twin(element.id))).pop();
    return reading && document.getElementById(twin(reading.id));
  };
  const twin = (id) => (id.startsWith("ar-") ? id.slice(3) : `ar-${id}`);

  document.addEventListener("DOMContentLoaded", () => {
    // Theme
    const choices = document.querySelectorAll('input[name="theme"]');
    const saved = savedTheme() ?? "auto";
    for (const choice of choices) {
      choice.checked = choice.value === saved;
      choice.addEventListener("change", () => {
        setTheme(choice.value);
        try {
          if (choice.value === "auto") localStorage.removeItem("waraq-theme");
          else localStorage.setItem("waraq-theme", choice.value);
        } catch { /* Private browsing: the choice lasts for this page. */ }
      });
    }

    // Phone menu
    const button = document.querySelector(".menu-button");
    const menu = document.getElementById("menu");
    const setMenu = (open) => {
      menu.classList.toggle("open", open);
      button.setAttribute("aria-expanded", String(open));
    };
    if (button && menu) {
      const isOpen = () => menu.classList.contains("open");
      button.addEventListener("click", () => setMenu(!isOpen()));
      menu.addEventListener("click", (event) => { if (event.target.closest("a")) setMenu(false); });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !isOpen()) return;
        setMenu(false);
        button.focus();
      });
      document.addEventListener("pointerdown", (event) => { if (isOpen() && !event.target.closest(".top")) setMenu(false); });
      document.addEventListener("focusin", (event) => { if (isOpen() && !event.target.closest(".top")) setMenu(false); });
    }

    // Language switch
    for (const link of document.querySelectorAll("a.lang")) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const language = link.hash === "#ar" ? "ar" : "en";
        const target = scrollY > innerHeight * 0.5 ? samePlace(language) : null;
        history.pushState(history.state, "", link.hash); // the confirmation page keeps its outcome in the state
        setLanguage(language);
        if (button && menu) setMenu(false);
        if (target) target.scrollIntoView();
        else scrollTo(0, 0);
        document.querySelector(`a.lang[data-l="${language}"]`)?.focus({ preventScroll: true });
      });
    }
    addEventListener("hashchange", () => {
      const before = root.dataset.lang;
      setLanguage(fromAddress());
      if (/^(#(ar|en))?$/.test(location.hash)) scrollTo(0, 0);
      else if (before !== root.dataset.lang) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    });

    // Skip link: move without touching the address, which holds the language.
    document.querySelector(".skip")?.addEventListener("click", (event) => {
      event.preventDefault();
      document.getElementById("main").focus();
    });

    // App Store
    if (APP_STORE_URL) {
      for (const label of document.querySelectorAll(".store")) {
        const link = document.createElement("a");
        link.className = "store button";
        link.href = APP_STORE_URL;
        link.textContent = label.closest('[lang|="ar"]') ? "حمّل ورق من App Store" : "Get Waraq on the App Store";
        label.replaceWith(link);
      }
    }
  });

  window.Waraq = { calm, language: () => root.dataset.lang };
})();
