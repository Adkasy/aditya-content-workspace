const palettes = [
  ["#f9d467", "#80632b"],
  ["#d3bfeb", "#62487f"],
  ["#b7d9c9", "#3e7665"],
  ["#f2bc9f", "#9a5c42"],
];

function rounded(ctx, x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function cover(ctx, element, index) {
  const [background, ink] = palettes[index % palettes.length];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 10, 170, 80, 8);
  ctx.clip();
  ctx.fillStyle = background;
  ctx.fillRect(10, 10, 170, 80);
  const image = element.querySelector("img.cover");
  if (image?.complete && image.naturalWidth) {
    const scale = Math.max(170 / image.naturalWidth, 80 / image.naturalHeight);
    ctx.drawImage(
      image,
      10 + (170 - image.naturalWidth * scale) / 2,
      10 + (80 - image.naturalHeight * scale) / 2,
      image.naturalWidth * scale,
      image.naturalHeight * scale,
    );
  } else {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(158, 25, 45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.font = "24px Segoe UI Symbol, sans-serif";
    ctx.fillText(["✦", "✧", "✳", "✦"][index % 4], 82, 57);
  }
  ctx.restore();
}

// A compact card image keeps the full card visible while dragging, including
// contents that only have the generated placeholder cover.
export function contentDragPreview(element, content, coverIndex = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 190;
  canvas.height = 222;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 190, 222);
  rounded(ctx, 1, 1, 188, 220, 12, "#fffdfa");
  ctx.strokeStyle = "#bfa4d1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(1, 1, 188, 220, 12);
  ctx.stroke();
  cover(ctx, element, coverIndex);
  rounded(ctx, 10, 99, 170, 24, 6, "#ffead9");
  ctx.fillStyle = "#9c5b34";
  ctx.font = "600 10px Segoe UI, sans-serif";
  ctx.fillText(content.code, 18, 115, 154);
  ctx.fillStyle = "#29251f";
  ctx.font = "600 13px Segoe UI, sans-serif";
  const words = content.title.split(/\s+/);
  let line = "";
  let next = "";
  for (const word of words) {
    const candidate = `${line} ${word}`.trim();
    if (ctx.measureText(candidate).width > 165 && line) {
      next = `${next} ${word}`.trim();
    } else if (next) {
      next = `${next} ${word}`.trim();
    } else {
      line = candidate;
    }
  }
  ctx.fillText(line, 12, 145, 166);
  if (next) ctx.fillText(next, 12, 162, 166);
  ctx.fillStyle = "#827665";
  ctx.font = "10px Segoe UI, sans-serif";
  ctx.fillText(`${content.releaseTime || "19:00"} WIB`, 12, 181);
  rounded(ctx, 10, 192, 170, 20, 6, "#f0e8f6");
  ctx.fillStyle = "#6d4c8d";
  ctx.font = "600 10px Segoe UI, sans-serif";
  ctx.fillText(content.status, 18, 206, 152);
  return canvas;
}
