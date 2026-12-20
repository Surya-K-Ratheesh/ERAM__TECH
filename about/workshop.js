(() => {
  const cards = [...document.querySelectorAll('.equipment')];
  const viewer = document.querySelector('.workshop-view');
  const [close, previous, next] = viewer.querySelectorAll('button');
  let current = 0;
  function show(index) {
    current = (index + cards.length) % cards.length;
    const card = cards[current];
    viewer.querySelector('img').src = card.querySelector('img').src;
    viewer.querySelector('strong').textContent = card.querySelector('span').textContent;
    viewer.querySelector('small').textContent = (current + 1) + ' / ' + cards.length;
  }
  cards.forEach((card, index) => {
    card.onclick = () => {
      show(index);
      viewer.showModal();
    };
  });
  close.onclick = () => viewer.close();
  previous.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  viewer.onclick = event => {
    if (event.target === viewer) viewer.close();
  };
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') previous.click();
    if (event.key === 'ArrowRight') next.click();
  };
  let start;
  viewer.ontouchstart = event => { start = event.touches[0].clientX; };
  viewer.ontouchend = event => {
    const delta = event.changedTouches[0].clientX - start;
    if (Math.abs(delta) > 50) show(current - Math.sign(delta));
  };
})();
