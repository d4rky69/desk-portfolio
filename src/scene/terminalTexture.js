import * as THREE from 'three';

/**
 * Renders a crisp glowing terminal onto a CanvasTexture for the monitor screen.
 * Supports typing animation + blinking cursor (animated in Stage 4, lit immediately in Stage 1).
 */
export function createTerminalTexture(bioText) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 304;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const scriptLines = [
    { text: '$ whoami', color: '#7dd3fc' },
    { text: bioText, color: '#e2f1ff' },
    { text: '', color: '#e2f1ff' },
    { text: '$ ls ~/desk', color: '#7dd3fc' },
    { text: 'projects/  blog/  contact/', color: '#93c5fd' },
    { text: 'about/     resume/', color: '#93c5fd' },
    { text: '', color: '#e2f1ff' },
    { text: '$ status --cozy', color: '#7dd3fc' },
    { text: 'ready · click any object ->', color: '#fde68a' },
  ];

  // Total characters for typing loop
  const fullChars = scriptLines.reduce((sum, l) => sum + l.text.length + 1, 0);

  let revealedChars = fullChars; // Start fully lit for Stage 1
  let cursorVisible = true;

  function draw() {
    // Deep blue-black terminal backdrop with subtle radial CRT glow
    const bg = ctx.createRadialGradient(256, 152, 24, 256, 152, 290);
    bg.addColorStop(0, '#0f2740');
    bg.addColorStop(1, '#071320');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle top terminal bar
    ctx.fillStyle = 'rgba(125, 211, 252, 0.12)';
    ctx.fillRect(0, 0, canvas.width, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('shreyas@theshreyas.cv:~', 16, 19);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 28; y < canvas.height; y += 4) {
      ctx.fillRect(0, y, canvas.width, 1);
    }

    // Draw lines up to revealedChars
    ctx.font = '500 16px "JetBrains Mono", monospace';
    let remaining = Math.floor(revealedChars);
    let cursorX = 20;
    let cursorY = 58;

    for (let i = 0; i < scriptLines.length; i++) {
      const line = scriptLines[i];
      const y = 58 + i * 26;
      if (remaining <= 0) break;

      const slice = line.text.slice(0, remaining);
      ctx.fillStyle = line.color;
      ctx.fillText(slice, 20, y);

      cursorX = 20 + ctx.measureText(slice).width + 4;
      cursorY = y;
      remaining -= line.text.length + 1;
    }

    // Blinking block cursor
    if (cursorVisible) {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(cursorX, cursorY - 14, 10, 17);
    }

    texture.needsUpdate = true;
  }

  draw();

  return {
    texture,
    setState(chars, showCursor) {
      const nextChars = Math.min(fullChars, Math.max(0, chars));
      if (Math.floor(nextChars) !== Math.floor(revealedChars) || showCursor !== cursorVisible) {
        revealedChars = nextChars;
        cursorVisible = showCursor;
        draw();
      }
    },
    fullChars,
  };
}
