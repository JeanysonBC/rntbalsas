import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Instagram, MapPin, Navigation, Phone, UtensilsCrossed } from "lucide-react";

import logoAsset from "@/assets/logo-nosso-tempero.webp.asset.json";
import tableAsset from "@/assets/mesa-comida-caseira.jpg.asset.json";
import { MenuShareButtons } from "@/components/MenuShareButtons";
import { Button } from "@/components/ui/button";
import { buildDailyMenu, formatMenuDate, lastUpdated, menuDayKey } from "@/lib/menu";
import { menuItemsQueryOptions } from "@/lib/menu-queries";
import { SITE } from "@/lib/site";

const TITLE = "Restaurante Nosso Tempero — Comida caseira em Balsas, MA";
const DESCRIPTION =
  "Comida caseira feita todo dia em Balsas, Maranhão. Veja o cardápio do dia, o endereço e o horário do Restaurante Nosso Tempero.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(menuItemsQueryOptions),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "restaurant" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: IndexError,
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center p-6 text-muted-foreground">
      Página não encontrada.
    </div>
  ),
});

function IndexError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-lg">Não foi possível carregar o cardápio agora.</p>
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar novamente
      </Button>
    </div>
  );
}

function Index() {
  const { data: items } = useSuspenseQuery(menuItemsQueryOptions);
  const sections = buildDailyMenu(items);
  const menuDate = lastUpdated(items) ?? new Date();
  const dateLabel = formatMenuDate(menuDate);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
          <a href="#inicio" className="flex min-w-0 items-center gap-3">
            <img src={logoAsset.url} alt="" width={48} height={48} className="size-12 shrink-0" />
            <span className="truncate font-display text-lg font-semibold text-primary">
              {SITE.shortName}
            </span>
          </a>
          <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
            <a href="#cardapio" className="rounded-md px-3 py-2 hover:bg-accent">
              Cardápio
            </a>
            <a href="#onde-estamos" className="hidden rounded-md px-3 py-2 hover:bg-accent sm:block">
              Onde estamos
            </a>
            <Button asChild size="sm" variant="outline">
              <a href={SITE.instagramUrl} target="_blank" rel="noreferrer">
                <Instagram aria-hidden="true" />
                Instagram
              </a>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section id="inicio" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 md:py-20">
          <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-clay">
                <UtensilsCrossed className="size-4" aria-hidden="true" />
                Comida caseira em Balsas — MA
              </p>
              <h1 className="text-4xl leading-[1.05] font-bold text-balance text-primary sm:text-5xl lg:text-6xl">
                O sabor de casa, <span className="text-pepper">servido todo dia.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Panela no fogo, tempero da terra e aquele cheirinho de almoço de família. Veja o
                que está saindo hoje no {SITE.name}.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <a href="#cardapio">Ver cardápio de hoje</a>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer">
                    <Phone aria-hidden="true" />
                    {SITE.phoneDisplay}
                  </a>
                </Button>
              </div>
              <p className="mt-6 flex items-center gap-2 text-sm font-medium text-foreground">
                <Clock className="size-4 text-clay" aria-hidden="true" />
                {SITE.hours}
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div
                className="absolute -inset-3 rotate-3 rounded-[2rem] border-2 border-clay/40"
                aria-hidden="true"
              />
              <img
                src={tableAsset.url}
                alt="Mesa com panelada, arroz branco, feijão tropeiro, arroz com abóbora e frango frito"
                width={960}
                height={1200}
                fetchPriority="high"
                className="relative aspect-[4/5] w-full rounded-[1.75rem] object-cover shadow-warm"
              />
              <img
                src={logoAsset.url}
                alt={`Logo do ${SITE.name}`}
                width={176}
                height={176}
                className="absolute -bottom-8 -left-4 size-36 drop-shadow-xl sm:-left-10 sm:size-44"
              />
            </div>
          </div>
        </section>

        <section id="cardapio" className="scroll-mt-16 bg-wood py-16 text-wood-foreground md:py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="text-center">
              <p className="text-sm font-semibold tracking-[0.25em] text-wood-muted uppercase">
                {SITE.shortName}
              </p>
              <h2 className="mt-2 text-4xl font-bold sm:text-5xl">Cardápio do dia</h2>
              <p className="mt-3 text-lg text-wood-muted first-letter:uppercase">{dateLabel}</p>
            </div>

            {sections.length > 0 ? (
              <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-14">
                {sections.map((section) => (
                  <div key={section.category}>
                    <h3 className="border-b border-wood-muted/40 pb-3 text-sm font-bold tracking-[0.2em] text-wood-muted uppercase [font-family:var(--font-sans)]">
                      {section.category}
                    </h3>
                    <ul className="mt-4 divide-y divide-dashed divide-wood-muted/25">
                      {section.items.map((item) => (
                        <li key={item.id} className="py-3 font-display text-2xl">
                          {item.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mx-auto mt-12 max-w-md text-center text-lg text-wood-muted">
                O cardápio de hoje ainda não foi publicado. Acompanhe as novidades no nosso
                Instagram.
              </p>
            )}

            <div className="mt-14 rounded-2xl bg-background p-6 text-foreground">
              <p className="mb-4 text-center font-medium">
                Leve o cardápio de hoje com você ou compartilhe com os amigos.
              </p>
              <MenuShareButtons
                sections={sections}
                dateLabel={dateLabel}
                fileDate={menuDayKey(menuDate)}
              />
            </div>
          </div>
        </section>

        <section id="onde-estamos" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16 md:py-20">
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center">
            <div>
              <h2 className="text-4xl font-bold text-primary">Onde estamos</h2>
              <ul className="mt-8 space-y-6 text-lg">
                <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <MapPin className="mt-1 size-5 text-pepper" aria-hidden="true" />
                  <span>
                    {SITE.addressLine}
                    <br />
                    {SITE.cityLine}
                  </span>
                </li>
                <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <Clock className="mt-1 size-5 text-pepper" aria-hidden="true" />
                  <span>{SITE.hours}</span>
                </li>
                <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <Phone className="mt-1 size-5 text-pepper" aria-hidden="true" />
                  <a href={SITE.whatsappUrl} target="_blank" rel="noreferrer" className="hover:underline">
                    {SITE.phoneDisplay}
                  </a>
                </li>
                <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <Instagram className="mt-1 size-5 text-pepper" aria-hidden="true" />
                  <a href={SITE.instagramUrl} target="_blank" rel="noreferrer" className="hover:underline">
                    {SITE.instagramHandle}
                  </a>
                </li>
              </ul>
              <Button asChild size="lg" className="mt-8">
                <a href={SITE.mapsDirectionsUrl} target="_blank" rel="noreferrer">
                  <Navigation aria-hidden="true" />
                  Como chegar
                </a>
              </Button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border shadow-warm">
              <iframe
                title={`Mapa com a localização do ${SITE.name}`}
                src={SITE.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-80 w-full md:h-[26rem]"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-secondary">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-center text-sm text-muted-foreground sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <img src={logoAsset.url} alt="" width={56} height={56} loading="lazy" className="size-14" />
            <div>
              <p className="font-display text-base font-semibold text-foreground">{SITE.name}</p>
              <p>
                {SITE.addressLine} · {SITE.cityLine}
              </p>
            </div>
          </div>
          <Link to="/admin" className="underline-offset-4 hover:underline">
            Área administrativa
          </Link>
        </div>
      </footer>
    </div>
  );
}
