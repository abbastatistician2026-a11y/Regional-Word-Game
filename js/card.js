// Draws the shareable achievement card (1080 x 1350, a good size for WhatsApp and Instagram).
const W = 1080;
const H = 1350;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, size, weight = 800) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${FONT}`;
    s -= 4;
  } while (ctx.measureText(text).width > maxWidth && s > 28);
}

/**
 * data: { name, current, best, freezes, games: [{ name, streak, level }], badges: [n], language, date, site }
 */
export function drawCard(canvas, data) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Background
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, '#1d1145');
  bg.addColorStop(0.55, '#5b1640');
  bg.addColorStop(1, '#c2410c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Faint letter tiles in the background
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  for (let y = 40; y < H; y += 150) {
    for (let x = (y / 150) % 2 ? 40 : 115; x < W; x += 150) {
      rr(ctx, x, y, 100, 100, 16);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Header: coloured tiles + app name
  const tiles = ['#ffffff', '#ffd166', '#ffffff', '#7bd389'];
  tiles.forEach((c, k) => {
    ctx.fillStyle = c;
    rr(ctx, W / 2 - 130 + k * 66, 70, 56, 56, 10);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `700 38px ${FONT}`;
  ctx.fillText('W O R D   G A M E S   I N D I A', W / 2, 185);

  // Name
  const name = (data.name || '').trim();
  ctx.fillStyle = '#ffffff';
  fitText(ctx, name || 'My streak', W - 140, 92);
  ctx.fillText(name || 'My streak', W / 2, 320);
  ctx.font = `500 40px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(name ? 'is on a' : 'I am on a', W / 2, 385);

  // Big streak number
  ctx.font = `150px ${FONT}`;
  ctx.fillText('🔥', W / 2, 560);
  ctx.fillStyle = '#ffffff';
  fitText(ctx, String(data.current), W - 200, 230, 900);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 24;
  ctx.fillText(String(data.current), W / 2, 760);
  ctx.shadowBlur = 0;
  ctx.font = `800 54px ${FONT}`;
  ctx.fillStyle = '#ffd59e';
  ctx.fillText('DAY STREAK', W / 2, 835);

  // Best + freezes
  ctx.font = `600 38px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const freezes = data.freezes ? '🧊'.repeat(data.freezes) : '0';
  ctx.fillText(`Best: ${data.best} days   ·   Freezes: ${freezes}`, W / 2, 905);

  // Game panel
  const px = 80;
  const py = 950;
  const pw = W - 160;
  const ph = 230;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, px, py, pw, ph, 28);
  ctx.fill();
  const colW = pw / data.games.length;
  data.games.forEach((g, k) => {
    const cx = px + colW * k + colW / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(g.name, cx, py + 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(`🔥 ${g.streak}`, cx, py + 130);
    ctx.fillStyle = '#ffd59e';
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(`Level ${g.level}`, cx, py + 185);
  });

  // Badges
  ctx.font = `600 32px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const badges = data.badges && data.badges.length
    ? `🏆 Streak badges: ${[...data.badges].sort((a, b) => a - b).join(' · ')}`
    : `Playing in ${data.language}`;
  ctx.fillText(badges, W / 2, 1240);

  // Footer
  ctx.font = `500 28px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(`${data.date}  ·  Play free: ${data.site}  ·  by StatsTech`, W / 2, 1300);
  return canvas;
}

export function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
