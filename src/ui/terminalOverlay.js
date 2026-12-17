import * as THREE from 'three';
import { DESK_LINKS, LINK_BY_SLUG, SITE_INFO } from '../links.js';

const COMMANDS = [
  'help',
  'ls',
  'cd',
  'open',
  'about',
  'links',
  'theme',
  'clear',
  'sudo',
  'exit',
];

const THEMES = ['cyan', 'amber', 'emerald', 'violet'];

/**
 * Projects the 3D monitor screen's four corners to 2D viewport coordinates
 * and mounts a real interactive terminal interface inside that exact rectangle.
 */
export function createTerminalOverlay({ monitor, camera, reducedMotion, onExit }) {
  const overlay = document.getElementById('terminal-overlay');
  const outputEl = document.getElementById('term-output');
  const inputEl = document.getElementById('term-input');
  const promptEl = document.getElementById('term-prompt');
  const formEl = document.getElementById('term-form');

  let visible = false;
  let booted = false;
  let bootTimers = [];
  let themeIdx = 0;
  let cwd = '~/desk';
  const history = [];
  let historyIdx = -1;

  const screenW = 1.42;
  const screenH = 0.84;

  function clearBootTimers() {
    for (const t of bootTimers) window.clearTimeout(t);
    bootTimers = [];
  }

  function scrollToBottom() {
    if (outputEl) outputEl.scrollTop = outputEl.scrollHeight;
  }

  function appendLine(text, className = 'term-line') {
    const div = document.createElement('div');
    div.className = className;
    div.textContent = text;
    outputEl.appendChild(div);
    scrollToBottom();
    return div;
  }

  function appendLinkRow() {
    const row = document.createElement('div');
    row.className = 'term-links-row';
    for (const item of DESK_LINKS) {
      const a = document.createElement('a');
      a.className = 'term-entry-link';
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `${item.slug}/`;
      a.title = `${item.name} — ${item.description}`;
      a.addEventListener('click', () => {
        appendLine(`$ open ${item.slug}`, 'term-cmd');
        appendLine(`opening ${item.name} (${item.url})...`, 'term-muted');
      });
      row.appendChild(a);
    }
    outputEl.appendChild(row);
    scrollToBottom();
  }

  function runBootSequence() {
    clearBootTimers();
    outputEl.innerHTML = '';

    if (reducedMotion) {
      appendLine('$ whoami', 'term-cmd');
      appendLine(SITE_INFO.bio, 'term-line');
      appendLine('$ ls ~/desk', 'term-cmd');
      appendLinkRow();
      appendLine('type "help" or click any entry above.', 'term-muted');
      booted = true;
      return;
    }

    const steps = [
      { delay: 80, fn: () => appendLine('$ whoami', 'term-cmd') },
      { delay: 320, fn: () => appendLine(SITE_INFO.bio, 'term-line') },
      { delay: 620, fn: () => appendLine('$ ls ~/desk', 'term-cmd') },
      { delay: 860, fn: () => appendLinkRow() },
      {
        delay: 1080,
        fn: () => {
          appendLine('type "help" or click any entry above.', 'term-muted');
          booted = true;
        },
      },
    ];

    for (const step of steps) {
      bootTimers.push(window.setTimeout(step.fn, step.delay));
    }
  }

  function handleCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;

    history.push(trimmed);
    historyIdx = history.length;

    appendLine(`${promptEl.textContent} ${trimmed}`, 'term-cmd');

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = (parts[1] || '').toLowerCase().replace(/\/$/, '');

    switch (cmd) {
      case 'help':
        appendLine('available commands:', 'term-accent');
        appendLine('  ls           list desk entries', 'term-line');
        appendLine('  cd <name>    inspect an entry', 'term-line');
        appendLine('  open <name>  open link in a new tab', 'term-line');
        appendLine('  about        short bio', 'term-line');
        appendLine('  links        show all clickable URLs', 'term-line');
        appendLine('  theme        cycle terminal accent color', 'term-line');
        appendLine('  clear        clear screen', 'term-line');
        appendLine('  sudo         try it', 'term-line');
        appendLine('  exit         return to desk overview', 'term-line');
        break;

      case 'ls':
        appendLinkRow();
        break;

      case 'cd': {
        if (!arg || arg === '~' || arg === '..' || arg === '~/desk') {
          cwd = '~/desk';
          promptEl.textContent = `${cwd} $`;
          appendLine('back in ~/desk', 'term-muted');
          break;
        }
        const entry = LINK_BY_SLUG[arg];
        if (!entry) {
          appendLine(`cd: no such directory: ${arg}`, 'term-err');
          break;
        }
        cwd = `~/desk/${entry.slug}`;
        promptEl.textContent = `${cwd} $`;
        appendLine(`${entry.name} — ${entry.description}`, 'term-line');
        const linkLine = document.createElement('div');
        linkLine.className = 'term-line';
        const a = document.createElement('a');
        a.className = 'term-entry-link';
        a.href = entry.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = `open ${entry.name.toLowerCase()} ->`;
        linkLine.appendChild(a);
        outputEl.appendChild(linkLine);
        scrollToBottom();
        break;
      }

      case 'open': {
        const resolvedSlug = arg === 'portfolio' ? 'projects' : arg;
        const entry = LINK_BY_SLUG[resolvedSlug];
        if (!entry) {
          appendLine(
            `open: unknown target "${arg || ''}". try: ${DESK_LINKS.map((l) => l.slug).join(', ')}, portfolio`,
            'term-err',
          );
          break;
        }
        appendLine(`opening ${entry.name} (${entry.url})...`, 'term-accent');
        window.open(entry.url, '_blank', 'noopener,noreferrer');
        break;
      }

      case 'about':
        appendLine(SITE_INFO.bio, 'term-accent');
        appendLine(SITE_INFO.aboutText, 'term-line');
        break;

      case 'links':
        for (const item of DESK_LINKS) {
          const line = document.createElement('div');
          line.className = 'term-line';
          const a = document.createElement('a');
          a.className = 'term-entry-link';
          a.href = item.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = `${item.slug.padEnd(10, ' ')} -> ${item.url}`;
          line.appendChild(a);
          outputEl.appendChild(line);
        }
        scrollToBottom();
        break;

      case 'theme':
        themeIdx = (themeIdx + 1) % THEMES.length;
        overlay.dataset.theme = THEMES[themeIdx];
        appendLine(`terminal theme switched to "${THEMES[themeIdx]}"`, 'term-accent');
        break;

      case 'clear':
        outputEl.innerHTML = '';
        break;

      case 'sudo':
        appendLine(
          'nice try. this desk is strictly non-root. have some coffee instead.',
          'term-accent',
        );
        break;

      case 'exit':
      case 'quit':
        onExit?.();
        break;

      default:
        appendLine(
          `command not found: ${cmd}. type "help" for available commands.`,
          'term-err',
        );
        break;
    }
  }

  // Form submission
  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = '';
    handleCommand(val);
  });

  // Tab-completion + Up/Down history
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const val = inputEl.value;
      const parts = val.split(/\s+/);
      if (parts.length <= 1) {
        const prefix = parts[0].toLowerCase();
        const match = COMMANDS.find((c) => c.startsWith(prefix));
        if (match) inputEl.value = match + (match === 'cd' || match === 'open' ? ' ' : '');
      } else {
        const prefix = parts[1].toLowerCase();
        const match = DESK_LINKS.find((l) => l.slug.startsWith(prefix));
        if (match) inputEl.value = `${parts[0]} ${match.slug}`;
      }
    } else if (e.key === 'ArrowUp') {
      if (history.length === 0) return;
      e.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      inputEl.value = history[historyIdx] || '';
    } else if (e.key === 'ArrowDown') {
      if (history.length === 0) return;
      e.preventDefault();
      historyIdx = Math.min(history.length, historyIdx + 1);
      inputEl.value = history[historyIdx] || '';
    }
  });

  // Clicking anywhere inside the terminal focuses the command input
  overlay?.addEventListener('click', (e) => {
    if (e.target.tagName !== 'A' && e.target.tagName !== 'BUTTON') {
      inputEl?.focus();
    }
  });

  /** Project the 4 corners of the 3D monitor screen plane into 2D screen px */
  function syncProjection() {
    if (!overlay) return;

    // On narrow mobile screens, use a clean fullscreen readable overlay
    if (window.innerWidth <= 680) {
      overlay.classList.add('is-mobile-full');
      overlay.style.left = '';
      overlay.style.top = '';
      overlay.style.width = '';
      overlay.style.height = '';
      return;
    }

    overlay.classList.remove('is-mobile-full');
    monitor.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const screenMesh = monitor.getObjectByName('monitor-screen');
    if (!screenMesh) return;

    const corners = [
      new THREE.Vector3(-screenW / 2, screenH / 2, 0),
      new THREE.Vector3(screenW / 2, screenH / 2, 0),
      new THREE.Vector3(screenW / 2, -screenH / 2, 0),
      new THREE.Vector3(-screenW / 2, -screenH / 2, 0),
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of corners) {
      c.applyMatrix4(screenMesh.matrixWorld);
      c.project(camera);
      const px = (c.x * 0.5 + 0.5) * window.innerWidth;
      const py = (-c.y * 0.5 + 0.5) * window.innerHeight;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    const w = Math.max(240, maxX - minX);
    const h = Math.max(160, maxY - minY);
    overlay.style.left = `${Math.round(minX)}px`;
    overlay.style.top = `${Math.round(minY)}px`;
    overlay.style.width = `${Math.round(w)}px`;
    overlay.style.height = `${Math.round(h)}px`;
  }

  function show() {
    if (!overlay) return;
    visible = true;
    syncProjection();
    overlay.classList.remove('is-hidden');
    if (!booted) {
      runBootSequence();
    }
    window.setTimeout(() => inputEl?.focus(), 80);
  }

  function hide() {
    if (!overlay) return;
    visible = false;
    overlay.classList.add('is-hidden');
    inputEl?.blur();
  }

  return {
    show,
    hide,
    syncProjection,
    isVisible: () => visible,
  };
}
