const films = document.querySelector('.films');
const links = [...films.querySelectorAll('nav a')];
const heading = films.querySelector('h2');
const firstTitle = heading.textContent;
films.addEventListener('click', event => {
  const link = event.target.closest('nav a, .player a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const index = links.findIndex(item => item.href === link.href);
  films.querySelector('[aria-current]').removeAttribute('aria-current');
  links[index].setAttribute('aria-current','true');
  heading.textContent = index ? 'Project reel ' + links[index].textContent : firstTitle;
  films.querySelector('#original').href = link.href;
  const frame = document.createElement('iframe');
  frame.title = heading.textContent;
  frame.allowFullscreen = true;
  frame.src = 'https://www.instagram.com/p/' + link.href.split('/').filter(Boolean).pop() + '/embed/';
  films.querySelector('.player').replaceChildren(frame);
});
