(() => {
  if (location.origin !== 'https://www.eramtechksa.com') return;
  const measurementId = 'G-3JKPP26QEH';
  const key = 'eram-analytics-v1';
  let choice, started = false;
  try { choice = localStorage.getItem(key); } catch { choice = null; }
  const ar = document.documentElement.lang === 'ar' || new URLSearchParams(location.search).get('lang') === 'ar';
  const settings = document.querySelector('[data-consent-settings]');
  function button(parent, text, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.style.touchAction = 'manipulation';
    el.className = 'button';
    el.textContent = text;
    el.onclick = action;
    parent.append(el);
  }
  function decide(value) {
    dialog.close();
    try {
      localStorage.setItem(key, value);
      if (localStorage.getItem(key) !== value) value = 'no';
    } catch { value = 'no'; }
    applyChoice(value);
  }
  function applyChoice(value) {
    choice = value;
    if (choice !== 'yes') {
      window['ga-disable-' + measurementId] = true;
      if (started) gtag('consent','update',{analytics_storage:'denied'});
      for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
        for (const domain of ['', '; Domain=eramtechksa.com', '; Domain=www.eramtechksa.com']) {
          try { document.cookie = name + '=; Max-Age=0; Path=/' + domain; } catch { /* Cookies blocked. */ }
        }
      }
      return;
    }
    window['ga-disable-' + measurementId] = false;
    if (started) gtag('consent','update',{analytics_storage:'granted'});
    else startAnalytics();
  }
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'margin:auto;padding:24px;max-width:min(440px,92vw);border:0;border-radius:16px';
  dialog.setAttribute('aria-labelledby','analytics-prompt');
  const message = document.createElement('p');
  message.id = 'analytics-prompt';
  message.textContent = ar ? 'هل تسمح بملفات تعريف الارتباط الاختيارية من Google Analytics لقياس الزيارات والتفاعل مع المنتجات والاستفسارات؟ يُحفظ اختيارك على هذا الجهاز ويمكن تغييره من صفحة الخصوصية.' : 'Allow optional Google Analytics cookies to measure visits, product interactions and enquiries? Your choice is saved on this device. You can change it on the privacy page.';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:12px;margin-top:18px;flex-wrap:wrap';
  dialog.append(message, actions);
  document.body.append(dialog);
  button(actions, ar?'رفض':'Decline',()=>decide('no'));
  button(actions, ar?'السماح':'Allow',()=>decide('yes'));
  if (settings) button(settings, ar?'إعدادات التحليلات':'Analytics settings',()=>dialog.showModal());
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    let saved;
    try { saved = localStorage.getItem(key); } catch { saved = null; }
    if (saved === 'yes' || saved === 'no') dialog.close();
    applyChoice(saved);
  });
  if (!choice && !settings) dialog.showModal();
  if (choice === 'yes') startAnalytics();
  function gtag(){
    if (choice === 'yes' || arguments[0] === 'consent') window.dataLayer.push(arguments);
  }
  function startAnalytics(){
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config', measurementId, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      page_location:location.origin + location.pathname,
      page_referrer:document.referrer ? new URL(document.referrer).origin : ''
    });
    // Send fixed interaction labels only. Never include field values or filenames.
    document.addEventListener('click', event => {
      const target = event.target.closest('a,button');
      if (!target) return;
      if (target.matches('a[href^="https://wa.me/"]')) gtag('event','whatsapp_click');
      if (target.matches('a[href^="tel:"]')) gtag('event','phone_click');
      if (target.matches('a[href^="mailto:"]')) gtag('event','email_click');
      if (location.pathname.startsWith('/products/') && target.matches('main a[href^="/contact/"]'))
        gtag('event','product_enquiry');
      if (target.matches('button[data-control],[data-door],[data-zoom],[data-reset-view],.finish-options button'))
        gtag('event','model_interaction',{action:target.dataset.control || target.getAttributeNames().find(n=>n.startsWith('data-')) || 'finish'});
    }, true);
    document.addEventListener('change', event => {
      if (event.target.matches('[data-control],[data-rotation]'))
        gtag('event','model_interaction',{action:event.target.dataset.control || 'rotate'});
    });
    const pending = 'eram-enquiry-start';
    document.addEventListener('enquiry-start', () => gtag('event','enquiry_attempt'));
    document.addEventListener('enquiry-accepted', () => {
      if (choice !== 'yes') return;
      try { sessionStorage.setItem(pending,String(Date.now())); } catch {}
    });
    if (location.pathname === '/thank-you/') {
      try {
        const age = Date.now() - Number(sessionStorage.getItem(pending));
        sessionStorage.removeItem(pending);
        if (age >= 0 && age < 1800000) gtag('event','generate_lead');
      } catch {}
    }
    // Only report a known source when the browser provides a referral.
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      const sources = ['chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com', 'claude.ai'];
      const source = sources.find(domain => host === domain || host.endsWith('.' + domain));
      if (source) gtag('event', 'ai_referral', {source_host: source});
    }
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId;
    document.head.append(script);
  }
})();
