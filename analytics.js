(() => {
  // Leave empty until the client approves the analytics provider and supplies a GA4 property.
  const measurementId = '';
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;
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
    location.reload();
  }
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'margin:auto;padding:24px;max-width:min(440px,92vw);border:0;border-radius:16px';
  dialog.setAttribute('aria-labelledby','analytics-prompt');
  const message = document.createElement('p');
  message.id = 'analytics-prompt';
  message.textContent = ar ? 'هل تسمح بملفات تعريف الارتباط الاختيارية من Google Analytics لقياس زيارات الصفحات؟ يُحفظ اختيارك على هذا الجهاز ويمكن تغييره من صفحة الخصوصية.' : 'Allow optional Google Analytics cookies to measure page visits? Your choice is saved on this device. You can change it on the privacy page.';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:12px;margin-top:18px;flex-wrap:wrap';
  dialog.append(message, actions);
  document.body.append(dialog);
  button(actions, ar?'رفض':'Decline',()=>decide('no'));
  button(actions, ar?'السماح':'Allow',()=>decide('yes'));
  if (settings) button(settings, ar?'إعدادات التحليلات':'Analytics settings',()=>dialog.showModal());
  if (!choice) dialog.showModal();
  if (choice !== 'yes') return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  gtag('js',new Date());
  gtag('config',measurementId,{allow_google_signals:false,allow_ad_personalization_signals:false});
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
