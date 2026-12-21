'use strict';

// Move only empty seats. Every waiting person then has a new seat at their first choice.
function repair(rooms, {plan, extra}) {
  const spare = new Map(rooms), revised = new Map(rooms), changes = [];
  for (const {workshop} of plan) if (workshop) spare.set(workshop, spare.get(workshop) - 1);
  let added = 0;
  for (const [to, count] of extra) {
    revised.set(to, rooms.get(to) + count);
    let need = count;
    for (const [from, free] of spare) {
      const move = Math.min(free, need);
      if (!move) continue;
      spare.set(from, free - move);
      revised.set(from, revised.get(from) - move);
      changes.push(move + ' from ' + from + ' → ' + to);
      need -= move;
    }
    if (need) changes.push('Add ' + need + ' to ' + to);
    added += need;
  }
  return {revised, changes, added};
}

if (typeof module !== 'undefined') module.exports = repair;
