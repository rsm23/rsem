import { copy, languageNames } from './strings.mjs';
import { canTransfer, decodeGarden, epoch, initial, millisecondsPerDay, mutable, optimum, route } from './rules.mjs';

const byId = id => document.getElementById(id);
const boardElement = byId('board');
const status = byId('status');
const demoNames = ['first', 'second', 'third'];
const languageSelect = byId('language');
let language = navigator.languages.map(value => value.startsWith('zh') ? 'zh-CN' : value.split('-')[0]).find(value => value in copy) || 'en';
try { language = localStorage.getItem('borrowed-ground-language') || language; } catch {}
if (!Object.hasOwn(copy, language)) language = 'en';
let catalog, puzzle, heights, legalPath, selected, title, mode, par;
let undo = [], demoIndex = 0, walking = false, finished = false, walkToken = 0;
const t = key => copy[language][key] ?? copy.en[key];

function displayLanguage() {
  document.documentElement.lang = language;
  languageSelect.value = language;
  languageSelect.setAttribute('aria-label', languageNames[language]);
  document.querySelectorAll('[data-copy]').forEach(node => { node.textContent = t(node.dataset.copy); });
  byId('page-title').textContent = t('headline');
  if (puzzle) draw();
}

languageSelect.addEventListener('change', () => {
  language = languageSelect.value;
  try { localStorage.setItem('borrowed-ground-language', language); } catch {}
  displayLanguage();
});

function loadBoard(next, label, kind) {
  puzzle = next;
  title = label;
  mode = kind;
  par = next.optimum ?? optimum(next);
  reset();
}

function reset() {
  walking = false;
  finished = false;
  walkToken++;
  heights = initial(puzzle);
  undo = [];
  selected = -1;
  draw();
}

function press(index) {
  if (walking || finished) return;
  if (selected >= 0 && canTransfer(puzzle, heights, selected, index)) {
    undo.push([...heights]);
    heights[selected]--;
    heights[index]++;
    selected = -1;
  } else {
    selected = selected === index || heights[index] <= puzzle.cells[index][2] ? -1 : index;
  }
  draw(index);
}

function draw(focusIndex) {
  legalPath = route(puzzle, heights);
  byId('puzzle-title').textContent = (mode === 'demo' ? t(title) : mode === 'daily' ? t('daily') + ' · ' + title : t(title));
  byId('score').textContent = t('moves').replace('{0}', undo.length).replace('{1}', par);
  status.textContent = finished ? t(undo.length === par ? 'gold' : 'complete') :
    walking ? t('walking') : legalPath ? t('ready') : selected >= 0 ? t('receiver') : t('donor');
  byId('undo').disabled = !undo.length || walking;
  byId('reset').disabled = !undo.length && !finished;
  byId('walk').disabled = !legalPath || walking || finished;
  byId('walk').hidden = finished && mode === 'demo' && demoIndex < demoNames.length - 1;
  byId('next').hidden = !finished || mode !== 'demo' || demoIndex >= demoNames.length - 1;
  boardElement.style.setProperty('--columns', puzzle.width);
  boardElement.setAttribute('aria-label', t('garden'));
  const tiles = puzzle.cells.map(([kind, , min, max, bridge, ceiling], index) => {
    const isMutable = max > min;
    const tile = document.createElement(isMutable ? 'button' : 'span');
    tile.className = 'tile';
    tile.classList.toggle('empty', kind === 0);
    tile.classList.toggle('water', kind === 2 && heights[index] < bridge);
    tile.classList.toggle('rock', kind === 3);
    tile.classList.toggle('mutable', isMutable);
    tile.classList.toggle('goal', index === puzzle.goal);
    tile.classList.toggle('beacon', puzzle.waypoints.includes(index));
    tile.classList.toggle('selected', selected === index);
    tile.classList.toggle('receiver', selected >= 0 && canTransfer(puzzle, heights, selected, index));
    tile.classList.toggle('trail', Boolean(legalPath?.includes(index)));
    tile.classList.toggle('pip', index === (finished ? puzzle.goal : puzzle.start));
    tile.dataset.kind = kind;
    tile.style.setProperty('--height', heights[index]);
    if (index === (finished ? puzzle.goal : puzzle.start)) tile.textContent = 'Pip';
    else if (index === puzzle.goal) tile.textContent = '⌂';
    else if (puzzle.waypoints.includes(index)) tile.textContent = '✦';
    else if (kind === 2 && heights[index] < bridge) tile.textContent = '≈';
    else if (isMutable) tile.textContent = String(heights[index]);
    if (isMutable) {
      tile.type = 'button';
      tile.disabled = walking || finished;
      tile.addEventListener('click', () => press(index));
      tile.setAttribute('aria-label', t('tile').replace('{0}', index + 1).replace('{1}', heights[index]) +
        (ceiling >= 0 ? ', ' + t('arch') : '') + (puzzle.waypoints.includes(index) ? ', ' + t('beacon') : ''));
      tile.setAttribute('aria-pressed', String(index === selected));
    } else tile.setAttribute('aria-hidden', 'true');
    return tile;
  });
  boardElement.replaceChildren(...tiles);
  if (focusIndex !== undefined) tiles[focusIndex]?.focus({ preventScroll: true });
}

