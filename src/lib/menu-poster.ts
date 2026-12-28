import type { MenuSection } from "./menu";
import { SITE } from "./site";

// Instagram Story size.
const W = 1080;
const H = 1920;
const CONTENT_TOP = 790;
const CONTENT_BOTTOM = 1610;
const CONTENT_WIDTH = 900;

const COLORS = {
  paperTop: "#fbf4e4",
  paperBottom: "#f0e2c6",
  green: "#2f6b3f",
  red: "#c0281f",
  brown: "#4a2c1d",
  clay: "#8a4a2b",
  cream: "#fbf4e4",
};

const DISPLAY = '"Fraunces", Georgia, serif';
const SANS = '"Figtree", system-ui, sans-serif';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar o logo."));
    img.src = src;
  });
}

function sectionsHeight(sections: MenuSection[], size: number): number {
  let total = 0;
  sections.forEach((section, index) => {
    if (index > 0) total += size * 0.9;
    total += size * 1.25 + section.items.length * size * 1.36;
  });
  return total;
}

export async function renderMenuPoster(input: {
  sections: MenuSection[];
  dateLabel: string;
  logoUrl: string;
}): Promise<Blob> {
  const { sections, dateLabel, logoUrl } = input;

  await Promise.all([
    document.fonts.load(`700 80px ${DISPLAY}`),
    document.fonts.load(`500 60px ${DISPLAY}`),
    document.fonts.load(`700 40px ${SANS}`),
    document.fonts.load(`500 40px ${SANS}`),
  ]).catch(() => undefined);
  const logo = await loadImage(logoUrl);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível gerar a imagem.");

  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, COLORS.paperTop);
  paper.addColorStop(1, COLORS.paperBottom);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = COLORS.clay;
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  const logoSize = 420;
  ctx.drawImage(logo, (W - logoSize) / 2, 96, logoSize, logoSize);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = COLORS.green;
  ctx.font = `700 104px ${DISPLAY}`;
  ctx.fillText("Cardápio do Dia", W / 2, 636);

  ctx.fillStyle = COLORS.brown;
  ctx.font = `500 40px ${SANS}`;
  ctx.fillText(dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1), W / 2, 704);

  ctx.strokeStyle = COLORS.clay;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 748);
  ctx.lineTo(W / 2 - 24, 748);
  ctx.moveTo(W / 2 + 24, 748);
  ctx.lineTo(W / 2 + 220, 748);
  ctx.stroke();
  ctx.fillStyle = COLORS.red;
  ctx.beginPath();
  ctx.moveTo(W / 2, 736);
  ctx.lineTo(W / 2 + 12, 748);
  ctx.lineTo(W / 2, 760);
  ctx.lineTo(W / 2 - 12, 748);
  ctx.closePath();
  ctx.fill();

  if (sections.length === 0) {
    ctx.fillStyle = COLORS.brown;
    ctx.font = `500 56px ${DISPLAY}`;
    ctx.fillText("Cardápio em preparação", W / 2, (CONTENT_TOP + CONTENT_BOTTOM) / 2);
  } else {
    // Largest type size at which every dish fits the content area.
    let size = 64;
    for (; size > 20; size -= 2) {
      ctx.font = `500 ${size}px ${DISPLAY}`;
      const widest = Math.max(
        ...sections.flatMap((s) => s.items.map((item) => ctx.measureText(item.name).width)),
      );
      if (
        widest <= CONTENT_WIDTH &&
        sectionsHeight(sections, size) <= CONTENT_BOTTOM - CONTENT_TOP
      ) {
        break;
      }
    }

    let y = CONTENT_TOP + (CONTENT_BOTTOM - CONTENT_TOP - sectionsHeight(sections, size)) / 2;
    sections.forEach((section, index) => {
      if (index > 0) y += size * 0.9;
      ctx.fillStyle = COLORS.red;
      ctx.font = `700 ${Math.round(size * 0.6)}px ${SANS}`;
      ctx.fillText(section.category.toUpperCase(), W / 2, y + size * 0.75);
      y += size * 1.25;
      ctx.fillStyle = COLORS.brown;
      ctx.font = `500 ${size}px ${DISPLAY}`;
      for (const item of section.items) {
        ctx.fillText(item.name, W / 2, y + size);
        y += size * 1.36;
      }
    });
  }

  ctx.fillStyle = COLORS.brown;
  ctx.font = `500 32px ${SANS}`;
  ctx.fillText(SITE.posterAddress, W / 2, 1690);

  const pillW = 580;
  const pillH = 88;
  const pillX = (W - pillW) / 2;
  const pillY = 1728;
  ctx.fillStyle = COLORS.green;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cream;
  ctx.font = `700 40px ${SANS}`;
  ctx.textBaseline = "middle";
  ctx.fillText(SITE.instagramHandle, W / 2, pillY + pillH / 2 + 2);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível gerar a imagem."))),
      "image/png",
    );
  });
}
