window.I18n = (function () {
  "use strict";

  const STORAGE_KEY = "heritage-language";

  let languages = [];
  let translations = {};
  let current = "";
  const listeners = [];

  function init(options) {
    languages = options.languages;
    translations = options.content;
    current = detectLanguage(options.defaultLanguage);
    document.documentElement.lang = current;
    return current;
  }

  function detectLanguage(fallback) {
    const saved = readStoredLanguage();
    if (isSupported(saved)) return saved;
    return fallback;
  }

  function isSupported(code) {
    return languages.some((language) => language.code === code);
  }

  function setLanguage(code) {
    if (!isSupported(code) || code === current) return;
    current = code;
    storeLanguage(code);
    document.documentElement.lang = code;
    listeners.forEach((listener) => listener(code));
  }

  function onChange(listener) {
    if (typeof listener === "function") listeners.push(listener);
  }

  function getLanguage() {
    return current;
  }

  function getLanguages() {
    return languages.slice();
  }

  function getContent() {
    return translations[current];
  }

  function readStoredLanguage() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function storeLanguage(code) {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch (error) {
      return;
    }
  }

  return {
    init,
    setLanguage,
    onChange,
    getLanguage,
    getLanguages,
    getContent
  };
})();
