(() => {
    const preferenceKey = "kilometrics-preferred-language";
    const dismissalKey = "kilometrics-lang-prompt-dismissed";
    const attemptKey = "kilometrics-translation-attempt";
    const retryDelay = 5 * 60 * 1000;
    const supportedLanguages = new Set([
        "af", "ar", "bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fr",
        "gu", "he", "hi", "hu", "id", "it", "ja", "kn", "ko", "lt", "lv", "ml",
        "ms", "mt", "nl", "no", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "sw",
        "ta", "te", "th", "tr", "uk", "ur", "vi", "zh-cn", "zh-tw"
    ]);

    // Never send an already translated document back through the proxy.
    const hostname = window.location.hostname.toLowerCase();
    if (hostname === "translate.google.com" || hostname === "translate.goog" ||
        hostname.endsWith(".translate.goog")) return;

    function read(storage, key) {
        try { return window[storage].getItem(key); } catch (error) { return null; }
    }

    function write(storage, key, value) {
        try { window[storage].setItem(key, value); } catch (error) { /* English still works. */ }
    }

    function targetLanguage(language) {
        if (typeof language !== "string") return null;
        const parts = language.trim().replace(/_/g, "-").toLowerCase().split("-");
        let primary = parts[0];
        if (primary === "zh") {
            // An explicit script takes precedence over the region.
            if (parts.includes("hant")) return "zh-TW";
            if (parts.includes("hans")) return "zh-CN";
            return parts.some(part => ["tw", "hk", "mo"].includes(part)) ? "zh-TW" : "zh-CN";
        }
        primary = ({ nb: "no", nn: "no", iw: "he", in: "id" })[primary] || primary;
        return supportedLanguages.has(primary) ? primary : null;
    }

    // Validate stored targets strictly; corrupt preferences must not select another language.
    function savedPreference() {
        for (const storage of ["sessionStorage", "localStorage"]) {
            const saved = read(storage, preferenceKey);
            if (saved && supportedLanguages.has(saved.toLowerCase())) return targetLanguage(saved);
        }
        return read("localStorage", dismissalKey) === "true" ||
            read("sessionStorage", dismissalKey) === "true" ? "en" : null;
    }

    let target = savedPreference();
    const remembered = target !== null;
    if (!target) {
        const languages = Array.isArray(navigator.languages) ? navigator.languages : [];
        for (const language of [...languages, navigator.language, navigator.userLanguage]) {
            target = targetLanguage(language);
            if (target) break;
        }
    }
    if (!target || target === "en" || navigator.onLine === false) return;

    let source;
    try { source = new URL(window.location.href); } catch (error) { return; }
    if (source.protocol !== "https:" && source.protocol !== "http:") return;
    const page = new URL(source.href);
    page.hash = "";
    const signature = page.href + "|" + target;

    // Back from a failed/abandoned translation keeps the English page available.
    for (const storage of ["sessionStorage", "localStorage"]) {
        try {
            const last = JSON.parse(read(storage, attemptKey));
            const age = last && Date.now() - last.at;
            if (last && last.page === signature && age >= 0 && age < retryDelay) return;
        } catch (error) { /* Ignore malformed or unavailable storage. */ }
    }
    if (window.kilometricsTranslationAttempted) return;

    if (!remembered) {
        let languageName = target;
        try {
            languageName = new Intl.DisplayNames([target], { type: "language" }).of(target) || target;
        } catch (error) { /* Fall back to the language code. */ }
        let accepted;
        try {
            accepted = window.confirm(
                `We detected your browser language as "${languageName}". Would you like to view this site in ${languageName}?`
            );
        } catch (error) { return; }
        const preference = accepted ? target : "en";
        for (const storage of ["localStorage", "sessionStorage"]) write(storage, preferenceKey, preference);
        if (!accepted) {
            for (const storage of ["localStorage", "sessionStorage"]) write(storage, dismissalKey, "true");
            return;
        }
    }

    const attempt = JSON.stringify({ page: signature, at: Date.now() });
    for (const storage of ["sessionStorage", "localStorage"]) write(storage, attemptKey, attempt);
    window.kilometricsTranslationAttempted = true;
    const translateUrl = "https://translate.google.com/translate?sl=en&tl=" + target +
        "&u=" + encodeURIComponent(source.href);
    try {
        window.location.assign(translateUrl);
    } catch (error) {
        // A blocked navigation leaves English usable. Do not retry automatically.
    }
})();
