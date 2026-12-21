'use strict';
const el = id => document.getElementById(id);
const rooms = el('rooms'), people = el('people'), statusBox = el('status'), undo = el('undo');
const body = document.querySelector('tbody'), preview = el('preview'), save = el('save');
const plural = n => n === 1 ? 'seat' : 'seats';
let prior, report, changes;

function update() {
  let input;
  const usage = el('usage');
  usage.replaceChildren();
  try {
    input = parse(rooms.value, people.value);
  } catch (err) {
    statusBox.className = 'error';
    statusBox.textContent = err.message;
    el('proof').hidden = el('list').hidden = save.disabled = true;
    return;
  }
  el('proof').hidden = el('list').hidden = save.disabled = false;
  const result = solve(input), fix = repair(input.rooms, result);
  const {plan, missing, neighbors, capacity, blocked} = result;
  for (const [name, size] of input.rooms) {
    const occupied = plan.filter(item => item.workshop === name).length;
    const chip = document.createElement('span');
    chip.textContent = name + ' ' + occupied + '/' + size;
    chip.className = neighbors.includes(name) ? 'full' : occupied < size ? 'free' : '';
    usage.append(chip);
  }
  const count = plan.length, seated = count - missing;
  const spare = [...input.rooms.values()].reduce((sum, n) => sum + n, 0) - seated;
  const summary = seated + ' of ' + count + ' placed';
  const detail = missing + ' waiting · ' + spare + ' spare ' + plural(spare);
  const headline = document.createElement('strong');
  headline.textContent = summary;
  statusBox.replaceChildren(headline, detail);
  statusBox.className = '';
  el('proof').className = missing ? '' : 'clear';
  el('claim').textContent = missing ? missing + ' more ' + plural(missing) + ' needed here' : 'Everyone has a seat';
  const options = neighbors.map(t => t + ' (' + input.rooms.get(t) + ')').join(', ');
  const first = plan.filter(p => p.rank === 1).length;
  el('why').textContent = missing
    ? blocked.join(', ') + ' can only attend ' + options + '. ' +
      blocked.length + (blocked.length === 1 ? ' request for ' : ' requests for ') +
      capacity + ' ' + plural(capacity) + '.'
    : first + (first === 1 ? ' first choice.' : ' first choices.') + ' Everyone gets a listed workshop.';
  el('steps').textContent = missing
    ? (missing > fix.added ? 'Move ' : '') + fix.changes.join(' · ') + '.'
    : 'No capacity changes needed.';
  preview.hidden = !missing;
  changes = [...fix.revised].map(([title, cap]) => title + ': ' + cap).join('\n');
  report = [summary, detail, el('claim').textContent, el('why').textContent, el('steps').textContent, '', 'Seat plan'];
  body.replaceChildren();
  for (const {name, workshop, rank} of plan) {
    const row = body.insertRow();
    row.className = rank ? '' : 'wait';
    const values = [name, workshop ?? 'Waiting', rank ? '#' + rank : '—'];
    for (const value of values) row.insertCell().textContent = value;
    report.push(values.join('  |  '));
  }
  report.push('', 'Workshops', rooms.value, '', 'Ranked requests', people.value);
}

function swap(values, keep) {
  prior = keep && [rooms.value, people.value];
  [rooms.value, people.value] = values;
  undo.hidden = !prior;
  update();
  (prior ? undo : rooms).focus({preventScroll:true});
}

el('input').oninput = () => { undo.hidden = true; update(); };
preview.onclick = () => swap([changes, people.value], true);
undo.onclick = () => swap(prior, false);
el('example').onclick = () => swap([rooms.defaultValue, people.defaultValue], true);
save.onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([report.join('\n')], {type:'text/plain;charset=utf-8'}));
  link.download = 'seat-plan.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
update();
