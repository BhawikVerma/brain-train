import { h, shuffle, rnd, seed } from '../util.js';
import { fx } from '../fx.js';

// Board: array of 64, index = row*8+col, row 0 = rank 8. Pieces as FEN letters ('' = empty).
export function parseFen(fen) {
  const [rows, turn] = fen.split(' '), b = [];
  for (const ch of rows.replace(/\//g, '')) /\d/.test(ch) ? b.push(...Array(+ch).fill('')) : b.push(ch);
  return { b, turn };
}
export const sq = s => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97;

// Applies a UCI move, handling castling, en passant and promotion. No legality check (puzzle moves are known-legal).
export function applyMove(b, uci) {
  const f = sq(uci.slice(0, 2)), t = sq(uci.slice(2, 4)), p = b[f], white = p === p.toUpperCase();
  if (/[pP]/.test(p) && f % 8 !== t % 8 && !b[t]) b[f - (f % 8) + (t % 8)] = ''; // en passant
  if (/[kK]/.test(p) && Math.abs(f - t) === 2) { const rf = t > f ? f + 3 : f - 4, rt = t > f ? f + 1 : f - 1; b[rt] = b[rf]; b[rf] = ''; }
  b[t] = uci[4] ? (white ? uci[4].toUpperCase() : uci[4]) : p; b[f] = '';
  return [f, t];
}

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
// How to look, per chapter (same order as `levels` before `dropped`).
export const LOOK = [
  'List every check. For each one: can the king move, can they block, can they take?',
  'Go through their pieces one by one and count defenders. Zero defenders is a gift.',
  'Look for one square that hits two things at once. Try every knight jump first, then queen checks.',
  'Find two of their pieces on one line with the king or queen behind. The front one can\'t move, so attack it again.',
  'Find their king or queen with something behind it on the same line. Attack the big one, take what it leaves.',
  'Start with checks that leave the king one or two squares. Then ask which piece of yours covers those.',
  'Find your piece standing in front of your own bishop, rook or queen. Move it away with a check or a threat.',
  'Is their king stuck behind its own pawns? Then count who guards the back row, and remove or outnumber it.',
  'Find the piece doing the important guarding. Attack it or offer it something, so it has to leave.',
  'Don\'t reject a move because it loses a piece. If it forces the king out, look two moves further.',
  'Only look at forcing moves: check, capture, threat. Their replies are so few that three moves can be counted.',
  'Checks, captures, threats, in that order. If none works, try the same moves in the opposite order.',
];
const PER = 5, TIERS = ['I', 'II', 'III'];
let data;

export default {
  id: 'chess', name: 'Chess tactics', category: 'Strategy', color: '#7C9BFF',
  about: 'Real puzzles from rated games, grouped by tactic. Each chapter teaches one idea, from mate-in-1 to master tactics.',
  levels: [
    'Mate in 1', 'Free material', 'Forks', 'Pins', 'Skewers', 'Mate in 2', 'Discovered attacks',
    'Back-rank mates', 'Deflection', 'Sacrifices', 'Mate in 3', 'Master tactics',
  ].flatMap((name, i) => TIERS.map((t, tier) => ({ name: `${name} ${t}`, chapter: i, tier, desc: ['Find the checkmate', 'Spot the undefended piece', 'Attack two pieces at once', 'Freeze a piece in place', 'Attack through a piece', 'Two-move checkmates', 'Move one piece, unmask another', 'Exploit a trapped king', 'Lure defenders away', 'Give material to win more', 'Three-move checkmates', 'Rated 2000+'][i] + ` · ${['easier', 'medium', 'harder'][tier]} · ${PER} puzzles` })))
    .slice(6), dropped: 6, // hard only: Mate in 1 and Free material removed (app.js shifts saved stars)
  play(stage, lvl, api) {
    let alive = true;
    const tip = LOOK[this.levels[lvl].chapter];
    const dots = h('div', { class: 'dots' }), prompt = h('div', { class: 'prompt' }, 'Loading…');
    const board = h('div', { class: 'chess board' });
    const oppTag = h('div', { class: 'side' }), meTag = h('div', { class: 'side me' });
    const nextBtn = h('button', { class: 'btn', style: { visibility: 'hidden', maxWidth: '480px' } }, 'Next puzzle');
    stage.append(dots, oppTag, board, meTag, prompt, nextBtn);
    const s0 = rnd(2 ** 31); // taken now so the puzzle set doesn't depend on fetch timing
    (data ??= fetch('data/chess.json').then(r => r.json())).then(d => {
      // Puzzles are stored sorted by rating, so each tier takes the next third of its chapter.
      const { chapter, tier } = this.levels[lvl], ps = d[chapter].puzzles, k = ps.length / TIERS.length;
      seed(s0);
      if (alive) run(shuffle(ps.slice(tier * k, (tier + 1) * k)).slice(0, PER));
    });

    const run = list => {
      const res = [];
      const dotEls = list.map(() => h('i')); dots.append(...dotEls);
      let idx = 0;
      next();
      function next() {
        nextBtn.style.visibility = 'hidden';
        if (idx === list.length) {
          const ok = res.filter(Boolean).length;
          return api.finish({ stars: ok >= 5 ? 3 : ok === 4 ? 2 : ok === 3 ? 1 : 0, lines: [['Solved', `${ok}/${list.length}`]], hint: 'Solve at least 3 of 5.', coach: [LOOK[this.levels[lvl].chapter], 'Before you touch a piece, ask what their last move left undefended. The puzzle always starts there.'] });
        }
        dotEls[idx].className = 'cur';
        puzzle(list[idx], solvedOk => {
          res.push(solvedOk); dotEls[idx].className = solvedOk ? 'ok' : 'no'; idx++;
          if (solvedOk) api.timeout(next, 700); else { nextBtn.style.visibility = 'visible'; nextBtn.onclick = next; }
        });
      }
    };

    function puzzle([fen, moveStr], done) {
      const { b, turn } = parseFen(fen), moves = moveStr.split(' ');
      const youWhite = turn === 'b'; // first move belongs to the opponent
      let ply = 0, sel = -1, last = [];
      const squares = [...Array(64)].map((_, v) => {
        const i = youWhite ? v : 63 - v, r = Math.floor(i / 8), c = i % 8;
        const el = h('div', { class: 'sq ' + ((r + c) % 2 ? 'd' : 'l'), onpointerdown: () => tap(i) });
        if (v % 8 === 0) el.append(h('span', { class: 'co r' }, 8 - r));
        if (v >= 56) el.append(h('span', { class: 'co f' }, String.fromCharCode(97 + c)));
        return [i, el];
      });
      const at = Object.fromEntries(squares);
      board.replaceChildren(...squares.map(s => s[1]));
      const draw = () => {
        for (let i = 0; i < 64; i++) {
          const el = at[i], p = b[i];
          el.classList.toggle('last', last.includes(i)); el.classList.toggle('sel', i === sel);
          el.querySelector('.pc')?.remove();
          if (p) el.prepend(h('span', { class: 'pc ' + (p === p.toUpperCase() ? 'w' : 'b') + (mine(i) ? ' me' : '') }, GLYPH[p.toLowerCase()] + '︎'));
        }
      };
      const mine = i => b[i] && (b[i] === b[i].toUpperCase()) === youWhite;
      const opp = () => { last = applyMove(b, moves[ply++]); draw(); };
      const side = (el, white, who) => el.replaceChildren(h('i', { class: 'swatch ' + (white ? 'w' : 'b') }), `${who} · ${white ? 'White' : 'Black'}`);
      side(oppTag, !youWhite, 'Opponent'); side(meTag, youWhite, 'You');
      board.classList.toggle('me-b', !youWhite);
      prompt.textContent = 'Watch their move, then find the best reply';
      draw();
      let busy = true;
      api.timeout(() => { opp(); busy = false; prompt.textContent = 'Your move'; }, 600);

      function tap(i) {
        if (busy) return;
        if (mine(i)) { sel = i; return draw(); }
        if (sel < 0) return;
        const want = moves[ply], tried = sel;
        sel = -1;
        if (sq(want.slice(0, 2)) === tried && sq(want.slice(2, 4)) === i) {
          // shortcut: only the puzzle's line is accepted (Lichess puzzles have one best move, except rare alternative mates)
          last = applyMove(b, want); ply++; draw();
          fx(ply === moves.length ? 'great' : 'good');
          if (ply === moves.length) { busy = true; board.classList.add('flash-good'); prompt.textContent = 'Solved!'; api.timeout(() => { board.classList.remove('flash-good'); done(true); }, 300); }
          else { busy = true; api.timeout(() => { opp(); busy = false; }, 450); }
        } else {
          busy = true; draw(); fx('bad');
          board.classList.remove('flash-bad'); void board.offsetWidth; board.classList.add('flash-bad');
          prompt.textContent = 'Not this time. Here is the solution.';
          const show = () => {
            if (ply >= moves.length) { prompt.textContent = `How to spot it: ${tip}`; return done(false); }
            last = applyMove(b, moves[ply++]); draw(); api.timeout(show, 900);
          };
          api.timeout(show, 700);
        }
      }
    }
    return () => { alive = false; };
  },
};
