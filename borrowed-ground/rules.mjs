export const epoch = Date.UTC(2026, 11, 21);
export const millisecondsPerDay = 86400000;

const fixed = (kind = 1, height = 1) => [kind, height, height, height, 1, -1];
const adjustable = (kind, height) => [kind, height, 0, 3, 2, -1];

export function decodeGarden(code) {
  if (!/^BG1-[A-Za-z0-9_-]{1,176}$/.test(code)) throw new Error('garden code');
  const bytes = Uint8Array.from(atob(code.slice(4).replaceAll('-', '+').replaceAll('_', '/')), character => character.charCodeAt(0));
  const size = bytes[1];
  if (bytes[0] !== 1 || (size !== 5 && size !== 6)) throw new Error('garden version');
  const end = 2 + size * size;
  if (bytes.length < end || (bytes.length - end) % 2 || bytes.length - end > 90) throw new Error('garden size');
  const tiles = Array.from(bytes.slice(2, end));
  if (tiles.some(tile => tile > 8) || tiles.filter(tile => tile === 2).length !== 1 || tiles.filter(tile => tile === 3).length !== 1)
    throw new Error('garden endpoints');
  const cells = tiles.map(tile => {
    switch (tile) {
      case 0: return fixed(0, 0);
      case 4: return adjustable(2, 0);
      case 5: return adjustable(1, 0);
      case 6: return adjustable(1, 3);
      case 8: return fixed(3, 0);
      default: return fixed();
    }
  });
  const links = [];
  for (let i = end; i < bytes.length; i += 2) {
    const from = bytes[i], to = bytes[i + 1];
    if (from >= to || to >= cells.length || !mutable(cells[from]) || !mutable(cells[to]) ||
      links.some(([a, b]) => a === from && b === to)) throw new Error('garden links');
    links.push([from, to]);
  }
  const waypoints = tiles.flatMap((tile, cell) => tile === 7 ? [cell] : []);
  if (waypoints.length > 3 || cells.filter(mutable).length > 10 ||
      cells.some((cell, index) => mutable(cell) && !links.some(link => link.includes(index)))) throw new Error('garden complexity');
  return { width: size, depth: size, cells, links, waypoints, start: tiles.indexOf(2), goal: tiles.indexOf(3) };
}

export const mutable = cell => cell[3] > cell[2];
export const initial = board => board.cells.map(cell => cell[1]);

export function canTransfer(board, heights, from, to) {
  return from !== to && heights[from] > board.cells[from][2] && heights[to] < board.cells[to][3] &&
    board.links.some(([a, b]) => (a === from && b === to) || (a === to && b === from));
}

export function route(board, heights) {
  const size = heights.length, full = (1 << board.waypoints.length) - 1;
  const beacons = heights.map((_, index) => {
    const waypoint = board.waypoints.indexOf(index);
    return waypoint < 0 ? 0 : 1 << waypoint;
  });
  const parent = new Int16Array(size * (full + 1)).fill(-1);
  const queue = [board.start];
  parent[board.start] = board.start;
  for (let head = 0; head < queue.length; head++) {
    const key = queue[head], cell = key % size, mask = Math.floor(key / size);
    if (cell === board.goal && mask === full) {
      const path = [];
      for (let current = key; ; current = parent[current]) {
        path.push(current % size);
        if (current === board.start) return path.reverse();
      }
    }
    const adjacent = [];
    if (cell % board.width > 0) adjacent.push(cell - 1);
    if (cell % board.width < board.width - 1) adjacent.push(cell + 1);
    if (cell >= board.width) adjacent.push(cell - board.width);
    if (cell + board.width < size) adjacent.push(cell + board.width);
    for (const next of adjacent) {
      const [kind, , , , bridge, ceiling] = board.cells[next];
      const nextKey = next + (mask | beacons[next]) * size;
      if (parent[nextKey] >= 0 || kind === 0 || kind === 3 || (kind === 2 && heights[next] < bridge) ||
        (ceiling >= 0 && heights[next] + 1 > ceiling) || Math.abs(heights[cell] - heights[next]) > 1) continue;
      parent[nextKey] = key;
      queue.push(nextKey);
    }
  }
  return null;
}

export function optimum(board) {
  const start = initial(board);
  const seen = new Set([start.join('')]);
  const queue = [[start, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [heights, distance] = queue[head];
    if (route(board, heights)) return distance;
    for (const link of board.links) for (const [from, to] of [link, [...link].reverse()]) {
      if (!canTransfer(board, heights, from, to)) continue;
      const next = [...heights];
      next[from]--;
      next[to]++;
      const key = next.join('');
      if (!seen.has(key)) {
        seen.add(key);
        if (seen.size > 12000) return -1;
        queue.push([next, distance + 1]);
      }
    }
  }
  return -1;
}
