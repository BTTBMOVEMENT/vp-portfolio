import {sanityFetch} from './client'

/* ------------------------------------------------------------------ */
/* Types for the new site                                              */
/* ------------------------------------------------------------------ */

export type Link = {label?: string | null; href?: string | null}

export type SanityImage = {
  url?: string | null
  alt?: string | null
  lqip?: string | null
  width?: number | null
  height?: number | null
} | null

export type Settings = {
  siteTitle: string
  tagline: string
  seoDescription: string
  navigation: Array<{label: string; href: string}>
  email: string
  instagramPrimary: string
  instagramSecondary: string
  footerNote: string
}

type Base = {_key: string; _type: string}

export type HeroSectionData = Base & {
  _type: 'heroSection'
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  verse?: {text?: string | null; reference?: string | null} | null
  scene?: 'ark' | 'word' | 'none' | null
  image?: SanityImage
  buttons?: Link[] | null
}
export type ArkStop = 'sail' | 'measure' | 'door' | 'decks' | 'rooms' | 'creatures' | 'eight' | 'window' | 'ararat'
export type ArkChapter = {
  _key: string
  stop?: ArkStop | null
  eyebrow?: string | null
  title?: string | null
  body?: string | null
  verse?: {text?: string | null; reference?: string | null} | null
  note?: string | null
  buttons?: Link[] | null
}
export type ArkJourneySectionData = Base & {
  _type: 'arkJourneySection'
  chapters?: ArkChapter[] | null
  finaleTitle?: string | null
  finaleText?: string | null
}
export type TextSectionData = Base & {
  _type: 'textSection'
  label?: string | null
  heading?: string | null
  body?: unknown[] | null
  /** Plain text fallback used when content comes from legacy settings. */
  plainBody?: string[] | null
  tags?: string[] | null
  anchor?: string | null
}
export type VerseSectionData = Base & {
  _type: 'verseSection'
  text?: string | null
  reference?: string | null
  note?: string | null
}
export type FeaturedWorksSectionData = Base & {
  _type: 'featuredWorksSection'
  label?: string | null
  heading?: string | null
  intro?: string | null
  limit?: number | null
  buttonLabel?: string | null
}
export type FeaturedJournalSectionData = Base & {
  _type: 'featuredJournalSection'
  label?: string | null
  heading?: string | null
  intro?: string | null
  limit?: number | null
  buttonLabel?: string | null
}
export type CardGridSectionData = Base & {
  _type: 'cardGridSection'
  label?: string | null
  heading?: string | null
  intro?: string | null
  anchor?: string | null
  cards?: Array<{
    _key: string
    kicker?: string | null
    title?: string | null
    description?: string | null
    image?: SanityImage
    link?: Link | null
  }> | null
}
export type ImageSectionData = Base & {
  _type: 'imageSection'
  image?: SanityImage
  alt?: string | null
  caption?: string | null
  width?: 'narrow' | 'wide' | null
}
export type ContactSectionData = Base & {
  _type: 'contactSection'
  label?: string | null
  heading?: string | null
  body?: string | null
  anchor?: string | null
}

export type Section =
  | HeroSectionData
  | ArkJourneySectionData
  | TextSectionData
  | VerseSectionData
  | FeaturedWorksSectionData
  | FeaturedJournalSectionData
  | CardGridSectionData
  | ImageSectionData
  | ContactSectionData

