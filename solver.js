'use strict';

// Inputs use the same “name: value” shape so a spreadsheet is optional.
function parse(seats, requests) {
  function rows(text, limit, label) {
    if (text.length > 64000) throw Error(label + ' input is too long.');
    const names = new Set(), result = [];
    for (const [line, source] of text.normalize().split(/\r?\n/).entries()) {
      if (!source.trim()) continue;
      const [name, value, extra] = source.split(':').map(s => s.trim());
      if (!value || !name || name.length > 48 || name.includes(',') || extra !== undefined || names.has(name)) {
        throw Error(label + ', line ' + (line + 1) + ' needs a unique name and one colon.');
      }
      names.add(name);
      result.push([name, value]);
    }
    if (!result.length || result.length > limit) throw Error('Enter 1–' + limit + ' ' + label.toLowerCase() + '.');
    return result;
  }
  const rooms = new Map(rows(seats, 24, 'Workshops').map(([title, size]) => {
    if (!/^\d{1,3}$/.test(size)) throw Error(title + ' needs a seat count from 0 to 999.');
    return [title, Number(size)];
  }));
  const people = rows(requests, 200, 'People').map(([name, list]) => {
    const choices = list.split(',').map(s => s.trim());
    if (new Set(choices).size !== choices.length) throw Error(name + ' lists a workshop twice.');
    for (const c of choices) if (!rooms.has(c)) throw Error(name + ' lists an unknown workshop: ' + (c || '(empty)'));
    return {name, choices};
  });
  return {rooms, people};
}

function solve({rooms, people}) {
  const n = people.length, titles = [...rooms.keys()], start = n + rooms.size, finish = start + 1;
  const graph = Array.from({length: finish + 1}, () => []);
  function edge(a, b, free, cost = 0n) {
    const out = {to: b, free, cost}, back = {to: a, free: 0, cost: -cost};
    out.reverse = back;
    back.reverse = out;
    graph[a].push(out);
    graph[b].push(back);
    return out;
  }
  titles.forEach((title, i) => edge(n + i, finish, rooms.get(title)));
  const options = people.map(({choices}, i) => {
    edge(start, i, 1);
    // With base n+1 no digit can carry. One less worst rank outweighs every smaller penalty.
    return choices.map((title, rank) => edge(i, n + titles.indexOf(title), 1, BigInt(n + 1) ** BigInt(rank)));
  });

  // Each shortest residual path places one more person and can reassign prior seats.
  // Reverse edges refund preference costs. Process improvements until none remain.
  let distance;
  while (true) {
    distance = Array(graph.length).fill(null);
    distance[start] = 0n;
    const via = [], queue = new Set([start]);
    for (const u of queue) {
      queue.delete(u);
      for (const arc of graph[u]) {
        const v = arc.to, cost = distance[u] + arc.cost;
        if (!arc.free || (distance[v] !== null && distance[v] <= cost)) continue;
        distance[v] = cost;
        via[v] = arc;
        queue.add(v);
      }
    }
    if (!via[finish]) break;
    for (let v = finish; v !== start; v = via[v].reverse.to) {
      via[v].free--;
      via[v].reverse.free++;
    }
  }

  const extra = new Map(), blocked = [];
  const plan = people.map(({name, choices}, i) => {
    const k = options[i].findIndex(arc => !arc.free);
    if (k < 0) extra.set(choices[0], (extra.get(choices[0]) || 0) + 1);
    if (distance[i] !== null) blocked.push(name);
    return {name, workshop: choices[k] ?? null, rank: k + 1};
  });
  // A failed search leaves a Hall witness. All neighbors are full and every occupant is in the set.
  const neighbors = titles.filter((_, i) => distance[n + i] !== null);
  const capacity = neighbors.reduce((sum, title) => sum + rooms.get(title), 0);
  return {plan, blocked, neighbors, capacity, missing: blocked.length - capacity, extra};
}

if (typeof module !== 'undefined') module.exports = {parse, solve};
