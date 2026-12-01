import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { listBlogPosts, getFeaturedPost } from "@/lib/data/blog";
import { requireFeature } from "@/lib/data/feature-guard";
import { remoteImage } from "@/lib/remote-image";

export const metadata: Metadata = {
  title: "Aprende",
  description: "Guías, orígenes y historias detrás de cada café.",
};

export default async function BlogIndex({
  searchParams,
}: {
  searchParams?: Promise<{ categoria?: string }>;
}) {
  await requireFeature("blog");
  const { categoria } = (await searchParams) ?? {};
  const activeCategory = categoria || "Todos";
  const [featured, all] = await Promise.all([
    getFeaturedPost(),
    listBlogPosts(),
  ]);

  const filtered =
    activeCategory === "Todos"
      ? all
      : all.filter(
          (p) => p.category.toLowerCase() === activeCategory.toLowerCase(),
        );

  // Filtros con las categorías que la tienda usa de verdad; con una sola, sobran.
  const categories = [...new Set(all.map((p) => p.category))];
  const showCategories = categories.length > 1;

  const showFeatured = activeCategory === "Todos" ? featured : filtered[0] ?? null;
  const featuredCover = remoteImage(showFeatured?.coverUrl);
  const rest = showFeatured
    ? filtered.filter((p) => p.slug !== showFeatured.slug)
    : filtered;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-24 lg:pt-14">
      <header className="flex flex-col gap-6 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light leading-[0.95] tracking-tight">
          Aprende
        </h1>
        {showCategories && (
          <nav aria-label="Temas" className="-mx-4 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
            <ul className="flex gap-5">
              {["Todos", ...categories].map((c) => {
                const on = activeCategory.toLowerCase() === c.toLowerCase();
                return (
                  <li key={c}>
                    <Link
                      href={c === "Todos" ? "/blog" : `/blog?categoria=${encodeURIComponent(c)}`}
                      aria-current={on ? "page" : undefined}
                      className={`whitespace-nowrap text-sm transition-colors ${
                        on ? "text-foreground underline underline-offset-[6px]" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {c}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </header>

      {showFeatured && (
        <article
          className={`group mt-10 grid items-end gap-8 lg:mt-14 lg:gap-14 ${
            featuredCover ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "max-w-3xl"
          }`}
        >
          {featuredCover && (
            <Link
              href={`/blog/${showFeatured.slug}`}
              tabIndex={-1}
              aria-hidden
              className="relative block aspect-[4/3] overflow-hidden rounded-sm bg-muted lg:aspect-[3/2]"
            >
              <Image
                src={featuredCover.src}
                unoptimized={featuredCover.unoptimized}
                alt=""
                fill
                fetchPriority="high"
                loading="eager"
                sizes="(min-width: 1024px) 58vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
            </Link>
          )}
          <div className="lg:pb-2">
            <p className="text-sm text-muted-foreground">
              {showFeatured.category} · {showFeatured.publishedAt} · {showFeatured.readMinutes} min de lectura
            </p>
            <h2 className="mt-4 font-display text-4xl font-light leading-[1.02] tracking-tight text-balance lg:text-5xl">
              <Link href={`/blog/${showFeatured.slug}`} className="hover:underline underline-offset-4 decoration-1">
                {showFeatured.title}
              </Link>
            </h2>
            {showFeatured.excerpt && (
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">{showFeatured.excerpt}</p>
            )}
            <p className="mt-6 text-sm text-muted-foreground">Por {showFeatured.author.name}</p>
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="indice" className="mt-16 lg:mt-24">
          <h2 id="indice" className="font-display text-2xl tracking-tight">
            Más para leer
          </h2>
          <ol className="mt-6 border-t border-border">
            {rest.map((p) => (
              <ArticleRow key={p.slug} post={p} />
            ))}
          </ol>
        </section>
      )}

      {!showFeatured && rest.length === 0 && (
        <p className="mt-12 text-muted-foreground">Aún no hay artículos publicados.</p>
      )}
    </div>
  );
}

/** Una línea del índice: fecha, título en serifa, resumen y tiempo de lectura; la foto, pequeña, a un lado. */
function ArticleRow({ post }: { post: Awaited<ReturnType<typeof listBlogPosts>>[number] }) {
  const cover = remoteImage(post.coverUrl);
  return (
    <li className="border-b border-border">
      <Link
        href={`/blog/${post.slug}`}
        className="group grid grid-cols-[1fr_auto] items-center gap-5 py-6 sm:grid-cols-[7rem_1fr_auto] sm:gap-8"
      >
        <span className="hidden text-sm text-muted-foreground tabular-nums sm:block">{post.publishedAt}</span>
        <span className="min-w-0">
          <span className="block font-display text-2xl leading-tight tracking-tight group-hover:underline underline-offset-4 decoration-1">
            {post.title}
          </span>
          <span className="mt-1.5 block text-sm text-muted-foreground line-clamp-1">
            <span className="sm:hidden">{post.publishedAt} · </span>
            {post.category} · {post.readMinutes} min
            {post.excerpt ? ` · ${post.excerpt}` : ""}
          </span>
        </span>
        {cover ? (
          <span className="relative block h-16 w-20 overflow-hidden rounded-sm bg-muted sm:h-20 sm:w-28">
            <Image
              src={cover.src}
              unoptimized={cover.unoptimized}
              alt=""
              fill
              sizes="112px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </span>
        ) : (
          <span />
        )}
      </Link>
    </li>
  );
}
