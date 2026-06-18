export function drawActivityChart(canvas, values, labels = []) {
  if (!canvas) return;
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(280, rect.width || 320);
  const height = Math.max(150, rect.height || 170);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  const css = getComputedStyle(document.documentElement);
  const green = css.getPropertyValue('--green').trim() || '#58BA7F';
  const muted = css.getPropertyValue('--muted').trim() || '#727272';
  const panel = css.getPropertyValue('--panel-raised').trim() || '#171717';
  const max = Math.max(1, ...values);
  const padding = { top: 20, right: 10, bottom: 30, left: 10 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const gap = 8;
  const barW = Math.max(8, (chartW - gap * (values.length - 1)) / values.length);
  ctx.font = '11px Arial, sans-serif';
  ctx.textAlign = 'center';
  values.forEach((value, index) => {
    const x = padding.left + index * (barW + gap);
    const barH = value ? Math.max(7, (value / max) * chartH) : 4;
    const y = padding.top + chartH - barH;
    ctx.fillStyle = value ? green : panel;
    ctx.beginPath();
    const radius = Math.min(5, barW / 2);
    ctx.roundRect(x, y, barW, barH, radius);
    ctx.fill();
    ctx.fillStyle = muted;
    ctx.fillText(labels[index] || '', x + barW / 2, height - 8);
  });
}
