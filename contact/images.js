(() => {
  const box = document.querySelector('.attachments');
  const input = box.querySelector('input');
  const list = box.querySelector('.image-list');
  const error = box.querySelector('[role=alert]');
  const files = new Set();
  box.hidden = false;
  const form = input.form;
  const send = form.querySelector('button[type=submit]');
  const next = document.createElement('input');
  next.type = 'hidden';
  next.name = '_next';
  form.append(next);
  const alert = document.createElement('small');
  alert.setAttribute('role','alert');
  send.before(alert);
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
    setTimeout(resetButton, 30000);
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
