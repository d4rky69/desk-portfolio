import * as THREE from 'three';
import { SITE_INFO } from '../links.js';

/** Shared word-wrapping helper for crisp 2048px / 4096px CanvasTextures */
export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function makeHiResTexture(canvas, maxAnisotropy = 16) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// =========================================================================
// 1. NOTEBOOK (BLOG) — 4096px Open 2-Page Spread, High-Contrast Near-Black Ink
// =========================================================================
export const BLOG_POSTS = [
  {
    title: 'Flagship 3D Interactive Portfolio',
    date: 'JS · 3D',
    url: 'https://github.com/d4rky69/portfolio',
  },
  {
    title: '3SVK National Research Series S3',
    date: 'Python',
    url: 'https://github.com/d4rky69/3SVK-Research-Series-Season-3',
  },
  {
    title: 'Business Entity Resolution Pipeline',
    date: 'Python',
    url: 'https://github.com/d4rky69/business-entity-resolution',
  },
  {
    title: 'OmniGrab — Fast Media & Data Utility',
    date: 'Python',
    url: 'https://github.com/d4rky69/omnigrab',
  },
];

export function createNotebookTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 2800;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  let hoveredPostIdx = -1;

  const postHitboxes = BLOG_POSTS.map((post, i) => ({
    index: i,
    post,
    uMin: 0.54,
    uMax: 0.96,
    vMin: 0.22 + i * 0.175,
    vMax: 0.37 + i * 0.175,
  }));

  function draw() {
    // Crisp warm cream paper
    ctx.fillStyle = '#f6f0e2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Center spine crease shadow
    const crease = ctx.createLinearGradient(1920, 0, 2176, 0);
    crease.addColorStop(0, 'rgba(60, 42, 26, 0)');
    crease.addColorStop(0.5, 'rgba(48, 32, 18, 0.24)');
    crease.addColorStop(1, 'rgba(60, 42, 26, 0)');
    ctx.fillStyle = crease;
    ctx.fillRect(1920, 0, 256, canvas.height);

    // Subtle ruled lines
    ctx.strokeStyle = 'rgba(100, 128, 162, 0.22)';
    ctx.lineWidth = 4;
    for (let y = 420; y < 2620; y += 128) {
      ctx.beginPath();
      ctx.moveTo(160, y);
      ctx.lineTo(1910, y);
      ctx.moveTo(2190, y);
      ctx.lineTo(3930, y);
      ctx.stroke();
    }

    // Left page: bold dark ink header, intro & doodles
    ctx.fillStyle = '#110e0c';
    ctx.font = 'italic 700 116px Georgia, serif';
    ctx.fillText('field notes & sketches', 200, 340);

    ctx.fillStyle = '#1d1714';
    ctx.font = 'italic 500 84px Georgia, serif';
    drawWrappedText(
      ctx,
      'Late-night notes on distributed systems, graphics, and building quiet software that feels alive.',
      200,
      540,
      1640,
      128,
    );

    // Ink doodles on left page
    ctx.strokeStyle = '#241c17';
    ctx.lineWidth = 8;
    // Star doodle
    ctx.beginPath();
    ctx.moveTo(430, 1460);
    ctx.lineTo(470, 1580);
    ctx.lineTo(590, 1580);
    ctx.lineTo(490, 1655);
    ctx.lineTo(525, 1775);
    ctx.lineTo(430, 1700);
    ctx.lineTo(335, 1775);
    ctx.lineTo(370, 1655);
    ctx.lineTo(270, 1580);
    ctx.lineTo(390, 1580);
    ctx.closePath();
    ctx.stroke();

    // Mini terminal doodle
    ctx.strokeRect(840, 1420, 740, 440);
    ctx.beginPath();
    ctx.moveTo(840, 1525);
    ctx.lineTo(1580, 1525);
    ctx.stroke();
    ctx.fillStyle = '#110e0c';
    ctx.font = '700 68px "JetBrains Mono", monospace';
    ctx.fillText('$ make cozy', 900, 1665);
    ctx.fillText('> ok _', 900, 1775);

    ctx.font = 'italic 600 68px Georgia, serif';
    ctx.fillStyle = '#3d2e25';
    ctx.fillText('— click a post on the right page ->', 200, 2380);

    // Right page: Recent Blog Posts (high-contrast near-black ink)
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '700 108px "JetBrains Mono", monospace';
    ctx.fillText('RECENT POSTS', 2240, 340);

    BLOG_POSTS.forEach((post, i) => {
      const yTop = 620 + i * 490;
      const isHovered = hoveredPostIdx === i;

      if (isHovered) {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.18)';
        ctx.fillRect(2210, yTop - 92, 1720, 368);
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(2210, yTop - 92, 22, 368);
      }

      ctx.fillStyle = isHovered ? '#7c2d12' : '#4a382c';
      ctx.font = '700 66px "JetBrains Mono", monospace';
      ctx.fillText(`${post.date}  ·  0${i + 1}`, 2265, yTop);

      ctx.fillStyle = '#0c0a09';
      ctx.font = 'italic 700 92px Georgia, serif';
      drawWrappedText(ctx, post.title, 2265, yTop + 116, 1620, 108);
    });

    // Red bookmark ribbon
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(2020, 0);
    ctx.lineTo(2110, 0);
    ctx.lineTo(2110, 2560);
    ctx.lineTo(2065, 2460);
    ctx.lineTo(2020, 2560);
    ctx.closePath();
    ctx.fill();

    texture.needsUpdate = true;
  }

  draw();

  return {
    texture,
    hitTest(uv) {
      const yNorm = 1 - uv.y;
      for (const hb of postHitboxes) {
        if (uv.x >= hb.uMin && uv.x <= hb.uMax && yNorm >= hb.vMin && yNorm <= hb.vMax) {
          return hb;
        }
      }
      return null;
    },
    setHovered(idx) {
      if (idx !== hoveredPostIdx) {
        hoveredPostIdx = idx;
        draw();
      }
    },
  };
}

