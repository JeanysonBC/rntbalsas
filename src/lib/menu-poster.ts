import type { MenuSection } from "./menu";

// Story do Instagram. O fundo (madeira, logo e título) vem de public/cardapio/fundo.jpg.
const W = 1080;
const H = 1920;
const TOP = 660;
const BOTTOM = 1770;
const BROWN = "#4a2110";
const GREEN = "#2c4a22";
const LINE = "#a0663c";
const DISPLAY = '"Fraunces", Georgia, serif';

// Fotos em public/cardapio/. Para um prato novo, salve a foto ali e acrescente o nome aqui.
const PHOTOS = [
  "chambaril",
  "panelada",
  "bife-acebolado",
  "galinha-caipira",
  "assado-de-panela",
  "frango-frito",
  "porco-frito",
  "estrogonofe-de-frango",
  "figado-acebolado",
];

function slug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  return lines;
}

export async function renderMenuPoster(input: {
  sections: MenuSection[];
  dateLabel: string;
  logoUrl: string;
}): Promise<Blob> {
  const { sections, logoUrl } = input;
  await document.fonts.load(`700 60px ${DISPLAY}`).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível gerar a imagem.");
  ctx.drawImage(await loadImage("/cardapio/fundo.jpg"), 0, 0, W, H);
  ctx.textBaseline = "middle";

  const isSide = (category: string) => category === "Acompanhamentos";
  const dishes = sections.filter((s) => !isSide(s.category)).flatMap((s) => s.items);
  const sides = sections.filter((s) => isSide(s.category)).flatMap((s) => s.items);
  const photos = await Promise.all(
    dishes.map((d) =>
      loadImage(PHOTOS.includes(slug(d.name)) ? `/cardapio/${slug(d.name)}.png` : logoUrl),
    ),
  );

  // Acompanhamentos ficam em texto corrido no pé do papel.
  ctx.font = `600 34px ${DISPLAY}`;
  const sideLines = sides.length ? wrap(ctx, sides.map((s) => s.name).join(" • "), 720) : [];
  const sideHeight = sides.length ? 70 + sideLines.length * 44 : 0;
  const bottom = BOTTOM - sideHeight;

  const row = Math.min(129, (bottom - TOP) / Math.max(dishes.length, 1));
  dishes.forEach((dish, i) => {
    const y = TOP + row * i + row / 2;
    const img = photos[i]!;
    const boxH = Math.min(114, row - 6);
    const scale = Math.min((boxH * 1.29) / img.width, boxH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, 176 - w / 2, y - h / 2, w, h);

    const name = dish.name.toUpperCase();
    let size = Math.min(56, row * 0.5);
    ctx.font = `700 ${size}px ${DISPLAY}`;
    size *= Math.min(1, 710 / ctx.measureText(name).width);
    ctx.font = `700 ${size}px ${DISPLAY}`;
    ctx.fillStyle = BROWN;
    ctx.textAlign = "left";
    ctx.fillText(name, 268, y);
    if (i < dishes.length - 1) {
      ctx.fillStyle = LINE;
      ctx.fillRect(272, y + row / 2 - 1, 266, 3);
    }
  });

  ctx.textAlign = "center";
  if (!dishes.length && !sides.length) {
    ctx.fillStyle = BROWN;
    ctx.font = `700 52px ${DISPLAY}`;
    ctx.fillText("Cardápio em preparação", W / 2, 1100);
  }
  if (sides.length) {
    ctx.fillStyle = GREEN;
    ctx.font = `700 36px ${DISPLAY}`;
    ctx.fillText("ACOMPANHAMENTOS", 520, bottom + 36);
    ctx.fillStyle = BROWN;
    ctx.font = `600 34px ${DISPLAY}`;
    sideLines.forEach((line, i) => ctx.fillText(line, 520, bottom + 88 + i * 44));
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível gerar a imagem."))),
      "image/png",
    );
  });
}
