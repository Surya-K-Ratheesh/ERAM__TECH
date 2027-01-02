// Prepares film pictures away from the page, so that scrolling never waits for it (see decode() in home-film.js).
onmessage = async ({ data: { id, parts } }) => {
  try {
    const bitmaps = await Promise.all(parts.map(p => p ? createImageBitmap(p[0], p[1]) : null));
    postMessage({ id, bitmaps }, bitmaps.filter(Boolean));
  } catch { postMessage({ id }); }
};
