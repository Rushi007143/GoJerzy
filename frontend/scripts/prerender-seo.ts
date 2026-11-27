/**
 * Post-build step: writes route-specific <head> tags (title, description,
 * canonical, Open Graph, JSON-LD) into a static index.html for every public
 * route, plus sitemap.xml, robots.txt and 404.html. Crawlers and link
 * previews get correct metadata without executing JavaScript; the React app
 * then takes over in the browser as normal.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { buildSiteConfig } from '../src/config/site'
import { allPages, canonicalUrl, localBusinessJsonLd, type PageMeta } from '../src/seo/meta'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const env = { ...loadEnv(process.env.MODE ?? 'production', root, 'VITE_') }
const cfg = buildSiteConfig(env)

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const json = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c')

function head(meta: PageMeta): string {
  const url = canonicalUrl(cfg, meta.path)
  const ld = meta.noindex ? [] : meta.jsonLd.some((j) => j['@type'] === 'LocalBusiness') ? meta.jsonLd : [localBusinessJsonLd(cfg), ...meta.jsonLd]
  return [
    `<title>${attr(meta.title)}</title>`,
    `<meta name="description" content="${attr(meta.description)}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    meta.noindex ? '' : `<link rel="canonical" href="${attr(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${attr(cfg.name)}" />`,
    `<meta property="og:title" content="${attr(meta.title)}" />`,
    `<meta property="og:description" content="${attr(meta.description)}" />`,
    `<meta property="og:url" content="${attr(url)}" />`,
    `<meta property="og:image" content="${attr(meta.image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...ld.map((item) => `<script type="application/ld+json" data-gj-jsonld>${json(item)}</script>`),
  ]
    .filter(Boolean)
    .join('\n    ')
}

const template = readFileSync(join(dist, 'index.html'), 'utf8')
const MARKER = /<!--seo:start-->[\s\S]*?<!--seo:end-->/
if (!MARKER.test(template)) throw new Error('index.html is missing the <!--seo:start--> / <!--seo:end--> markers')
const render = (meta: PageMeta) => template.replace(MARKER, head(meta))

const pages = allPages(cfg)
const write = (rel: string, html: string) => {
  const file = join(dist, rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

if (cfg.routerMode === 'browser') {
  for (const page of pages) write(page.path === '/' ? 'index.html' : `${page.path.slice(1)}/index.html`, render(page))
} else {
  write('index.html', render(pages[0]))
}

write(
  '404.html',
  render({
    path: '/404',
    title: 'Page not found | gojerzy',
    description: 'The page you are looking for does not exist.',
    image: pages[0].image,
    noindex: true,
    jsonLd: [],
  }),
)

const today = new Date().toISOString().slice(0, 10)
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .filter((p) => !p.noindex)
    .map((p) => `  <url><loc>${attr(canonicalUrl(cfg, p.path))}</loc><lastmod>${today}</lastmod><priority>${(p.priority ?? 0.5).toFixed(1)}</priority></url>`)
    .join('\n')}\n</urlset>\n`,
)

write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${cfg.url}/sitemap.xml\n`)

console.log(`SEO: wrote ${cfg.routerMode === 'browser' ? pages.length : 1} page(s), sitemap.xml (${pages.length} URLs), robots.txt and 404.html for ${cfg.url}`)
