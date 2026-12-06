(function () {
  const cfg = window.SUPABASE_CONFIG;
  const ready = cfg && cfg.url && !cfg.url.includes("YOUR-PROJECT") && window.supabase;
  window.db = ready
    ? window.supabase.createClient(cfg.url, cfg.anonKey)
    : null;
  if (!ready) {
    console.info("[supabase] config missing — running in demo mode (no backend).");
  }
})();
