(() => {
  const box = document.querySelector('.attachments');
  const input = box.querySelector('input');
  const list = box.querySelector('.image-list');
  const error = box.querySelector('[role=alert]');
  const files = new Set();
  box.hidden = false;
  const form = input.form;
  const send = form.querySelector('button[type=submit]');
  const isArabic = () => document.documentElement.lang === 'ar';
  const direct = document.createElement('a');
  direct.className = 'text-link';
  direct.href = 'https://wa.me/966542318339';
  direct.target = '_blank';
  direct.rel = 'noopener noreferrer';
  const hint = document.createElement('small');
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:12px 22px';
  send.before(actions);
  actions.append(send, direct);
  actions.after(hint);
  function translate() {
    direct.textContent = isArabic() ? 'فتح مسودة واتساب ↗' : 'Open WhatsApp draft ↗';
    hint.textContent = isArabic()
      ? 'يفتح واتساب بنوع المشروع ورسالته فقط. أرفق الصور هناك قبل الإرسال.'
      : 'WhatsApp opens with your project type and message only. Attach photos there before sending.';
  }
  translate();
  new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  direct.addEventListener('click', event => {
    event.preventDefault();
    const topic = form.elements.interest.selectedOptions[0].textContent;
    const message = form.elements.message.value.trim();
    const draft = [topic, message].filter(Boolean).join('\n\n');
    // Keep enquiry text out of the link URL observed by analytics.
    window.open(direct.href + '?text=' + encodeURIComponent(draft), '_blank', 'noopener,noreferrer');
  });
  const next = document.createElement('input');
  next.type = 'hidden';
  next.name = '_next';
  form.append(next);
  const alert = document.createElement('small');
  alert.setAttribute('role','alert');
  actions.before(alert);
  let delay, timeout;
  const messages = {
    name: 'Enter your full name.',
    email: 'Enter a valid email address.',
    message: 'Enter your project details.'
  };
  form.addEventListener('invalid', event => {
    const field = event.target;
    field.setAttribute('aria-invalid','true');
    if (field === form.querySelector(':invalid')) alert.textContent = messages[field.id] || field.validationMessage;
  }, true);
  form.addEventListener('input', event => {
    event.target.removeAttribute('aria-invalid');
    alert.textContent = '';
  });
  function resetButton() {
    clearTimeout(delay);
    clearTimeout(timeout);
    send.disabled = false;
    send.removeAttribute('aria-busy');
    send.firstChild.textContent = document.documentElement.lang === 'ar' ? 'إرسال الاستفسار ' : 'Send enquiry ';
  }
  window.addEventListener('pageshow', event => { if (event.persisted) resetButton(); });
  form.addEventListener('submit', event => {
    if (send.disabled || form.elements._honey.value) return event.preventDefault();
    for (const id of ['name','message']) {
      const field = form.elements.namedItem(id);
      if (!field.value.trim()) {
        event.preventDefault();
        field.setAttribute('aria-invalid','true');
        alert.textContent = messages[id];
        field.focus();
        return;
      }
    }
    if (!navigator.onLine) {
      event.preventDefault();
      alert.textContent = 'You appear to be offline. Reconnect and try again.';
      return;
    }
    const arabic = document.documentElement.lang === 'ar';
    next.value = new URL('/thank-you/' + (arabic ? '?lang=ar' : ''), location.origin).href;
    send.disabled = true;
    send.setAttribute('aria-busy','true');
    send.firstChild.textContent = arabic ? 'جارٍ الإرسال…' : 'Sending…';
    delay = setTimeout(() => {
      alert.textContent = isArabic()
        ? 'لم يتأكد الإرسال بعد. يمكنك استخدام واتساب إذا كان طلبك عاجلاً.'
        : 'Still waiting for confirmation. For urgent enquiries, use WhatsApp below.';
    }, 5000);
    timeout = setTimeout(() => {
      resetButton();
      alert.textContent = isArabic()
        ? 'تعذر تأكيد الإرسال. قد تصل الرسالة لاحقاً. يرجى تجنب الإرسال مرتين.'
        : 'Submission unconfirmed. Your email may still arrive. Avoid sending it twice.';
    }, 30000);
  });

  function add(file) {
    files.add(file);
    const row = document.createElement('div');
    const image = new Image();
    image.src = URL.createObjectURL(file);
    image.alt = '';
    const name = document.createElement('bdi');
    name.textContent = file.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove image');
    remove.textContent = '×';
    remove.onclick = () => {
      URL.revokeObjectURL(image.src);
      files.delete(file);
      row.remove();
      error.textContent = '';
      input.focus();
    };
    row.append(image, name, remove);
    list.append(row);
  }

  input.onchange = () => {
    const selected = Array.from(input.files);
    input.value = '';
    error.textContent = '';
    if (selected.some(file => !['image/png','image/jpeg'].includes(file.type) || !file.size)) {
      error.textContent = 'Choose JPG or PNG images only.';
    } else if ([...files, ...selected].reduce((sum, file) => sum + file.size, 0) > 10000000) {
      error.textContent = 'Images must total 10 MB or less.';
    } else selected.forEach(add);
  };

  // Submit each retained photo as a separate multipart field.
  input.form.addEventListener('formdata', event => {
    let i = 0;
    for (const file of files) {
      event.formData.append(i ? 'attachment' + i : 'attachment', file);
      i++;
    }
  });
})();
