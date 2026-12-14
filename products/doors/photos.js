const gallery = document.querySelector('.door-photos');
const picture = gallery.querySelector('img');
const title = gallery.querySelector('h2');
const counter = gallery.querySelector('span');
const [previous, next] = gallery.querySelectorAll('footer button');
let photos = [];
let current = 0;

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const position = (current + 1) + ' of ' + photos.length;
  picture.alt = title.textContent + ' installation, photo ' + position;
  picture.src = photos[current];
  counter.textContent = position;
}

for (const button of document.querySelectorAll('.view-photos')) {
  const card = button.closest('article');
  const name = card.querySelector('h2').textContent;
  button.setAttribute('aria-label', button.textContent + ' of ' + name);
  button.onclick = () => {
    const product = card.querySelector('[data-product]').dataset.product;
    title.textContent = name;
    photos = [card.querySelector('.scene-fallback').src];
    for (let i = 2; i <= Number(button.dataset.count); i++) {
      photos.push('/assets/' + product + '-' + i + '.jpg');
    }
    previous.hidden = next.hidden = counter.hidden = photos.length === 1;
    showPhoto(0);
    gallery.showModal();
  };
}

gallery.querySelector('header button').onclick = () => gallery.close();
previous.onclick = () => showPhoto(current - 1);
next.onclick = () => showPhoto(current + 1);
gallery.onkeydown = event => {
  if (event.key === 'ArrowLeft') previous.click();
  if (event.key === 'ArrowRight') next.click();
};
gallery.onclick = event => {
  if (event.target === gallery) gallery.close();
};
let touchStart;
picture.ontouchstart = event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
};
picture.ontouchend = event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - touchStart.clientY))) {
    showPhoto(current + (dx < 0 ? 1 : -1));
  }
  touchStart = null;
};
