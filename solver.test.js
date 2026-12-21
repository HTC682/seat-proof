'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parse, solve} = require('./solver.js');

// The reference enumerates feasible assignments. No graph, weights or path search.
function oracle({rooms, people}) {
  const counts = Array(rooms.size + 1).fill(0);
  const seats = new Map(rooms);
  let best;
  function search(i) {
    if (i === people.length) {
      // First digit counts waiting people. Others count worst through best choices.
      const code = [counts[0], ...counts.slice(1).reverse()].join('');
      if (best === undefined || code < best) best = code;
      return;
    }
    counts[0]++;
    search(i + 1);
    counts[0]--;
    people[i].choices.forEach((title, j) => {
      const free = seats.get(title);
      if (!free) return;
      seats.set(title, free - 1);
      counts[j + 1]++;
      search(i + 1);
      counts[j + 1]--;
      seats.set(title, free);
    });
  }
  assert.ok(people.length < 10, 'the oracle uses one digit per count');
  search(0);
  return best;
}

function verify(input, exhaustive = true) {
  const {rooms, people} = input;
  const result = solve(input);
  const {plan, blocked, neighbors, capacity, missing, extra} = result;
  const counts = Array(rooms.size + 1).fill(0), free = new Map(rooms);
  assert.equal(plan.length, people.length);
  plan.forEach(({name, workshop, rank}, i) => {
    assert.equal(name, people[i].name);
    assert.ok(Number.isInteger(rank) && rank >= 0 && rank <= people[i].choices.length);
    assert.equal(workshop, rank === 0 ? null : people[i].choices[rank - 1]);
    counts[rank]++;
    if (rank) {
      assert.ok(free.get(workshop) > 0);
      free.set(workshop, free.get(workshop) - 1);
    }
  });
  if (exhaustive) assert.equal([counts[0], ...counts.slice(1).reverse()].join(''), oracle(input));
  const involved = people.filter(p => blocked.includes(p.name));
  assert.equal(involved.length, blocked.length);
  assert.deepEqual(new Set(neighbors), new Set(involved.flatMap(p => p.choices)));
  assert.equal(capacity, neighbors.reduce((n, key) => n + rooms.get(key), 0));
  assert.equal(missing, counts[0]);
  assert.equal(missing, blocked.length - capacity);
  const enlarged = new Map(rooms);
  assert.equal([...extra.values()].reduce((a, b) => a + b, 0), missing);
  for (const [key, quantity] of extra) {
    assert.ok(rooms.has(key) && quantity > 0);
    enlarged.set(key, rooms.get(key) + quantity);
  }
  if (missing) assert.equal(solve({rooms: enlarged, people}).missing, 0);
  return result;
}

test('a forced chain of reassignments seats everyone', () => {
  const result = verify(parse('A:1\nB:1\nC:1', 'June:A,B\nMay:B,C\nApril:A'));
  assert.deepEqual(result.plan.map(p => p.workshop), ['B', 'C', 'A']);
});
test('minimizes worst ranks before first-choice totals', () => {
  const result = verify(parse('A:1\nB:1\nC:1', 'Lee:A\nIra:B,C\nMia:A,B,C'));
  // Both [1,1,3] and [1,2,2] sum to five. Only one avoids a third choice.
  assert.deepEqual(result.plan.map(p => p.rank), [1,2,2]);
});
test('six people and six seats can still require another seat', () => {
  const setup = parse('Clay:2\nPrint:1\nBook:3',
    'Mina:Clay,Print\nNeo:Clay\nTim:Print\nEli:Clay,Print\nOrion:Book,Clay\nLou:Book');
  const first = verify(setup);
  assert.equal(first.missing, 1);
  assert.deepEqual(first.blocked, ['Mina','Neo','Tim','Eli']);
  assert.deepEqual(first.neighbors, ['Clay','Print']);
  assert.deepEqual(solve(setup),first);
});
test('disconnected zero-capacity rooms give a combined certificate', () => {
  const result = verify(parse('A:0\nB:0\nC:10','One:A\nTwo:B\nThree:C'));
  assert.equal(result.missing, 2);
  assert.equal(result.capacity, 0);
});
test('duplicate, empty, ambiguous, unknown or oversized inputs give an error', () => {
  for (const seats of ['','A:3.4','A:-1','A:4\nA:3','A:4:4','A:1000','A,B:2','A:2\n\u00e9:2\ne\u0301:3']) {
    assert.throws(() => parse(seats,'Sam:A'));
  }
  for (const choices of ['', 'Sam:', 'Sam:B', 'Sam:A,', 'Sam:A,A', 'Sam:A\nSam:A','a '.repeat(40000)]) {
    assert.throws(() => parse('A:1',choices));
  }
  assert.throws(()=>parse('A:2',Array.from({length:201}, (_,i)=>i+':A').join('\n')));
  assert.throws(()=>parse(Array.from({length:25},(_,i)=>i+':1').join('\n'),'Sam:1'));
});
test('normalization, CRLF, spaces and JavaScript property names', () => {
  const setup = parse('  __proto__: 1 \r\n学生 : 1\né: 1', '\r\nA:e\u0301\r\n乔: 学生 \r\nconstructor:__proto__');
  assert.equal(verify(setup).missing,0);
});
test('all 2,304 two-workshop four-person cases against brute force', () => {
  const variants = [['A'],['B'],['A','B'],['B','A']];
  for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) {
    const rooms = new Map([['A',a],['B',b]]);
    for (let bits = 0; bits < 256; bits++) {
      const people = Array.from({length:4},(_,i)=>({name:String(i),choices:variants[(bits >> 2*i) & 3]}));
      verify({rooms,people});
    }
  }
});
test('1,000 deterministic mixed problems against brute force', () => {
  let state = 8911;
  const pick = n => ((state = (Math.imul(1664525,state) + 1013904223) >>> 0) >>> 8) % n;
  for (let round = 0; round < 1000; round++) {
    const titles = ['A','B','C','D'].slice(0, 1+pick(4));
    const rooms = new Map(titles.map(t=>[t,pick(4)]));
    const people = Array.from({length:1+pick(6)},(_,i)=>{
      const remaining=[...titles], choices=[];
      const length=1+pick(remaining.length);
      while (choices.length < length) choices.push(remaining.splice(pick(remaining.length),1)[0]);
      return {name:'P'+i, choices};
    });
    verify({rooms,people});
  }
});
test('200 people, all 24 preferences, and a shortfall in the last room', () => {
  const slots = Array.from({length:24},(_,i)=>'W'+i);
  const rooms = new Map(slots.map(s => [s,8]));
  const people = Array.from({length:200},(_,i)=>({name:'P'+i,choices:slots}));
  const result = verify({rooms,people},false);
  assert.equal(result.missing,8);
  assert.equal(result.plan.filter(row=>row.rank===24).length,8);
});
