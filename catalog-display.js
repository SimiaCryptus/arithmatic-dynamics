/**
 * games/arithmatic-dynamics/catalog-display.js
 * Custom 3D catalog backdrop for Arithmetic Dynamics:
 * Floating glowing math expression tokens (+, −, ×, ÷, 10, 20, 42)
 * orbiting with golden round-number pulse halos.
 */

function makeTokenSprite(THREE, text, bgHex, borderHex, textHex) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 112;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = bgHex;
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, 144, 96, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textHex;
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false })
  );
}

export function createCatalogDisplay({ THREE, group, accentColor }) {
  const accentHex = `#${accentColor.getHexString()}`;
  const tokens = [
    { label: '20', round: true },
    { label: '+', op: true },
    { label: '3', round: false },
    { label: '=', op: true },
    { label: '42', round: true },
    { label: '×', op: true },
    { label: '10', round: true },
    { label: '−', op: true },
    { label: '5', round: false },
    { label: '÷', op: true },
    { label: '100', round: true },
    { label: '7', round: false },
    { label: '16', round: false },
    { label: '4', round: false },
    { label: '+', op: true },
    { label: '30', round: true },
    { label: '×', op: true },
    { label: '2', round: false },
  ];

  const sprites = [];
  tokens.forEach((tok, i) => {
    const bg = tok.round ? 'rgba(255, 209, 102, 0.24)' : 'rgba(18, 22, 42, 0.82)';
    const border = tok.round ? '#ffd166' : tok.op ? accentHex : '#7c8db5';
    const fg = tok.round ? '#ffd166' : '#eef4ff';
    const sp = makeTokenSprite(THREE, tok.label, bg, border, fg);

    const angle = (i / tokens.length) * Math.PI * 2;
    const rx = 6.2 + (i % 3) * 1.9;
    const y = 1.6 + ((i * 1.1) % 5.2);
    const z = -4.2 - (i % 4) * 1.4;
    sp.position.set(Math.cos(angle) * rx, y, z);
    const s = tok.round ? 1.45 : 1.15;
    sp.scale.set(s * 1.35, s * 0.95, 1);
    sp.userData = {
      angle,
      rx,
      baseY: y,
      z,
      speed: 0.16 + (i % 3) * 0.06,
      bobPhase: i * 0.7,
      baseScale: s,
      round: tok.round,
    };
    group.add(sp);
    sprites.push(sp);
  });

  return {
    update(dt, t) {
      for (const sp of sprites) {
        const u = sp.userData;
        const a = u.angle + t * u.speed;
        sp.position.x = Math.cos(a) * u.rx;
        sp.position.y = u.baseY + Math.sin(t * 1.4 + u.bobPhase) * 0.35;
        if (u.round) {
          const pulse = u.baseScale * (1 + Math.sin(t * 2.8 + u.bobPhase) * 0.08);
          sp.scale.set(pulse * 1.35, pulse * 0.95, 1);
        }
      }
    },
  };
}
