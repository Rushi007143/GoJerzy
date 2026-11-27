import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { site } from '../config/site'
import { canonicalUrl, getPageMeta, localBusinessJsonLd, type PageMeta } from '../seo/meta'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
}

function setJsonLd(data: object[]) {
  document.head.querySelectorAll('script[data-gj-jsonld]').forEach((n) => n.remove())
  for (const item of data) {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.dataset.gjJsonld = ''
    s.textContent = JSON.stringify(item)
    document.head.appendChild(s)
  }
}

/** Applies title, description, canonical, Open Graph and JSON-LD for the current route. */
export function usePageMeta(override?: Partial<PageMeta>) {
  const { pathname } = useLocation()
  useEffect(() => {
    const meta = { ...getPageMeta(site, pathname), ...override }
    const url = canonicalUrl(site, meta.path)
    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow')
    setLink('canonical', url)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:site_name', site.name)
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', meta.image)
    setMeta('name', 'twitter:card', 'summary_large_image')
    const ld = meta.jsonLd.some((j) => j['@type'] === 'LocalBusiness') ? meta.jsonLd : [localBusinessJsonLd(site), ...meta.jsonLd]
    setJsonLd(meta.noindex ? [] : ld)
  }, [pathname, override?.title, override?.noindex])
}
