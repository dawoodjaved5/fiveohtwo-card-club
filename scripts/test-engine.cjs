// Compile only the pure engine into an isolated temporary directory; no test dependency needed.
const { execFileSync } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const out = mkdtempSync(path.join(tmpdir(), "502-tests-"));
try {
  execFileSync(
    process.execPath,
    [
      require.resolve("typescript/bin/tsc"),
      "src/game/gameEngine.ts",
      "src/game/botAI.ts",
      "src/game/validation.ts",
      "src/game/tablePresentation.ts",
      "--ignoreConfig",
      "--outDir",
      out,
      "--module",
      "commonjs",
      "--target",
      "ES2022",
      "--skipLibCheck",
      "--ignoreDeprecations",
      "6.0",
    ],
    { stdio: "inherit" },
  );
  const E = require(path.join(out, "game/gameEngine"));
  const R = require(path.join(out, "game/rules"));
  const D = require(path.join(out, "utils/deck"));
  const { decideBotMove } = require(path.join(out, "game/botAI"));
  let tests = 0;
  const test = (name, fn) => {
    fn();
    tests++;
    console.log("✓ " + name);
  };
  const card = (rank, suit = "clubs") =>
    D.createDeck().find((c) => c.rank === rank && c.suit === suit);
  function table(hands, top = card("9")) {
    let s = E.initNewMatch(hands.length);
    s.players = s.players.map((p, i) => ({ ...p, hand: hands[i] }));
    s.discardPile = [top];
    s.activeSuit = top.suit;
    const ids = new Set([...hands.flat(), top].map((c) => c.id));
    s.deck = D.createDeck().filter((c) => !ids.has(c.id));
    return s;
  }
  const play = (s, c, suit) => E.playTurn(s, s.currentPlayerIndex, [c], suit);
  const conserve = (s) => {
    const cards = [
      ...s.deck,
      ...s.discardPile,
      ...s.players.flatMap((p) => p.hand),
    ];
    assert.equal(cards.length, 52);
    assert.equal(new Set(cards.map((c) => c.id)).size, 52);
  };
  test("52 unique cards and exact suit-dependent scoring", () => {
    assert.equal(new Set(D.createDeck().map((c) => c.id)).size, 52);
    for (const c of D.createDeck()) {
      const expected =
        R.isHeartSeven(c) || R.isSpadeAce(c)
          ? 100
          : ["2", "8", "J"].includes(c.rank)
            ? 30
            : c.rank === "A"
              ? 20
              : ["10", "Q", "K"].includes(c.rank)
                ? 10
                : 5;
      assert.equal(D.getCardPenalty(c), expected);
    }
  });
  test("Neutral opener and seven cards at 2–6 player tables", () => {
    for (let count = 2; count <= 6; count++)
      for (let i = 0; i < 20; i++) {
        const s = E.initNewMatch(count);
        assert.ok(
          !["A", "2", "J"].includes(s.discardPile[0].rank) &&
            !R.isHeartSeven(s.discardPile[0]),
        );
        assert.ok(s.players.every((p) => p.hand.length === 7));
        conserve(s);
      }
  });
  test("Opening rejects special cards to the bottom and draws from the same pile top", () => {
    const rejected = [
      card("2"),
      card("J", "hearts"),
      ...D.SUITS.map((suit) => card("A", suit)),
      card("7", "hearts"),
    ];
    const opener = card("9"),
      nextDraw = card("5");
    const reserved = new Set([...rejected, opener, nextDraw].map((c) => c.id));
    const rest = D.createDeck().filter((c) => !reserved.has(c.id));
    const dealt = rest.splice(0, 14);
    const ordered = [...dealt, ...rejected, opener, nextDraw, ...rest];
    const shuffle = D.shuffleDeck;
    let state;
    try {
      D.shuffleDeck = () => [...ordered].reverse();
      state = E.initNewMatch(2);
    } finally {
      D.shuffleDeck = shuffle;
    }
    assert.deepEqual(
      state.players.flatMap((p) => p.hand).map((c) => c.id),
      dealt.map((c) => c.id),
    );
    assert.equal(state.discardPile[0].id, opener.id);
    assert.deepEqual(
      state.deck.slice(0, rejected.length).map((c) => c.id),
      rejected.map((c) => c.id).reverse(),
    );
    assert.equal(E.drawTurn(state, 0).players[0].hand.at(-1).id, nextDraw.id);
    conserve(state);
  });
  test("After 7♥, fewest round points starts even when the round winner or lowest total differs", () => {
    let s = table([
      [card("7", "hearts"), card("A", "spades")],
      [card("4")],
      [card("J")],
    ]);
    s.players[1].totalScore = 300;
    s = play(s, card("7", "hearts"));
    assert.equal(s.winner.id, s.players[0].id);
    assert.deepEqual(
      s.players.map((p) => p.roundPenalty),
      [100, 5, 30],
    );
    const next = E.applyAction(s, 0, { type: "next" });
    assert.equal(next.currentPlayerIndex, 1);
    assert.equal(next.players[1].totalScore, 305);
    assert.ok(next.players.every((p) => p.roundPenalty === 0));
    conserve(next);
  });
  test("All-cross-502 exception selects lowest remaining total, not the 7♥ round winner", () => {
    let s = table([
      [card("7", "hearts"), card("A", "spades")],
      [card("J")],
      [card("4")],
    ]);
    s.players[0].totalScore = 490;
    s.players[1].totalScore = 490;
    s.players[2].eliminated = true;
    s.players[2].eliminatedRound = 1;
    s.deck.push(...s.players[2].hand);
    s.players[2].hand = [];
    s.roundNumber = 2;
    s = play(s, card("7", "hearts"));
    assert.equal(s.status, "game_over");
    assert.equal(s.players[0].totalScore, 590);
    assert.equal(s.players[1].totalScore, 520);
    assert.equal(s.winner.id, s.players[1].id);
    assert.equal(s.roundHistory.at(-1).winnerId, s.players[0].id);
    assert.equal(s.players[0].eliminated, true);
    assert.equal(s.players[1].eliminated, false);
    assert.equal(s.players[2].eliminated, true);
    assert.match(s.statusMessage, /Everyone reached 502/);
    conserve(s);
  });
  test("One-card turns; invalid, foreign, duplicate, out-of-turn and ended moves rejected", () => {
    const s = table([[card("9", "hearts"), card("4")], [card("5")]]);
    assert.equal(E.playTurn(s, 1, [card("5")]), s);
    assert.equal(play(s, card("K", "hearts")), s);
    assert.equal(E.playTurn(s, 0, [card("9", "hearts"), card("4")]), s);
    const next = play(s, card("9", "hearts"));
    assert.equal(next.currentPlayerIndex, 1);
    assert.equal(
      play({ ...s, status: "round_over" }, card("9", "hearts")).status,
      "round_over",
    );
  });
  test("Drawing ends the turn and engine does not mutate its input", () => {
    const s = E.initNewMatch();
    const copy = JSON.stringify(s);
    const next = E.drawTurn(s, 0);
    assert.equal(next.currentPlayerIndex, 1);
    assert.equal(next.players[0].hand.length, 8);
    assert.equal(JSON.stringify(s), copy);
    assert.equal(E.drawTurn(next, 0), next);
    conserve(next);
  });
  test("A drawn Jack waits until the next turn, then stays wild", () => {
    let s = table([[card("4", "spades")], [card("5")]]);
    const jack = card("J", "hearts");
    s.deck = [...s.deck.filter((c) => c.id !== jack.id), jack];
    s = E.drawTurn(s, 0);
    assert.ok(s.players[0].hand.some((c) => c.id === jack.id));
    assert.equal(s.currentPlayerIndex, 1);
    assert.equal(
      E.applyAction(s, 0, { type: "play", cardId: jack.id, suit: "diamonds" }),
      s,
    );
    s = E.drawTurn(s, 1);
    const played = E.applyAction(s, 0, {
      type: "play",
      cardId: jack.id,
      suit: "diamonds",
    });
    assert.equal(played.discardPile.at(-1).id, jack.id);
    assert.equal(played.activeSuit, "diamonds");
    conserve(played);
  });
  test("Wild cards in hand cannot cancel any attack; the matching response can", () => {
    for (const [attack, response, top] of [
      [card("2"), card("2", "diamonds"), card("9")],
      [card("A", "spades"), card("A", "hearts"), card("9", "spades")],
      [card("8"), card("8", "diamonds"), card("9")],
    ]) {
      let s = table(
        [
          [attack, card("3")],
          [
            card("J", "hearts"),
            card("7", "hearts"),
            response,
            card("5", "diamonds"),
          ],
        ],
        top,
      );
      s = play(s, attack);
      assert.equal(play(s, card("J", "hearts"), "diamonds"), s);
      assert.equal(play(s, card("7", "hearts")), s);
      const answered = play(s, response);
      assert.equal(answered.discardPile.at(-1).id, response.id);
      assert.equal(answered.currentPlayerIndex, 0);
      conserve(answered);
    }
  });
  test("Tens do not reverse; Jack requires declaration and locks the suit", () => {
    let s = table([[card("10"), card("J")], [card("5")], [card("6")]]);
    s = play(s, card("10"));
    assert.equal(s.currentPlayerIndex, 1);
    s.currentPlayerIndex = 0;
    assert.equal(play(s, card("J")), s);
    s = play(s, card("J"), "hearts");
    assert.equal(s.activeSuit, "hearts");
    assert.equal(
      R.isCardPlayable(card("9", "spades"), card("J"), "hearts"),
      false,
    );
    assert.equal(
      R.isCardPlayable(card("7", "hearts"), card("J"), "hearts"),
      true,
    );
  });
  test("Draw-two attacks stack and wild cards cannot cancel them", () => {
    let s = table([
      [card("2"), card("4")],
      [card("2", "hearts"), card("5")],
      [card("6"), card("J")],
    ]);
    s = play(s, card("2"));
    s = play(s, card("2", "hearts"));
    assert.equal(s.pendingDrawCount, 4);
    assert.equal(play(s, card("J"), "hearts"), s);
    assert.equal(play(s, card("7", "hearts")), s);
    const len = s.players[2].hand.length;
    s = E.drawTurn(s, 2);
    assert.equal(s.players[2].hand.length, len + 4);
    assert.equal(s.penalty, null);
    conserve(s);
  });
  test("Ace attack passes with any Ace, stays five, ordinary Aces do nothing", () => {
    let s = table(
      [
        [card("A", "spades"), card("4")],
        [card("A", "hearts"), card("5")],
        [card("6")],
      ],
      card("9", "spades"),
    );
    s = play(s, card("A", "spades"));
    assert.equal(s.pendingDrawCount, 5);
    s = play(s, card("A", "hearts"));
    assert.equal(s.pendingDrawCount, 5);
    assert.equal(s.penalty, "ace");
    s = E.drawTurn(s, 2);
    assert.equal(s.players[2].hand.length, 6);
    const neutral = table([[card("A"), card("4")], [card("5")]]);
    assert.equal(play(neutral, card("A")).penalty, null);
  });
  test("Eights give the next player a response before accepting a skip", () => {
    let s = table([
      [card("8"), card("4")],
      [card("8", "hearts"), card("5")],
      [card("6")],
    ]);
    s = play(s, card("8"));
    assert.equal(s.currentPlayerIndex, 1);
    assert.equal(s.penalty, "skip");
    s = play(s, card("8", "hearts"));
    assert.equal(s.currentPlayerIndex, 2);
    const n = s.players[2].hand.length;
    s = E.drawTurn(s, 2);
    assert.equal(s.players[2].hand.length, n);
    assert.equal(s.currentPlayerIndex, 0);
  });
  test("7♥ wins instantly, scores remaining cards, and protects its winner", () => {
    let s = table([
      [card("7", "hearts"), card("A", "spades")],
      [card("J"), card("K")],
    ]);
    s.players[0].totalScore = 490;
    s = play(s, card("7", "hearts"));
    assert.equal(s.status, "round_over");
    assert.equal(s.winner.id, s.players[0].id);
    assert.equal(s.players[0].roundPenalty, 100);
    assert.equal(s.players[0].totalScore, 590);
    assert.equal(s.players[0].eliminated, false);
    assert.equal(s.players[1].roundPenalty, 40);
  });
  test("Final 2 and A♠ apply penalty before scoring without a response", () => {
    for (const c of [card("2"), card("A", "spades")]) {
      const top = c.rank === "A" ? card("9", "spades") : card("9");
      let s = table([[c], [card("2", "hearts")]], top);
      const count = c.rank === "2" ? 2 : 5;
      s = play(s, c);
      assert.equal(s.status, "round_over");
      assert.equal(s.players[1].hand.length, count + 1);
      assert.equal(s.players[0].roundPenalty, 0);
      conserve(s);
    }
  });
  test("Elimination continues the match; next round skips eliminated seats and winner starts", () => {
    let s = table([[card("9", "hearts")], [card("A", "spades")], [card("K")]]);
    s.players[1].totalScore = 490;
    s = play(s, card("9", "hearts"));
    assert.equal(s.status, "round_over");
    assert.equal(s.players[1].eliminated, true);
    s = E.applyAction(s, 0, { type: "next" });
    assert.equal(s.players[1].hand.length, 0);
    assert.equal(s.currentPlayerIndex, 0);
    assert.equal(E.getNextPlayerIndex(s, 0), 2);
    conserve(s);
  });
  test("Reshuffle keeps top discard, preserves leftover deck and never invents cards", () => {
    let s = table([[card("3")], [card("4")]]);
    s.discardPile.push(...s.deck.splice(0));
    s.deck = [s.discardPile.splice(1, 1)[0]];
    conserve(s);
    let next = E.drawTurn(s, 0);
    conserve(next);
    const top = next.discardPile.at(-1).id;
    next = E.drawTurn(next, 1);
    assert.equal(next.discardPile.at(-1).id, top);
    conserve(next);
    const r = E.replenishDeckIfNeeded([], [card("9")]);
    assert.equal(r.deck.length, 0);
  });
  // Reproducible stress runs: a failing seed can be replayed exactly.
  test("Saved tables reject corrupt or duplicated cards", () => {
    const { isRestorableMatch } = require(path.join(out, "game/validation"));
    const state = E.initNewMatch(6);
    assert.equal(isRestorableMatch(state), true);
    assert.equal(isRestorableMatch(null), false);
    assert.equal(isRestorableMatch({ ...state, players: [] }), false);
    const broken = JSON.parse(JSON.stringify(state));
    broken.deck[0] = broken.players[0].hand[0];
    assert.equal(isRestorableMatch(broken), false);
  });
  test("Table motion follows actual plays/draws and leaves game state untouched", () => {
    const P = require(path.join(out, "game/tablePresentation"));
    const before = E.initNewMatch(4);
    const original = JSON.stringify(before);
    const after = E.drawTurn(before, 0);
    const travels = P.cardTravels(before, after);
    assert.equal(travels.length, 1);
    assert.equal(travels[0].kind, "draw");
    assert.equal(travels[0].playerId, before.players[0].id);
    assert.equal(travels[0].card, undefined);
    assert.equal(JSON.stringify(before), original);
    assert.equal(P.cardTravels(before, before).length, 0);
    assert.equal(P.cardTravels(null, before).length, 28);
    assert.equal(P.cardTravels(null, after).length, 0);
    for (let count = 2; count <= 6; count++) {
      const s = E.initNewMatch(count);
      for (const p of s.players) {
        const seated = P.tableSeats(s.players, p.id);
        assert.equal(seated.length, count - 1);
        assert.equal(P.seatPositions(seated.length).length, count - 1);
        assert.ok(
          P.seatPositions(seated.length).every(
            (v) => v.x > 0 && v.x < 1 && v.y > 0 && v.y < 1,
          ),
        );
      }
    }
    const tableState = table([[card("9", "hearts"), card("4")], [card("5")]]);
    const played = play(tableState, card("9", "hearts"));
    const flight = P.cardTravels(tableState, played);
    assert.equal(flight[0].kind, "play");
    assert.equal(flight[0].card.id, card("9", "hearts").id);
  });
  let simulatedTurns = 0;
  test("500 complete seeded matches at 2–6 players conserve all cards and terminate", () => {
    const random = Math.random;
    try {
      for (let seed = 1; seed <= 500; seed++) {
        let n = seed;
        Math.random = () => {
          n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
          return n / 4294967296;
        };
        let s = E.initNewMatch(2 + (seed % 5));
        let turns = 0;
        while (s.status !== "game_over" && turns++ < 20000) {
          conserve(s);
          if (s.status === "round_over")
            s = E.applyAction(s, s.currentPlayerIndex, { type: "next" });
          else {
            assert.ok(!s.players[s.currentPlayerIndex].eliminated);
            const before = s;
            s = E.applyAction(s, s.currentPlayerIndex, decideBotMove(s));
            assert.notEqual(s, before, `stuck seed ${seed}`);
          }
        }
        assert.equal(
          s.status,
          "game_over",
          `seed ${seed} exceeded turn budget`,
        );
        conserve(s);
        assert.equal(s.players.filter((p) => !p.eliminated).length, 1);
        assert.equal(R.getPlayerStandings(s.players)[0].id, s.winner.id);
        simulatedTurns += turns;
      }
    } finally {
      Math.random = random;
    }
  });
  console.log(
    `\n${tests} checks passed · ${simulatedTurns.toLocaleString()} simulated turns.`,
  );
} finally {
  rmSync(out, { recursive: true, force: true });
}
