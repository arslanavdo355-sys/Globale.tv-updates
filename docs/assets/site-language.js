function setupSiteLanguage(translations, render) {
  const storageKey = 'globaletv_site_lang';
  const selector = document.getElementById('langsel');
  const pageLinks = document.querySelectorAll('[data-language-link]');
  const requested = new URLSearchParams(location.search).get('lang');
  const isSupported = language => Object.prototype.hasOwnProperty.call(translations, language);
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {}

  function apply(language) {
    const strings = translations[language];
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    selector.value = language;
    selector.setAttribute('aria-label', strings.language_label);
    pageLinks.forEach(link => {
      const target = new URL(link.href);
      target.searchParams.set('lang', language);
      link.href = target.href;
    });
    render(strings);
  }

  apply(isSupported(requested) ? requested : isSupported(saved) ? saved : 'en');
  selector.addEventListener('change', () => {
    const language = selector.value;
    try { localStorage.setItem(storageKey, language); } catch {}
    const pageUrl = new URL(location.href);
    pageUrl.searchParams.set('lang', language);
    history.replaceState(null, '', pageUrl);
    apply(language);
  });
}