byId('reset').addEventListener('click', reset);
byId('undo').addEventListener('click', () => {
  if (walking || !undo.length) return;
  heights = undo.pop(); selected = -1; finished = false; draw();
});
byId('next').addEventListener('click', () => {
  demoIndex = Math.min(demoIndex + 1, demoNames.length - 1);
  loadBoard(catalog.demo[demoIndex], demoNames[demoIndex], 'demo');
});
byId('walk').addEventListener('click', async () => {
  if (!legalPath || walking || finished) return;
  walking = true;
  const token = ++walkToken;
  draw();
  const tiles = Array.from(boardElement.children);
  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!instant) for (let i = 1; i < legalPath.length; i++) {
    const from = tiles[legalPath[i - 1]], to = tiles[legalPath[i]];
    from.classList.remove('pip');
    from.textContent = from.classList.contains('mutable') ? String(heights[legalPath[i - 1]]) : '';
    to.classList.add('pip'); to.textContent = 'Pip';
    await new Promise(resolve => setTimeout(resolve, Math.min(140, 1800 / legalPath.length)));
    if (token !== walkToken) return;
  }
  walking = false; finished = true; draw();
});

function loadRoute() {
  let link = location.hash.slice(1);
  try {
    if (link.startsWith('garden/')) {
      const board = decodeGarden(link.slice(7));
      if ((board.optimum = optimum(board)) < 1) throw new Error('garden unsolvable');
      loadBoard(board, 'challenge', 'maker');
    } else if (link === 'daily' || link.startsWith('daily/')) {
      const today = new Date().toISOString().slice(0, 10);
      const date = link === 'daily' ? today : link.slice(6);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('date');
      const instant = new Date(date + 'T00:00:00Z');
      if (!Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 10) !== date || date > today) throw new Error('date');
      const day = Math.max(0, Math.floor((instant.getTime() - epoch) / millisecondsPerDay));
      loadBoard(catalog.daily[day % catalog.daily.length], date, 'daily');
      link = 'daily/' + date;
    } else {
      demoIndex = 0;
      loadBoard(catalog.demo[0], demoNames[0], 'demo');
      if (!/^(atlas|weekly|season|passage\/\d{1,3})$/.test(link)) link = 'atlas';
    }
  } catch {
    demoIndex = 0;
    loadBoard(catalog.demo[0], demoNames[0], 'demo');
    status.textContent = t('invalid');
    link = 'atlas';
  }
  byId('open-app').href = 'borrowedground://play/' + link;
}

displayLanguage();
try {
  const response = await fetch('./catalog.json');
  if (!response.ok) throw new Error('offline catalog');
  catalog = await response.json();
  addEventListener('hashchange', loadRoute);
  loadRoute();
} catch {
  status.textContent = t('offline');
}
