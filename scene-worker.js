// Draws the 3D products away from the page. Each card on the page has a stand-in here with the same controls:
// what a scene reads comes from the page, what it changes is sent back (see mount() in scene-runtime.js).
const cards = new Map();
const motion = {matches:false};
const watchers = {ResizeObserver:'size', IntersectionObserver:'view'};
const page = new EventTarget();
page.hidden = false;
page.createElement = () => new OffscreenCanvas(1, 1);
self.document = page;
self.matchMedia = () => motion;
for (const [name, type] of Object.entries(watchers)) {
  self[name] = class {
    constructor(callback) { this.callback = callback; }
    observe(part) {
      const tell = event => this.callback([{target:part, isIntersecting:event.visible}]);
      part.addEventListener(type, tell);
      if (type === 'size') tell({});
      else if (part.seen) tell(part.seen);
    }
    unobserve() {}
    disconnect() {}
  };
}

function stand(id, index, from) {
  const say = message => self.postMessage({id, part:index, ...message});
  const handlers = {};
  const state = {value:from.value, disabled:true, textContent:'', selectedIndex:from.selectedIndex};
  const part = {
    from, min:from.min, max:from.max, defaultValue:from.defaultValue, src:from.src,
    parentElement:null, append() {}, setPointerCapture() {},
    style:new Proxy({}, {set(_, name, value) { say({type:'style', name, value}); return true; }}),
    dataset:new Proxy({...from.data}, {set(data, name, value) {
      if (data[name] !== value) say({type:'data', name, value});
      data[name] = value;
      return true;
    }}),
    getAttribute:name => name === 'aria-pressed' ? from.pressed : null,
    setAttribute(name, value) {
      if (name === 'aria-pressed') from.pressed = String(value);
      say({type:'attribute', name, value:String(value)});
    },
    addEventListener(type, handler) { (handlers[type] ??= []).push(handler); },
    fire(type, event = {}) {
      if ('value' in event) { state.value = event.value; state.selectedIndex = event.selectedIndex; }
      if (type === 'view') part.seen = event;
      const full = {...event, target:part};
      part['on' + type]?.(full);
      handlers[type]?.forEach(handler => handler(full));
    },
    click() { part.fire('click'); }
  };
  for (const name of Object.keys(state)) Object.defineProperty(part, name, {
    get:() => state[name],
    set(value) {
      if (state[name] === value) return;
      state[name] = value;
      say({type:'set', name, value});
    }
  });
  return part;
}

// Enough of a selector for the scenes: .class, [name], [name="value"] and lists of these.
function fits(part, selector) {
  return selector.split(',').some(one => {
    one = one.trim();
    if (/^\.[\w-]+$/.test(one)) return part.from.classes.includes(one.slice(1));
    const [, name, value] = /^\[([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(one) || [];
    if (!name) throw Error('Unknown selector ' + one);
    const own = name === 'role' ? part.from.role
      : part.dataset[name.replace(/^data-/, '').replace(/-(\w)/g, (_, letter) => letter.toUpperCase())];
    return own != null && (value === undefined || own === value);
  });
}

let ready;
function open({id, place, surface, name, width, height, within, parts}) {
  const list = parts.map((from, index) => stand(id, index, from));
  const stage = list[place];
  const held = new Set();
  Object.assign(stage, {clientWidth:width, clientHeight:height});
  // The canvas is used like the one on the page.
  surface.style = new Proxy({}, {set(_, key, value) { self.postMessage({id, part:-1, type:'style', name:key, value}); return true; }});
  surface.setPointerCapture = pointer => held.add(pointer);
  surface.hasPointerCapture = pointer => held.has(pointer);
  stage.canvas = surface;
  stage.held = held;
  const card = {
    id:name,
    querySelector:selector => list.find(part => fits(part, selector)) || null,
    querySelectorAll:selector => list.filter(part => fits(part, selector)),
    closest:selector => within.includes(selector) ? {} : null,
    glassPicker(names, value) {
      const part = stand(id, list.length, {classes:[], data:{glassMode:''}, value, selectedIndex:names.indexOf(value)});
      list.push(part);
      self.postMessage({id, type:'glass', names, value});
      return part;
    }
  };
  cards.set(id, {list, stage});
  return card;
}

self.onmessage = async ({data}) => {
  const {id, type} = data;
  if (type === 'open') {
    self.devicePixelRatio = data.dpr;
    motion.matches = data.reduced;
    page.hidden = data.hidden;
    ready = import(data.url);
    ready.catch(() => {});
  } else if (type === 'hidden') {
    page.hidden = data.hidden;
    page.dispatchEvent(new Event('visibilitychange'));
  } else if (type === 'reduced') motion.matches = data.reduced;
  else if (type === 'start') {
    try {
      const card = open(data);
      await ready;
      await self.startScene(card);
      self.postMessage({id, type:'started'});
    } catch (error) { self.postMessage({id, type:'failed', reason:String(error)}); }
  } else {
    try {
      if (!cards.has(id)) return;
      const {list, stage} = cards.get(id);
      if (type === 'size') Object.assign(stage, {clientWidth:data.width, clientHeight:data.height});
      list[data.part].fire(type, data);
      // Most scenes listen on the canvas itself.
      if (type.startsWith('pointer') && data.part === list.indexOf(stage)) stage.canvas['on' + type]?.(data);
      if (/up|cancel/.test(type)) stage.held.clear();
    } finally { self.postMessage({id, type:'handled'}); }
  }
};
