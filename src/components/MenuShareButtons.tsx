import { useEffect, useRef, useState } from "react";
import { Download, Instagram, Loader2 } from "lucide-react";
import { toast } from "sonner";

import logoAsset from "@/assets/logo-nosso-tempero.webp.asset.json";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/download";
import type { MenuSection } from "@/lib/menu";
import { renderMenuPoster } from "@/lib/menu-poster";
import { cn } from "@/lib/utils";

type Props = {
  sections: MenuSection[];
  dateLabel: string;
  fileDate: string;
  showPreview?: boolean;
  className?: string;
};

export function MenuShareButtons({ sections, dateLabel, fileDate, showPreview, className }: Props) {
  const [poster, setPoster] = useState<{ blob: Blob; url: string } | null>(null);
  const urlRef = useRef<string | null>(null);
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const contentKey = JSON.stringify(sections.map((s) => [s.category, s.items.map((i) => i.name)]));

  // The image is rendered ahead of the click so sharing still counts as a direct user action.
  useEffect(() => {
    let cancelled = false;
    renderMenuPoster({ sections: sectionsRef.current, dateLabel, logoUrl: logoAsset.url })
      .then((blob) => {
        if (cancelled) return;
        const previous = urlRef.current;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setPoster({ blob, url });
        if (previous) URL.revokeObjectURL(previous);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) setPoster(null);
      });
    return () => {
      cancelled = true;
    };
  }, [contentKey, dateLabel]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const filename = `cardapio-nosso-tempero-${fileDate}.png`;

  function handleDownload() {
    if (!poster) return;
    downloadBlob(poster.blob, filename);
  }

  async function handleStory() {
    if (!poster) return;
    const file = new File([poster.blob], filename, { type: "image/png" });
    if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Cardápio do dia" });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    downloadBlob(poster.blob, filename);
    toast.info("Imagem baixada", {
      description: "No celular, abra o Instagram e adicione a imagem ao seu Story.",
    });
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {showPreview ? (
        <div className="mx-auto aspect-[9/16] w-full max-w-64 overflow-hidden rounded-xl border border-border bg-muted shadow-warm">
          {poster ? (
            <img
              src={poster.url}
              alt="Prévia da imagem do cardápio do dia"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            </div>
          )}
        </div>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        <Button type="button" size="lg" onClick={handleStory} disabled={!poster}>
          <Instagram aria-hidden="true" />
          Postar no Story
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={handleDownload} disabled={!poster}>
          <Download aria-hidden="true" />
          Baixar cardápio
        </Button>
      </div>
    </div>
  );
}
