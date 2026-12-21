(() => {
  const box = document.querySelector('.attachments');
  const input = box.querySelector('input');
  const list = box.querySelector('.image-list');
  const error = box.querySelector('[role=alert]');
  const files = new Set();
  box.hidden = false;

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