export type PageData = {
  title?: string | null
  intro?: string | null
  seoDescription?: string | null
  sections?: Section[] | null
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

const IMAGE = `{
  "url": asset->url,
  "lqip": asset->metadata.lqip,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height
}`

const SECTIONS = `sections[]{
  ...,
  "anchor": anchor.current,
  _type == "heroSection" => { image${IMAGE} },
  _type == "textSection" => { body[]{..., _type == "image" => {..., asset->}} },
  _type == "imageSection" => { image${IMAGE} },
  _type == "cardGridSection" => { cards[]{ ..., image${IMAGE} } }
}`

const SETTINGS_QUERY = `*[_type == "siteSettings" && !(_id in path("drafts.**"))][0]{
  siteTitle, tagline, seoDescription, navigation, email,
  instagramPrimary, instagramSecondary, footerNote,
  hero, about, bibleGateway, contact
}`

const HOME_QUERY = `*[_id == "homePage"][0]{ title, seoDescription, ${SECTIONS} }`

const PAGE_QUERY = `*[_type == "page" && slug.current == $slug && !(_id in path("drafts.**"))][0]{
  title, intro, seoDescription, ${SECTIONS}
}`

export const PAGE_SLUGS_QUERY = `*[_type == "page" && defined(slug.current) && !(_id in path("drafts.**"))]{ "slug": slug.current, _updatedAt }`

/* ------------------------------------------------------------------ */
/* Legacy content (from the previous design) used as a fallback        */
/* ------------------------------------------------------------------ */

type LegacyText = string | null | undefined
export type RawSettings = {
  siteTitle?: LegacyText
  tagline?: LegacyText
  seoDescription?: LegacyText
  navigation?: Link[] | null
  email?: LegacyText
  instagramPrimary?: LegacyText
  instagramSecondary?: LegacyText
  footerNote?: LegacyText
  hero?: {roleLine?: LegacyText; headline?: LegacyText; intro?: LegacyText} | null
  about?: {
    sectionLabel?: LegacyText
    title?: LegacyText
    body?: LegacyText
    secondaryBody?: LegacyText
    focusTags?: string[] | null
  } | null
  bibleGateway?: {title?: LegacyText; description?: LegacyText} | null
  contact?: {sectionLabel?: LegacyText; title?: LegacyText; body?: LegacyText} | null
} | null

export const DEFAULT_NAV = [
  {label: 'The Bible', href: '/bible'},
  {label: 'Works', href: '/works'},
  {label: 'Journal', href: '/journal'},
  {label: 'About', href: '/about'},
  {label: 'Contact', href: '/about#contact'},
]

/** What the site shows where Site Settings was left empty. */
export const SETTINGS_DEFAULTS = {
  siteTitle: 'BTTB MOVEMENT',
  tagline: 'Back to the Bible Movement',
  seoDescription: 'A founder-led visual theology project exploring Reformed theology through cinematic storytelling.',
  email: 'bttbmovement@gmail.com',
}

const clean = (v: LegacyText) => (typeof v === 'string' && v.trim() ? v.trim() : '')

async function getRawSettings() {
  try {
    return await sanityFetch<RawSettings>({query: SETTINGS_QUERY})
  } catch (error) {
    console.error('[site] settings fetch failed', error)
    return null
  }
}

export async function getSettings(): Promise<Settings> {
  const raw = await getRawSettings()
  const navigation = (raw?.navigation || [])
    .filter((item): item is {label: string; href: string} => Boolean(item?.label && item?.href))
    // the front page is the newspaper now; its old sections are read on About
    .map((item) => ({...item, href: item.href === '/#contact' ? '/about#contact' : item.href}))
  return {
    siteTitle: clean(raw?.siteTitle) || SETTINGS_DEFAULTS.siteTitle,
    tagline: clean(raw?.tagline) || SETTINGS_DEFAULTS.tagline,
    seoDescription: clean(raw?.seoDescription) || SETTINGS_DEFAULTS.seoDescription,
    navigation: navigation.length ? navigation : DEFAULT_NAV,
    email: clean(raw?.email) || SETTINGS_DEFAULTS.email,
    instagramPrimary: clean(raw?.instagramPrimary),
    instagramSecondary: clean(raw?.instagramSecondary),
    footerNote: clean(raw?.footerNote),
  }
}

/** Builds a home page from the old Site Settings text until "Home Page" is filled in Studio. */
export function legacyHome(raw: RawSettings): Section[] {
  const about = raw?.about
  const bible = raw?.bibleGateway
  const contact = raw?.contact
  const aboutBody = [clean(about?.body), clean(about?.secondaryBody)].filter(Boolean)

  const sections: Section[] = [
    {
      _key: 'ark',
      _type: 'arkJourneySection',
      chapters: [
        {
          _key: 'sail',
          stop: 'sail',
          eyebrow: clean(raw?.hero?.roleLine) || 'Back to the Bible Movement',
          title: clean(raw?.hero?.headline) || 'To find truly biblical art, we must be back to the Bible.',
          body:
            clean(raw?.hero?.intro) ||
            'A founder-led visual theology project exploring Reformed theology through cinematic storytelling.',
          verse: {
            text: 'And the waters prevailed, and were increased greatly upon the earth; and the ark went upon the face of the waters.',
            reference: 'Genesis 7:18',
          },
          buttons: [
            {label: 'Enter the Works', href: '/works'},
            {label: 'Read the Journal', href: '/journal'},
          ],
        },
        {
          _key: 'measure',
          stop: 'measure',
          eyebrow: 'Genesis 6:15',
          title: 'Three hundred cubits.',
          body:
            'The ark was 300 cubits long, 50 wide and 30 high. At 45 cm to the cubit that is about 135 × 22.5 × 13.5 metres. The Hebrew word, tēvāh, means a chest or box, and outside the Flood account it is used only for the basket of the infant Moses (Exodus 2:3). Genesis mentions no sail, mast or rudder.',
          verse: {
            text: 'The length of the ark shall be three hundred cubits, the breadth of it fifty cubits, and the height of it thirty cubits.',
            reference: 'Genesis 6:15',
          },
          note: 'Genesis gives only the dimensions. The shape of the hull, the skeg under the stern and the skylight along the roof are taken from the Ark Encounter reconstruction (Answers in Genesis, Kentucky, 2016).',
        },
        {
          _key: 'door',
          stop: 'door',
          eyebrow: 'Genesis 6:16 · 7:16',
          title: 'One door, and the LORD shut it.',
          body:
            'The door (Hebrew petach, an opening) was in the side of the ark. When everyone had gone in, the LORD shut the door behind Noah.',
          verse: {text: 'And they that went in, went in male and female of all flesh … and the LORD shut him in.', reference: 'Genesis 7:16'},
          note: 'Genesis does not say which level the door opened onto. Here it is on the top level, above the waterline.',
        },
        {
          _key: 'decks',
          stop: 'decks',
          eyebrow: 'Genesis 6:16',
          title: 'Lower, second and third.',
          body:
            'The Hebrew has three adjectives and no noun: lower, second and third. English translations add “stories” or “decks”.',
          verse: {text: 'with lower, second, and third stories shalt thou make it.', reference: 'Genesis 6:16'},
          note: 'Rashi (11th century) put people on the top level, animals in the middle and refuse at the bottom. That comes from his commentary, not from Genesis.',
        },
        {
          _key: 'rooms',
          stop: 'rooms',
          eyebrow: 'Genesis 6:14',
          title: 'Rooms, literally “nests”.',
          body:
            'The word translated “rooms” is qinnim, which elsewhere means nests. The ark was coated with pitch (kopher) inside and out, so the timber here is dark.',
          verse: {text: 'rooms shalt thou make in the ark, and shalt pitch it within and without with pitch.', reference: 'Genesis 6:14'},
          note: 'The layout of the stalls, the central aisle and the ramps are reconstructed. Genesis does not describe them.',
        },
        {
          _key: 'creatures',
          stop: 'creatures',
          eyebrow: 'Genesis 6:19–21 · 7:2–3',
          title: 'Two of every sort, and food.',
          body:
            'Two of every kind went in, male and female, and the clean animals and the birds by sevens. Noah also stored food for his family and for the animals.',
          verse: {
            text: 'And take thou unto thee of all food that is eaten, and thou shalt gather it to thee; and it shall be for food for thee, and for them.',
            reference: 'Genesis 6:21',
          },
          note: 'The animals are shown as points of light. Genesis does not say how many kinds there were.',
        },
        {
          _key: 'eight',
          stop: 'eight',
          eyebrow: 'Genesis 7:13 · 1 Peter 3:20',
          title: 'Eight souls.',
          body: 'Noah and his wife, his sons Shem, Ham and Japheth, and their three wives.',
          verse: {text: 'wherein few, that is, eight souls were saved by water.', reference: '1 Peter 3:20'},
          note: 'Genesis does not say where in the ark they lived.',
        },
        {
          _key: 'window',
          stop: 'window',
          eyebrow: 'Genesis 8:6–12',
          title: 'The window, and the dove.',
          body:
            'After forty days Noah opened the window (challon) and sent out a raven, then a dove. The dove came back the first time with nothing and the second time with an olive leaf. The third time it did not come back.',
          verse: {text: 'and, lo, in her mouth was an olive leaf pluckt off.', reference: 'Genesis 8:11'},
          note: 'Genesis does not say where the window was. Here it is in the roof.',
        },
        {
          _key: 'ararat',
          stop: 'ararat',
          eyebrow: 'Genesis 8:4 · 9:13',
          title: 'Upon the mountains of Ararat.',
          body:
            'The water went down until the tops of the mountains could be seen. After Noah left the ark, God set his bow in the cloud as the sign of his covenant with the earth.',
          verse: {
            text: 'I do set my bow in the cloud, and it shall be for a token of a covenant between me and the earth.',
            reference: 'Genesis 9:13',
          },
          note:
            'Genesis says “the mountains of Ararat”, which is a region (Urartu) and not a single peak. The snow-capped mountain shown here follows later tradition. The rainbow came after they left the ark, and the two are shown here in one scene.',
        },
      ],
      finaleTitle: 'BTTB MOVEMENT',
      finaleText: 'Back to the Bible Movement',
    },
    {
      _key: 'about',
      _type: 'textSection',
      label: clean(about?.sectionLabel) || 'About',
      heading: clean(about?.title) || 'Ministry through art, rooted in the Reformed faith.',
      plainBody: aboutBody.length
        ? aboutBody
        : ['BTTB MOVEMENT is currently led by a single founder, but built with a collective vision.'],
      tags: about?.focusTags?.length ? about.focusTags : null,
      anchor: 'about',
    },
    {
      _key: 'verse',
      _type: 'verseSection',
      text: clean(bible?.description) ||
        'Step into the living world of the first century, where the words of Scripture were heard, spoken, and remembered.',
      reference: clean(bible?.title) || 'ad fontes',
    },
    {
      _key: 'gateways',
      _type: 'cardGridSection',
      label: 'Enter',
      heading: 'Ways into the work',
      cards: [
        {_key: 'bible', kicker: 'I', title: 'The Bible', description: 'A way into the Greek New Testament. ad fontes.', link: {label: 'Enter', href: '/bible'}},
        {_key: 'works', kicker: 'II', title: 'Typology', description: 'Reformed Christian film and visual studies.', link: {label: 'Enter', href: '/works'}},
        {_key: 'journal', kicker: 'III', title: 'Journal', description: 'My Logos: essays, notes and reflections.', link: {label: 'Enter', href: '/journal'}},
      ],
    },
    {
      _key: 'works',
      _type: 'featuredWorksSection',
      label: 'Works',
      heading: 'Recent works',
      limit: 4,
      buttonLabel: 'All works',
    },
    {
      _key: 'journal',
      _type: 'featuredJournalSection',
      label: 'Journal',
      heading: 'From the journal',
      limit: 3,
      buttonLabel: 'All entries',
    },
    {
      _key: 'contact',
      _type: 'contactSection',
      label: clean(contact?.sectionLabel) || 'Contact',
      heading: clean(contact?.title) || 'Ready for BTTB MOVEMENT',
      body:
        clean(contact?.body) ||
        'Artists, actors, creators and cultural groups are welcome to reach out.',
      anchor: 'contact',
    },
  ]
  return sections
}

export async function getHomePage(): Promise<PageData & {fromLegacy: boolean}> {
  let home: PageData | null = null
  try {
    home = await sanityFetch<PageData | null>({query: HOME_QUERY})
  } catch (error) {
    console.error('[site] home fetch failed', error)
  }
  if (home?.sections?.length) return {...home, fromLegacy: false}
  const raw = await getRawSettings()
  return {title: 'Home', seoDescription: home?.seoDescription, sections: legacyHome(raw), fromLegacy: true}
}

export async function getPage(slug: string): Promise<PageData | null> {
  try {
    return await sanityFetch<PageData | null>({query: PAGE_QUERY, params: {slug}})
  } catch (error) {
    console.error('[site] page fetch failed', error)
    return null
  }
}

/** Default About page built from the old Site Settings text, used until a page with address "about" exists. */
export async function getLegacyAbout(): Promise<PageData> {
  const raw = await getRawSettings()
  const sections = legacyHome(raw).filter((s) => s._key === 'about' || s._key === 'verse' || s._key === 'contact')
  return {title: 'About', intro: clean(raw?.hero?.intro) || null, sections}
}

/** Sanity CDN image URL with resizing and modern format. */
export function sizedImage(url: string | null | undefined, width: number) {
  if (!url) return undefined
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}w=${width}&auto=format&fit=max&q=78`
}
