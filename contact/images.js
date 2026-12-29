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
  const receipt = document.createElement('div');
  receipt.className = 'enquiry-receipt';
  receipt.setAttribute('role','status');
  receipt.hidden = true;
  send.after(receipt);
  function showReceipt(state) {
    const topic = form.elements.interest.selectedOptions[0].textContent;
    receipt.textContent = topic + ' · ' + state;
    receipt.hidden = false;
    send.style.display = 'none';
  }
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
  const alert = document.createElement('small');
  alert.setAttribute('role','alert');
  actions.before(alert);
  let delay;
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
    receipt.hidden = true;
    receipt.textContent = '';
    send.style.removeProperty('display');
    for (const item of form.elements) item.disabled = false;
    send.disabled = false;
    send.removeAttribute('aria-busy');
    send.firstChild.textContent = document.documentElement.lang === 'ar' ? 'إرسال الاستفسار ' : 'Send enquiry ';
  }
  window.addEventListener('pageshow', event => { if (event.persisted) resetButton(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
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
    const data = new FormData(form);
    alert.textContent = '';
    for (const item of form.elements) item.disabled = true;
    send.setAttribute('aria-busy','true');
    showReceipt(arabic ? 'جارٍ الإرسال…' : 'Sending…');
    delay = setTimeout(() => {
      alert.textContent = arabic ? 'يرجى الانتظار أو استخدام واتساب.' : 'Still waiting for confirmation. WhatsApp is available below.';
    }, 5000);
    document.dispatchEvent(new Event('enquiry-start'));
    try {
      const resize = [...files].reduce((sum,f)=>sum+f.size,0) > 4000000;
      let total = 0;
      for (const file of files) {
        const photo = resize && file.size > 3950000/files.size
          ? await smallerPhoto(file,3950000/files.size) : file;
        total += photo.size;
        if (total > 4000000) throw Error('photo');
        data.append('attachment',photo,photo === file ? file.name : 'photo.jpg');
      }
      const response = await fetch(form.action, {
        method:'POST', body:data, headers:{Accept:'application/json'}, signal:AbortSignal.timeout(18000)
      });
      if (response.status === 413 || response.status === 415) throw Error('photo');
      if (response.status === 429) throw Error('busy');
      if (!response.ok || !(await response.json()).accepted) throw Error('unconfirmed');
      clearTimeout(delay);
      showReceipt(arabic ? 'تم الإرسال' : 'Sent');
      document.dispatchEvent(new Event('enquiry-accepted'));
      location.assign('/thank-you/' + (arabic ? '?lang=ar' : ''));
    } catch (err) {
      resetButton();
      send.focus({preventScroll:true});
      if (err.message === 'photo') alert.textContent = arabic ? 'جرّب صوراً أصغر بصيغة JPG أو PNG.' : 'Try smaller JPG or PNG photos.';
      else if (err.message === 'busy') alert.textContent = arabic ? 'يرجى المحاولة بعد دقيقة.' : 'Please wait a minute before retrying.';
      else alert.textContent = arabic ? 'تعذر تأكيد الإرسال. احتفظنا بالتفاصيل هنا. يمكنك استخدام واتساب.' : 'We could not confirm submission. Your details are still here. Try WhatsApp.';
    }
  });

  async function smallerPhoto(file,budget) {
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      let scale = Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
      for (let i=0;i<6;i++,scale*=0.75) {
        canvas.width = Math.max(1,Math.round(bitmap.width*scale));
        canvas.height = Math.max(1,Math.round(bitmap.height*scale));
        ctx.fillStyle = '#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.87));
        if (blob && blob.size <= budget) return blob;
      }
    } catch { /* Show the same guidance for unreadable images. */ }
    finally { bitmap?.close(); }
    throw Error('photo');
  }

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
    if (files.size + selected.length > 10) {
      error.textContent = isArabic() ? "حتى 10 صور." : "Select up to 10 photos.";
    } else if (selected.some(file => !['image/png','image/jpeg'].includes(file.type) || !file.size)) {
      error.textContent = 'Choose JPG or PNG images only.';
    } else if ([...files, ...selected].reduce((sum, file) => sum + file.size, 0) > 10000000) {
      error.textContent = 'Images must total 10 MB or less.';
    } else selected.forEach(add);
  };
})();
