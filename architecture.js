(() => {
  const nav = document.querySelector('#primary-nav');
  if (nav) {
    // Follow the physical tab order, including jumps and history restores.
    window.addEventListener('pagereveal', event => {
      const previous = window.navigation?.activation?.from?.url || document.referrer;
      if (!event.viewTransition || !previous) return;
      const from = new URL(previous);
      if (from.origin !== location.origin) return;
      const tabs = [...nav.querySelectorAll('a')];
      const tabFor = path => tabs.find(tab => tab.pathname === path ||
        (tab.pathname !== '/' && path.startsWith(tab.pathname)));
      const source = tabFor(from.pathname);
      const target = tabFor(location.pathname);
      if (source && target && target.offsetLeft < source.offsetLeft) {
        event.viewTransition.types.add('from-left');
      }
    });
    const links = [...nav.querySelectorAll('a:not(.nav-contact)')];
    const current = links.find(link => link.matches('[aria-current="page"],.active'));
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let selected = current, hovered;
    function shadow(link) {
      hovered = link;
      nav.classList.toggle('shadow-visible', !!link && link !== selected);
      if (!link) return;
      nav.style.setProperty('--shadow-x', link.offsetLeft + 'px');
      nav.style.setProperty('--shadow-w', link.offsetWidth + 'px');
      nav.style.setProperty('--shadow-y', link.offsetTop + 'px');
      nav.style.setProperty('--shadow-h', link.offsetHeight + 'px');
    }
    function place(link, glide = true) {
      nav.classList.toggle('glide', glide && motion.matches);
      nav.classList.toggle('pill-visible', !!link);
      if (!link) return;
      nav.style.setProperty('--pill-x', link.offsetLeft + 'px');
      nav.style.setProperty('--pill-y', link.offsetTop + 'px');
      nav.style.setProperty('--pill-w', link.offsetWidth + 'px');
      nav.style.setProperty('--pill-h', link.offsetHeight + 'px');
    }
    nav.classList.add('pill-nav');
    place(current, false);
    // Finish one uninterrupted glide while the browser fetches the destination.
    let pending, timer;
    function cancelNavigation() {
      clearTimeout(timer);
      pending = null;
    }
    function navigate() {
      if (!pending) return;
      const url = pending;
      cancelNavigation();
      location.assign(url);
    }
    nav.addEventListener('transitionend', event => {
      if (event.target === nav && event.pseudoElement === '::before' &&
          event.propertyName === 'transform') navigate();
    });
    window.addEventListener('pagehide', cancelNavigation);
    document.addEventListener('click', event => {
      if (!pending || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const action = event.target.closest('a,button');
      if (action && !links.includes(action)) {
        cancelNavigation();
        selected = current;
        place(current);
      }
    }, true);
    const size = new ResizeObserver(() => {
      place(selected, false);
      shadow(hovered);
    });
    for (const link of links) {
      size.observe(link);
      link.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        shadow(link);
      });
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (pending === link.href) {
          event.preventDefault();
          return;
        }
        cancelNavigation();
        if (!selected || !motion.matches || link === selected ||
            link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
        event.preventDefault();
        selected = link;
        shadow(null);
        place(link);
        pending = link.href;
        timer = setTimeout(navigate, 400); // Fallback if a resize cancels the transition.
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = pending;
        document.head.append(hint);
      });
    }
    const leave = () => shadow(null);
    nav.addEventListener('pointerleave', leave);
    nav.addEventListener('pointercancel', leave);
    nav.querySelector('.nav-contact')?.addEventListener('pointerenter', leave);
    size.observe(nav);
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        selected = current;
        leave();
        place(current, false);
      }
    });
  }
  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    syncHeader();
    window.addEventListener('scroll', syncHeader, {passive: true});
    window.addEventListener('pageshow', syncHeader);
  }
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
