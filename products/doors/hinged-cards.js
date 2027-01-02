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

// One line under each name, from its installation photo.
const hingedNotes = {
  '1': 'Two tall wood-grain leaves with long black handles, framed by narrow glass panels on both sides.',
  '2': 'Fine black lines divide a wood-grain face, with a long black bar handle on one side.',
  '3': 'Two plain wood-grain leaves that close a courtyard gate, with one slim black handle.',
  '4': 'A wide black strip behind the handle separates the wood grain from a tall glass side panel.',
  '5': 'A strip of wood grain runs the full height between a graphite panel and dark glass.',
  '6': 'Glass above and beside the door lights the entrance, while two dark lines cross the wood-grain panel.',
  '7': 'A wide graphite entrance with fine vertical joints, a tall recessed pull and glass at each side.',
  'glazed-1': 'Smoked glass covers the whole face, with a long black handle on a slim frame.',
  'glazed-2': 'A frosted center panel edged in silver, with a matching frosted panel beside the door.',
  'glazed-3': 'Eight small square panes set in a solid black door let you see through without a full glass face.',
  'glazed-4': 'Four frosted panes cross the door, next to a full-height frosted side panel.',
  'glazed-5': 'A slim glass insert in the door, tall glass on both sides and small panes in the outer panels.',
  'glazed-6': 'One tall pane runs down the middle of a dark door, with a bar handle at the edge.',
  'glazed-7': 'Dark glass on both sides of a wood-grain strip that carries the handle and lock.',
  'glazed-8': 'Two flat panes of reflective glass in a thin black frame, with no handle breaking the surface.',
  'glazed-9': 'A glass door with tall panes above it, suited to a double-height entrance.',
  'glazed-10': 'Six large tinted panes fill a wide opening, with the door set into the grid.',
  'glazed-11': 'Glass above and raised panels below, with slim bars across the panes for a traditional look.',
};

for (const [design, name, count, tone] of hingedDesigns) {
  const card = hingedTemplate.content.firstElementChild.cloneNode(true);
  const heading = card.querySelector('h2');
  heading.id = 'hinged-' + design;
  heading.textContent = name;
  card.querySelector('.design-note').textContent = hingedNotes[design];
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