// =========================================================================
// 2. PHONE (CONTACT) — 2048px Crisp High-Contrast Smartphone UI
// =========================================================================
export const CONTACT_ROWS = [
  {
    label: 'Email',
    value: 'shrssahoo@gmail.com',
    icon: '@',
    url: 'mailto:shrssahoo@gmail.com',
  },
  {
    label: 'GitHub',
    value: 'github.com/d4rky69',
    icon: 'GH',
    url: 'https://github.com/d4rky69',
  },
  {
    label: 'LinkedIn',
    value: 'in/shreyas-sahoo',
    icon: 'in',
    url: 'https://www.linkedin.com/in/shreyas-sahoo-6a6089380/',
  },
  {
    label: 'LeetCode',
    value: 'leetcode.com/u/darkyy18',
    icon: 'LC',
    url: 'https://leetcode.com/u/darkyy18/',
  },
];

export function createPhoneTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  let unlocked = false;
  let hoveredRow = -1;

  const rowHitboxes = CONTACT_ROWS.map((row, i) => ({
    index: i,
    row,
    uMin: 0.08,
    uMax: 0.92,
    vMin: 0.43 + i * 0.12,
    vMax: 0.535 + i * 0.12,
  }));

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function draw() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#0a1426');
    bg.addColorStop(0.55, '#132240');
    bg.addColorStop(1, '#080e1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    ctx.fillStyle = '#f0f7ff';
    ctx.font = '700 40px "JetBrains Mono", monospace';
    ctx.fillText(`${hh}:${mm}`, 68, 88);
    ctx.fillText('5G · 94%', 750, 88);

    ctx.fillStyle = '#04060d';
    roundRect(352, 42, 320, 56, 28);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 192px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${hh}:${mm}`, 512, 365);

    const dateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    ctx.fillStyle = '#cde4ff';
    ctx.font = '600 48px "JetBrains Mono", monospace';
    ctx.fillText(dateStr, 512, 455);
    ctx.textAlign = 'left';

    if (!unlocked) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
      roundRect(76, 610, 872, 224, 42);
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.fillText('CONTACT · TAP TO UNLOCK', 124, 695);
      ctx.fillStyle = '#f4f9ff';
      ctx.font = '500 38px "JetBrains Mono", monospace';
      ctx.fillText('Email, GitHub & social links ready', 124, 770);
    } else {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.fillText('QUICK CONTACT', 86, 820);

      CONTACT_ROWS.forEach((row, i) => {
        const y = 885 + i * 244;
        const isHov = hoveredRow === i;
        ctx.fillStyle = isHov ? 'rgba(125, 211, 252, 0.28)' : 'rgba(255, 255, 255, 0.12)';
        roundRect(76, y, 872, 206, 38);
        ctx.fill();
        ctx.strokeStyle = isHov ? '#7dd3fc' : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.fillStyle = isHov ? '#38bdf8' : 'rgba(125, 211, 252, 0.25)';
        roundRect(114, y + 38, 128, 128, 28);
        ctx.fill();
        ctx.fillStyle = isHov ? '#061322' : '#ffffff';
        ctx.font = '700 52px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(row.icon, 178, y + 120);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 48px "JetBrains Mono", monospace';
        ctx.fillText(row.label, 278, y + 92);

        ctx.fillStyle = '#d4e8ff';
        ctx.font = '500 38px "JetBrains Mono", monospace';
        ctx.fillText(row.value, 278, y + 152);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = '700 46px "JetBrains Mono", monospace';
        ctx.fillText('->', 848, y + 118);
      });
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundRect(342, 1986, 340, 14, 7);
    ctx.fill();

    texture.needsUpdate = true;
  }

  draw();

  return {
    texture,
    setUnlocked(val) {
      if (val !== unlocked) {
        unlocked = val;
        if (!val) hoveredRow = -1;
        draw();
      }
    },
    hitTest(uv) {
      if (!unlocked) return null;
      const yNorm = 1 - uv.y;
      for (const hb of rowHitboxes) {
        if (uv.x >= hb.uMin && uv.x <= hb.uMax && yNorm >= hb.vMin && yNorm <= hb.vMax) {
          return hb;
        }
      }
      return null;
    },
    setHovered(idx) {
      if (idx !== hoveredRow) {
        hoveredRow = idx;
        draw();
      }
    },
    refreshClock: draw,
  };
}

// =========================================================================
// 3. FRAMED PHOTO (ABOUT) — 2048px Front Portrait + High-Contrast Back Bio
// =========================================================================
export function createFrameFrontTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  function drawPlaceholderPortrait(img = null) {
    ctx.fillStyle = '#f2eadb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const px = 140;
    const py = 140;
    const pw = 1320;
    const ph = 1410;

    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      const scale = Math.max(pw / img.width, ph / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      const sky = ctx.createLinearGradient(0, py, 0, py + ph);
      sky.addColorStop(0, '#182848');
      sky.addColorStop(0.6, '#394a6d');
      sky.addColorStop(1, '#d98b6c');
      ctx.fillStyle = sky;
      ctx.fillRect(px, py, pw, ph);

      ctx.fillStyle = '#fde6b2';
      ctx.beginPath();
      ctx.arc(px + 960, py + 350, 140, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#253554';
      ctx.beginPath();
      ctx.moveTo(px, py + 1090);
      ctx.lineTo(px + 370, py + 670);
      ctx.lineTo(px + 780, py + 970);
      ctx.lineTo(px + 1110, py + 720);
      ctx.lineTo(px + pw, py + 990);
      ctx.lineTo(px + pw, py + ph);
      ctx.lineTo(px, py + ph);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#141d30';
      ctx.beginPath();
      ctx.moveTo(px, py + 1230);
      ctx.lineTo(px + 320, py + 950);
      ctx.lineTo(px + 690, py + 1180);
      ctx.lineTo(px + 1020, py + 990);
      ctx.lineTo(px + pw, py + 1170);
      ctx.lineTo(px + pw, py + ph);
      ctx.lineTo(px, py + ph);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(40, 30, 22, 0.35)';
    ctx.lineWidth = 8;
    ctx.strokeRect(px, py, pw, ph);

    ctx.fillStyle = '#110e0c';
    ctx.font = 'italic 700 78px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SITE_INFO.fullName || SITE_INFO.handle, canvas.width / 2, 1720);

    ctx.fillStyle = '#3b2e26';
    ctx.font = '600 46px "JetBrains Mono", monospace';
    ctx.fillText('flip frame to read bio ->', canvas.width / 2, 1845);
    ctx.textAlign = 'left';

    texture.needsUpdate = true;
  }

  drawPlaceholderPortrait(null);

  const probe = new Image();
  probe.onload = () => drawPlaceholderPortrait(probe);
  probe.src = '/images/about.jpg';

  return { texture };
}

export function createFrameBackTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  ctx.fillStyle = '#2d221c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // High-contrast cream bio note card taped to the back panel
  ctx.fillStyle = '#f6f0e2';
  ctx.fillRect(140, 190, 1320, 1660);

  // Masking tape strips
  ctx.fillStyle = 'rgba(222, 200, 152, 0.85)';
  ctx.fillRect(190, 150, 250, 82);
  ctx.fillRect(1160, 150, 250, 82);

  ctx.fillStyle = '#7f1d1d';
  ctx.font = '700 72px "JetBrains Mono", monospace';
  ctx.fillText('ABOUT ME', 230, 385);

  ctx.fillStyle = '#0e0b0a';
  ctx.font = '600 62px "JetBrains Mono", monospace';
  let y = drawWrappedText(ctx, SITE_INFO.bio, 230, 520, 1140, 92);
  y += 56;
  ctx.font = '500 56px Georgia, serif';
  ctx.fillStyle = '#1c1613';
  drawWrappedText(ctx, SITE_INFO.aboutText, 230, y, 1140, 88);

  ctx.fillStyle = '#3d2e24';
  ctx.font = '600 46px "JetBrains Mono", monospace';
  ctx.fillText(`— ${SITE_INFO.domain}`, 230, 1715);

  texture.needsUpdate = true;
  return { texture };
}

// =========================================================================
// 4. BOOKSHELF (RESUME) — 4096px Open Book Pages with Pagination (page 1/2)
// =========================================================================
export const RESUME_SECTIONS = [
  {
    id: 'experience',
    title: 'EXPERIENCE',
    color: '#8f3f36',
    pages: [
      [
        'Growing Dev · Full-Stack & 3D Web',
        'Shreyas Sahoo (theshreyas.cv)',
        'Building interactive 3D web experiences, Python data tooling, and research archives.',
        '',
        '3SVK Research Series (Season 3)',
        'Maintained documentation, proceedings, and automation for the National Research & Innovation Challenge.',
      ],
    ],
  },
  {
    id: 'education',
    title: 'EDUCATION',
    color: '#325d6e',
    pages: [
      [
        'Computer Science & Engineering',
        'Focused on Software Systems, Python, Algorithms, and Interactive Web Graphics.',
        '',
        'Active problem solver on LeetCode (darkyy18) and open-source builder on GitHub (d4rky69).',
      ],
    ],
  },
  {
    id: 'skills',
    title: 'SKILLS',
    color: '#a87832',
    pages: [
      [
        'Languages',
        'Python, JavaScript, TypeScript, HTML/CSS',
        '',
        'Web & 3D Graphics',
        'Three.js, WebGL2, GSAP, Vite, React',
        '',
        'Data & Tooling',
        'Entity Resolution, Automation, Git & CLI',
      ],
    ],
  },
  {
    id: 'projects',
    title: 'PROJECTS',
    color: '#3e5e41',
    pages: [
      [
        '01 · portfolio (theshreyas.cv)',
        'Flagship interactive 3D cozy desk portfolio built with Three.js, GSAP & postprocessing.',
        '',
        '02 · 3SVK-Research-Series-S3',
        'Official research archive and proceedings for the National Research & Innovation Challenge.',
      ],
      [
        '03 · business-entity-resolution',
        'Python pipeline for matching and resolving noisy business entity records.',
        '',
        '04 · omnigrab',
        'Python utility for fast media and data retrieval.',
      ],
    ],
  },
];

export function createBookSpineTexture(title, bgColor, maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 2048);

  ctx.fillStyle = 'rgba(248, 220, 156, 0.85)';
  ctx.fillRect(32, 160, 448, 24);
  ctx.fillRect(32, 1840, 448, 24);

  ctx.save();
  ctx.translate(256, 1024);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fff9eb';
  ctx.font = '700 132px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 0, 0);
  ctx.restore();

  texture.needsUpdate = true;
  return texture;
}

export function createResumePagesTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 2800;
  const ctx = canvas.getContext('2d');
  const texture = makeHiResTexture(canvas, maxAnisotropy);

  let currentSection = RESUME_SECTIONS[0];
  let currentPageIdx = 0;

  function draw() {
    const section = currentSection;
    const totalPages = section.pages.length;
    const pageLines = section.pages[currentPageIdx] || [];

    // High-contrast cream paper
    ctx.fillStyle = '#f7f1e3';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Center spine crease
    const fold = ctx.createLinearGradient(1920, 0, 2176, 0);
    fold.addColorStop(0, 'rgba(60,40,25,0)');
    fold.addColorStop(0.5, 'rgba(50,34,20,0.28)');
    fold.addColorStop(1, 'rgba(60,40,25,0)');
    ctx.fillStyle = fold;
    ctx.fillRect(1920, 0, 256, canvas.height);

    // Subtle page borders
    ctx.strokeStyle = 'rgba(80, 62, 46, 0.18)';
    ctx.lineWidth = 6;
    ctx.strokeRect(120, 120, 1780, 2560);
    ctx.strokeRect(2196, 120, 1780, 2560);

    // Left page: big section chapter title + metadata + page counter
    ctx.fillStyle = section.color;
    ctx.fillRect(240, 340, 340, 28);

    ctx.fillStyle = '#0e0b0a';
    ctx.font = '700 176px "JetBrains Mono", monospace';
    ctx.fillText(section.title, 240, 620);

    ctx.fillStyle = '#332820';
    ctx.font = '600 76px "JetBrains Mono", monospace';
    ctx.fillText(`RESUME · ${SITE_INFO.handle}`, 240, 810);

    ctx.fillStyle = '#4a3a2f';
    ctx.font = '600 66px "JetBrains Mono", monospace';
    ctx.fillText(`page ${currentPageIdx + 1}/${totalPages}`, 240, 2360);
    ctx.fillText('click another spine or back', 240, 2480);

    // Right page: crisp near-black ink, auto-fitted within page bounds
    ctx.fillStyle = '#0e0b0a';
    ctx.font = '600 84px "JetBrains Mono", monospace';
    let y = 420;
    const maxY = 2480;
    for (const line of pageLines) {
      if (y > maxY) break;
      if (!line) {
        y += 72;
        continue;
      }
      y = drawWrappedText(ctx, line, 2310, y, 1560, 118);
      y += 28;
    }

    texture.needsUpdate = true;
  }

  draw();

  return {
    texture,
    renderSection(section, pageIdx = 0) {
      currentSection = section;
      currentPageIdx = Math.max(0, Math.min(section.pages.length - 1, pageIdx));
      draw();
      return { page: currentPageIdx + 1, total: currentSection.pages.length };
    },
    nextPage() {
      if (currentSection.pages.length <= 1) return { page: 1, total: 1 };
      currentPageIdx = (currentPageIdx + 1) % currentSection.pages.length;
      draw();
      return { page: currentPageIdx + 1, total: currentSection.pages.length };
    },
    getPageInfo() {
      return { page: currentPageIdx + 1, total: currentSection.pages.length };
    },
  };
}
