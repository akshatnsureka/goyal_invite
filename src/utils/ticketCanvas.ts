import { ARTWORK, EVENT } from "../config/event";

export interface TicketPayload {
  guestName: string;
  guestsCount: string;
  ticketId: string;
  note?: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * Generates a crisp archival PNG entry ticket matching the invitation's
 * parchment, wine burgundy, and burnished gold design language.
 */
export async function downloadTicketPng(ticket: TicketPayload): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1080;
  const H = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep royal wine studio backdrop
  const bg = ctx.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H / 2, H * 0.72);
  bg.addColorStop(0, "#631429");
  bg.addColorStop(0.55, "#340813");
  bg.addColorStop(1, "#120307");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle gold outer glow framing card
  const cx = 90;
  const cy = 96;
  const cw = W - 180;
  const ch = H - 192;
  const splitY = 930;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;

  // Draw notched ticket silhouette
  const r = 34;
  const notch = 28;
  ctx.beginPath();
  ctx.moveTo(cx + r, cy);
  ctx.arcTo(cx + cw, cy, cx + cw, cy + ch, r);
  ctx.lineTo(cx + cw, splitY - notch);
  ctx.arc(cx + cw, splitY, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.arcTo(cx + cw, cy + ch, cx, cy + ch, r);
  ctx.arcTo(cx, cy + ch, cx, cy, r);
  ctx.lineTo(cx, splitY + notch);
  ctx.arc(cx, splitY, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.arcTo(cx, cy, cx + cw, cy, r);
  ctx.closePath();

  // Warm archival cotton parchment gradient
  const paper = ctx.createLinearGradient(cx, cy, cx, cy + ch);
  paper.addColorStop(0, "#f2e7d2");
  paper.addColorStop(0.5, "#eadfca");
  paper.addColorStop(1, "#e2d4b8");
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.restore();

  // Subtle cotton paper speckles
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(110,79,18,0.035)";
  for (let i = 0; i < 650; i++) {
    const px = cx + Math.random() * cw;
    const py = cy + Math.random() * ch;
    const s = Math.random() * 2 + 0.6;
    ctx.fillRect(px, py, s, s);
  }
  ctx.restore();

  // Delicate double gold hairline border
  ctx.strokeStyle = "rgba(184,150,79,0.75)";
  ctx.lineWidth = 3;
  roundRectPath(ctx, cx + 26, cy + 26, cw - 52, ch - 52, 20);
  ctx.stroke();

  ctx.strokeStyle = "rgba(184,150,79,0.38)";
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, cx + 38, cy + 38, cw - 76, ch - 76, 14);
  ctx.stroke();

  // Royal lotus mandala crest blended onto parchment
  const crest = await loadImage(ARTWORK.crest);
  if (crest) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const crestSize = 230;
    ctx.drawImage(crest, W / 2 - crestSize / 2, cy + 72, crestSize, crestSize);
    ctx.restore();
  }

  // Header kicker
  ctx.textAlign = "center";
  ctx.fillStyle = "#6e4f12";
  ctx.font = '500 22px "DM Sans", sans-serif';
  ctx.fillText("ENTRY TICKET  ·  NEW YEAR’S EVE", W / 2, cy + 358);

  // Main Display Brand
  ctx.fillStyle = "#2a0710";
  ctx.font = '400 84px "Rozha One", Georgia, serif';
  ctx.fillText("PADHARO SA", W / 2, cy + 455);

  // Divider accent
  ctx.strokeStyle = "rgba(184,150,79,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, cy + 492);
  ctx.lineTo(W / 2 + 140, cy + 492);
  ctx.stroke();

  // Admitted Guest Family Name
  ctx.fillStyle = "#6e4f12";
  ctx.font = '500 21px "DM Sans", sans-serif';
  ctx.fillText("RESERVED FOR", W / 2, cy + 548);

  ctx.fillStyle = "#4a0c1c";
  ctx.font = '600 58px "Cormorant Garamond", Georgia, serif';
  const afterNameY = wrapText(
    ctx,
    ticket.guestName.trim() || "Honoured Guest",
    W / 2,
    cy + 622,
    cw - 140,
    66
  );

  // Seat admittance
  ctx.fillStyle = "#2a0710";
  ctx.font = '500 32px "Cormorant Garamond", Georgia, serif';
  const seatLabel =
    ticket.guestsCount === "1"
      ? "Admit 1 Guest"
      : `Admit ${ticket.guestsCount} Guests`;
  ctx.fillText(seatLabel, W / 2, Math.max(afterNameY + 18, cy + 694));

  // Subtle decorative wine flourish below admit
  ctx.fillStyle = "#8a671c";
  ctx.font = 'italic 500 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText("With warmth, music & midnight cheer", W / 2, cy + 762);

  // Perforated tear line
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = "rgba(138,103,28,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 46, splitY);
  ctx.lineTo(cx + cw - 46, splitY);
  ctx.stroke();
  ctx.restore();

  // Lower Stub — Event Details
  const detailY = splitY + 86;
  ctx.fillStyle = "#6e4f12";
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText("DATE & TIME", W / 2, detailY);

  ctx.fillStyle = "#2a0710";
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    `${EVENT.weekday}, ${EVENT.dateLabel}  ·  ${EVENT.timeLabel}`,
    W / 2,
    detailY + 50
  );

  ctx.fillStyle = "#6e4f12";
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText("VENUE", W / 2, detailY + 114);

  ctx.fillStyle = "#2a0710";
  ctx.font = '600 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${EVENT.venue} · ${EVENT.city}`, W / 2, detailY + 162);

  ctx.fillStyle = "#6e4f12";
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText("DRESS CODE  ·  HOSTED BY", W / 2, detailY + 224);

  ctx.fillStyle = "#2a0710";
  ctx.font = '500 31px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${EVENT.dress}  ·  ${EVENT.hosts}`, W / 2, detailY + 270);

  // Ticket ID stamp
  ctx.fillStyle = "#4a0c1c";
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText(`PASS ID  ·  ${ticket.ticketId}`, W / 2, cy + ch - 78);

  // Trigger download
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  const safeSlug = (ticket.guestName || "guest")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  link.download = `padharo-sa-ticket-${safeSlug || "guest"}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
