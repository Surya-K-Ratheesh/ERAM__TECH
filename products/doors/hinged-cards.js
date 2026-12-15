const hingedTemplate = document.querySelector('#hinged-card');
const hingedDesigns = [
  ['1', 'Double door with sidelights', 2, 'wood'],
  ['2', 'Linear wood-grain door', 2, 'wood'],
  ['3', 'Wood-grain double door', 2, 'wood'],
  ['4', 'Black-inlay wood door', 3, 'wood'],
  ['5', 'Wood-inlay graphite door', 6],
  ['6', 'Wood door with glass transom', 2, 'wood'],
  ['7', 'Linear graphite door', 4],
  ['glazed-1', 'Smoked glass door', 1],
  ['glazed-2', 'Silver-trim glass door', 1],
  ['glazed-3', 'Eight-pane door', 1],
  ['glazed-4', 'Four-panel glass door', 1],
  ['glazed-5', 'Slim glass insert door', 1],
  ['glazed-6', 'Central glass panel door', 1],
  ['glazed-7', 'Wood-inlay glass door', 1],
  ['glazed-8', 'Flush reflective glass door', 1],
  ['glazed-9', 'Glass door with tall transom', 1],
  ['glazed-10', 'Panoramic glass entrance', 1],
  ['glazed-11', 'Classic glazed door', 1],
];

for (const [design, name, count, tone] of hingedDesigns) {
  const card = hingedTemplate.content.firstElementChild.cloneNode(true);
  const heading = card.querySelector('h2');
  heading.id = 'hinged-' + design;
  heading.textContent = name;
  card.setAttribute('aria-labelledby', heading.id);
  const scene = card.querySelector('[data-scene]');
  scene.dataset.product = 'hinged/' + design;
  scene.setAttribute('aria-label', name + '. Drag to rotate.');
  const image = scene.querySelector('img');
  image.src = '/assets/hinged/' + design + (count === 1 ? '.jpg' : '-1.jpg');
  image.alt = name;
  card.querySelector('.view-photos').dataset.count = count;
  const finishes = tone === 'wood' ? ['Natural','Warm','Dark'] : ['Graphite','Black','Silver'];
  card.querySelector('[data-finish-name]').textContent = finishes[0];
  for (const finish of finishes) {
    const button = document.createElement('button');
    button.className = 'finish-option';
    button.dataset.finish = finish.toLowerCase();
    button.setAttribute('aria-label', finish);
    button.setAttribute('aria-pressed', String(finish === finishes[0]));
    button.disabled = true;
    button.append(document.createElement('span'));
    card.querySelector('.finish-options').append(button);
  }
  hingedTemplate.parentElement.append(card);
}
