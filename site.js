(() => {
  const nav = document.querySelector('.nav');
  const links = document.querySelector('.nav-links');
  if (!nav || !links) return;

  links.id = links.id || 'primary-menu';
  const button = document.createElement('button');
  button.className = 'menu-toggle';
  button.type = 'button';
  button.textContent = 'Menu';
  button.setAttribute('aria-controls', links.id);
  button.setAttribute('aria-expanded', 'false');
  nav.insertBefore(button, links);

  const closeMenu = () => {
    links.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
  };

  button.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
  });
  links.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      button.focus();
    }
  });
  matchMedia('(min-width: 951px)').addEventListener('change', closeMenu);
})();
