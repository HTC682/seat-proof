# Seat Proof

**Code Olympics Winter Championship 2026 · Sprint · 289 counted lines · standard library only**

Eight people. Eight places. Why does somebody still have to wait?

Seat Proof puts people into parallel workshops they chose. When a plan falls short, it shows the people and workshops that make the shortage unavoidable. Then it finds the smallest capacity change that seats everyone, borrowing unused seats before suggesting new ones.

[Download the runnable ZIP](https://codeload.github.com/HTC682/seat-proof/zip/refs/heads/main) · [See the repaired plan](after.png) · [Sprint rules](https://codeolympics.com/winter-2026/brief/)

![The eight-person example. Seven are seated. Bookbinding has one unused seat, and the highlighted workshops are full.](before.png)

## Try it in under a minute

Extract the ZIP and open **index.html** in a current browser with BigInt support. Keep the files together. There is no server, login, installation or build step.

1. In the sample, Mina, Theo, River and Ash list only Clay and Print between them. Those workshops have three seats in total. Even a perfect rearrangement leaves at least one person out. The plan seats seven, which proves the bound is tight.
2. Choose **Preview changes**. One unused place moves from Bookbinding to Clay. Now all eight people have a place, including seven first choices. Total capacity is unchanged.
3. Choose **Undo changes**. Try setting Print to zero. Both a move and a new seat are needed. **Save report** exports the current plan, bottleneck and original input for that view as plain text.

The app suggests changes for an organizer to consider. It cannot check physical capacity, staffing or safety limits. Only move a place if the destination can actually accommodate it.

## Bring your own list

Use one workshop and seat count per line. In the second box, give each person a list of acceptable workshops from favorite to least favorite.

```text
Clay: 1
Print: 1
```

```text
Ari: Clay, Print
Jin: Clay
```

A first-come assignment that gives Ari the Clay place strands Jin. Seat Proof can undo that choice while searching. It gives Ari the Print seat and Jin the Clay seat.

- One person can attend one workshop in a single time period. Up to 200 people, 24 workshops, 0–999 places each. Both inputs are limited to 64,000 UTF-16 code units each.
- Use distinct names of at most 48 UTF-16 code units. Case matters. Outer spaces and blank lines are ignored. Names are normalized to Unicode NFC. Reserve colons and commas for separators.
- Unknown, empty or repeated choices disable export until the error is fixed. Use aliases when possible. No data is sent by the page. A downloaded report contains the names and requests you entered.
- Identical input produces the same plan. Tied solutions can depend on row order. If priority matters, agree on a tie policy before using the plan. The program models neither protected characteristics nor a lottery.

## Why it works

[solver.js](solver.js) builds a flow network with a source, people, workshops and a sink. Each person has one incoming unit. Choices provide unit edges to workshops. Workshop exits are capped at their seat counts. An augmenting path fills one additional seat. Reverse edges can unseat and reassign someone in the same step.

**Objective.** First maximize the number placed. Among those plans, minimize how many get the worst possible rank, then the next worst, and so on. With n people, rank r costs (n + 1) raised to the power r − 1. Each digit counts assignments of one rank and no digit can carry. BigInt keeps those comparisons exact. For instance, ranks 1, 2, 2 beat 1, 1, 3 despite an equal sum. This rule does not decide who deserves a seat in a tie.

**Search.** Reverse edges refund the cost of a previous choice, so some edges have negative cost. The queue revisits a node when its distance improves. Starting from an empty minimum-cost plan, each shortest residual path gives a minimum-cost plan of the next size. To see why, decompose the difference from any better plan of that size into one more path and cycles. A negative cycle would already improve the smaller plan. With no such cycle the path would have to be cheaper than the shortest path.

**Certificate.** When no path remains, take the reachable people S and workshops T. Every choice of a person in S is in T, because a used choice is the edge through which a seated person was reached. All workshops in T are full, and every occupant is in S via a reverse edge. Every waiting person is in S. Thus the size of S minus the capacity of T equals the waiting count. This is a directly checkable instance of Hall’s condition. It bounds every alternative plan, including ones with different ranking rules.

**Repair.** [repair.js](repair.js) assigns each waiting person a new place at their first choice. Each new place in T uses an empty seat from elsewhere when available. With a shortfall of k, at least k capacity units must enter T. This construction uses exactly k, with exactly the unavoidable global shortfall in newly created seats. It preserves room for every prior assignment. Preview reoptimizes, so people may move. It does not minimize the number of workshops touched.

[app.js](app.js) rebuilds the display on edits, displays user input only as text, and keeps a single undo for the preview or example. Editing the inputs ends that undo. All outputs are local.

## Verify

Use Node.js 22 or later for the optional tests. No package installation is needed.

```sh
node --test
```

The suite independently enumerates every assignment in 2,304 two-workshop cases and 1,000 deterministic mixed cases. It checks the placement count and the entire rank objective without using flow or weighted costs. It also checks the witness, another 1,024 capacity layouts for the repair, Unicode input, errors, and a 200-person problem with all 24 choices.

Run the [organizer’s counter](https://codeolympics.com/winter-2026/sprint_count.py) from outside the checkout with the repository path as its argument.

```sh
python3 ../sprint_count.py .
```

| File | Count |
|---|---:|
| solver.js | 78 |
| repair.js | 22 |
| app.js | 80 |
| index.html | 41 |
| style.css | 68 |
| Total | **289** |

There is no runtime code in the screenshots, configuration, tests or documentation.

## Authorship

HTC682 used OpenAI Codex to develop the concept, implement the solver, repair and browser UI, write and run tests, capture the example and prepare the documentation. All submission code was written during the competition window. The algorithms are standard graph algorithms. The examples are fictional.

Copyright © 2026 HTC682. All rights reserved.
