(() => {
  if (location.origin !== 'https://www.eramtechksa.com') return;
  const measurementId = 'G-3JKPP26QEH';
  const key = 'eram-analytics-v1';
  let choice;
  try { choice = localStorage.getItem(key); } catch { return; }
  const ar = document.documentElement.lang === 'ar' || new URLSearchParams(location.search).get('lang') === 'ar';
  const settings = document.querySelector('[data-consent-settings]');
  function button(parent, text, action) {
    const el = document.createElement('button');
    el.className = 'button';
    el.textContent = text;
    el.onclick = action;
    parent.append(el);
  }
  function decide(value) {
    try { localStorage.setItem(key, value); } catch { dialog.close(); return; }
    if (value === 'no') {
      window['ga-disable-' + measurementId] = true;
      for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
        for (const domain of ['', '; Domain=eramtechksa.com', '; Domain=www.eramtechksa.com']) {
          document.cookie = name + '=; Max-Age=0; Path=/' + domain;
        }
      }
    }
    location.reload();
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
    if (event.key === key || event.key === null) location.reload();
  });
  if (!choice && !settings) dialog.showModal();
  if (choice !== 'yes') return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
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
  document.addEventListener('submit', event => {
    if (event.defaultPrevented || !event.target.matches('.contact-form')) return;
    try { sessionStorage.setItem(pending,String(Date.now())); } catch {}
    gtag('event','enquiry_attempt');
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
})();
