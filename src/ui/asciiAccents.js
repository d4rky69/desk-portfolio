/**
 * Compact 5x5 pixel-font bitmap so any handle in SITE_CONFIG renders
 * cleanly as a shimmering ASCII title (+ o * = .).
 */
const FONT_5X5 = {
  A: ['01110', '10001', '11111', '10001', '10001'],
  B: ['11110', '10001', '11110', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '11110', '10000', '11111'],
  F: ['11111', '10000', '11110', '10000', '10000'],
  G: ['01111', '10000', '10111', '10001', '01110'],
  H: ['10001', '10001', '11111', '10001', '10001'],
  I: ['111', '010', '010', '010', '111'],
  J: ['00111', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '11100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '11110', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10011', '01111'],
  R: ['11110', '10001', '11110', '10010', '10001'],
  S: ['01111', '10000', '01110', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10101', '11011', '10001'],
  X: ['10001', '01010', '00100', '01010', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100'],
  Z: ['11111', '00010', '00100', '01000', '11111'],
  '-': ['000', '000', '111', '000', '000'],
  ' ': ['00', '00', '00', '00', '00'],
};

const SHIMMER_CHARS = ['+', 'o', '*', '=', '.'];

function buildTitleGrid(text) {
  const upper = text.toUpperCase();
  const rows = ['', '', '', '', ''];
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = FONT_5X5[ch] || FONT_5X5[' '];
    for (let r = 0; r < 5; r++) {
      rows[r] += glyph[r] + (i < upper.length - 1 ? '0' : '');
    }
  }
  return rows;
}

export function initAsciiAccents({ handle, domain, reducedMotion }) {
  const titleEl = document.getElementById('ascii-title');
  const domainEl = document.getElementById('ascii-domain');
  const starsEl = document.getElementById('ascii-stars');

  if (domainEl) {
    domainEl.textContent = `(${domain})`;
  }

  // 1. Shimmering ASCII Title (+ o * = .)
  const grid = buildTitleGrid(handle);
  let lastTick = -1;

  function renderTitle(tick) {
    if (!titleEl) return;
    let out = '';
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '1') {
          const seed = (r * 31 + c * 17 + tick) % 29;
          const idx =
            seed % 7 === 0
              ? (r + c + tick) % SHIMMER_CHARS.length
              : (r * 3 + c) % SHIMMER_CHARS.length;
          out += SHIMMER_CHARS[idx];
        } else {
          out += ' ';
        }
      }
      if (r < grid.length - 1) out += '\n';
    }
    titleEl.textContent = out;
  }

  renderTitle(0);

  // 2. Faint Floating ASCII Stars & Dust in outer dark corners
  if (starsEl) {
    starsEl.innerHTML = '';
    const glyphs = ['+', '*', '.', '·'];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'ascii-star';
      span.textContent = glyphs[i % glyphs.length];
      // Concentrate mostly in upper sky & outer edges so center desk stays clean
      const left = ((i * 37 + 11) % 94) + 3;
      const top = i < 16 ? ((i * 19 + 4) % 34) + 3 : ((i * 29 + 17) % 86) + 6;
      span.style.left = `${left}%`;
      span.style.top = `${top}%`;
      span.style.animationDelay = `${(i * 0.45).toFixed(2)}s`;
      span.style.animationDuration = `${(3.2 + (i % 4) * 1.1).toFixed(1)}s`;
      starsEl.appendChild(span);
    }
  }

  return {
    update(elapsed) {
      if (reducedMotion) return;
      const tick = Math.floor(elapsed * 2.2);
      if (tick !== lastTick) {
        lastTick = tick;
        renderTitle(tick);
      }
    },
  };
}
