(() => {
  const chat = document.createElement('a');
  chat.className = 'whatsapp-chat';
  chat.href = 'https://wa.me/966542318339';
  chat.target = '_blank';
  chat.rel = 'noopener noreferrer';
  chat.setAttribute('aria-label', 'Chat with Eram Tech on WhatsApp');
  chat.title = 'Chat with Eram Tech on WhatsApp';
  chat.innerHTML = `<svg viewBox="0 0 32 32" width="66%" height="66%" aria-hidden="true">
    <path fill="none" stroke="currentColor" stroke-width="2.2" d="M5.2 22.3a12.4 12.4 0 1 1 4.7 4.6L3.5 28.6z"/>
    <path fill="currentColor" d="M11.8 9.2c.35 0 .6.2.8.7l1.4 3.3c.15.4 0 .7-.25 1l-1 1.2c-.2.2-.2.4 0 .7a11 11 0 0 0 4.9 4.2c.4.17.63.12.87-.19l1.45-1.8c.24-.3.55-.33.92-.16l3.1 1.5c.38.18.51.36.46.78-.2 2.25-2.2 3.5-4.27 3.24-3.55-.46-7.4-3.06-9.94-6.73-1.82-2.63-2.14-5.1.01-7.28.42-.42.94-.46 1.55-.46Z"/>
  </svg>`;
  document.body.append(chat);
  const materials = {
    aluminum: { title: 'Strong lines. Lighter possibilities.', copy: 'From carefully detailed frames to expressive facades, aluminum brings versatility and definition to architectural ideas.', image: 'aluminum-detail', index: '01 / Aluminum', alt: 'Champagne aluminum fins beside a dark window frame', link: 'windows' },
    glass: { title: 'More light. A wider perspective.', copy: 'Glass connects interior and exterior, inviting daylight into spaces through windows, overhead glazing and architectural details.', image: 'grid-entrance', index: '02 / Glass', alt: 'Glass skylight with a grid of dark framing', link: 'sky-light' },
    steel: { title: 'Quiet strength. Refined detail.', copy: 'Stainless steel brings a considered finish to hand rails and architectural details, coordinated with the needs of the space.', image: 'rails/steel-1', index: '03 / Stainless steel', alt: 'Stainless steel railing beside marble stairs', link: 'hand-rails' }
  };
  document.querySelectorAll('[data-material]').forEach(button => {
    button.addEventListener('click', () => {
      const material = materials[button.dataset.material];
      document.querySelectorAll('[data-material]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      document.querySelector('[data-material-title]').textContent = material.title;
      document.querySelector('[data-material-copy]').textContent = material.copy;
      document.querySelector('[data-material-index]').textContent = material.index;
      const image = document.querySelector('[data-material-image]');
      image.src = '/assets/' + material.image + '.jpg';
      image.alt = material.alt;
      document.querySelector('[data-material-link]').href = '/products/' + material.link + '/';
    });
  });
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('reveal-ready');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.section-top, .feature, .material-copy').forEach(node => observer.observe(node));
  }
  document.querySelectorAll('[data-year]').forEach(node => { node.textContent = new Date().getFullYear(); });
})();
