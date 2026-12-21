'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {solve,parse} = require('./solver.js');
const repair = require('./repair.js');

test('one empty seat can solve a bottleneck without growing the room total', () => {
  const input = parse('Clay: 2\nPrint: 1\nBook: 3',
    'Mina: Clay, Print\nNeo: Clay\nTim: Print\nEli: Clay, Print\nOrion: Book, Clay\nLou: Book');
  const patch = repair(input.rooms,solve(input));
  assert.deepEqual(patch.changes,['1 from Book → Clay']);
  assert.equal(patch.added,0);
  assert.equal(input.rooms.get('Book'),3);
  assert.equal(solve({...input, rooms:patch.revised}).missing,0);
});
test('moving capacity preserves prior seats, meets both lower bounds, and seats every waiting person', () => {
  const sum = rooms => [...rooms.values()].reduce((x,y)=>x+y,0);
  for (let i = 0; i < 1024; i++) {
    const names = ['A','B','C','D','E'];
    const rooms = new Map(names.map((k,j)=>[k,(i>>>2*j)&3]));
    const people = [['A','B'], ['B'], ['B','C'], ['D'], ['D'], ['D'], ['E','A'], ['B'], ['A']]
      .map((choices,index)=>({name:'Person '+index,choices}));
    const result=solve({rooms,people});
    const {revised,added}=repair(rooms,result);
    assert.equal(added, Math.max(0,people.length-sum(rooms)));
    assert.equal(added, sum(revised)-sum(rooms));
    let raised=0;
    for (const [name,cap] of revised) {
      const kept=result.plan.filter(p=>p.workshop===name).length;
      const waiting=result.plan.filter((p,k)=>!p.rank && people[k].choices[0]===name).length;
      assert.ok(kept+waiting <= cap);
      raised += Math.max(0,cap-rooms.get(name));
    }
    assert.equal(raised,result.missing);
    assert.equal(solve({rooms:revised,people}).missing,0);
  }
});
