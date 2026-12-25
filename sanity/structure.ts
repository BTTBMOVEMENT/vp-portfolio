import {BookIcon, SunIcon, TextIcon} from '@sanity/icons'
import {ClockIcon, CogIcon, ComposeIcon, DocumentsIcon, EditIcon, UserIcon, HomeIcon, ImagesIcon, PlayIcon} from '@sanity/icons'
import {BulbOutlineIcon, CalendarIcon, DocumentTextIcon, TagIcon, UsersIcon} from '@sanity/icons'
import type {StructureBuilder, StructureResolver} from 'sanity/structure'
import {apiVersion} from './env'
import {PAPER_PIECES} from './paperDefaults'

/** The numbered or named pieces of a page: each opens already filled with what the paper prints now. */
const pieces = (S: StructureBuilder, type: string) =>
  PAPER_PIECES[type].map(({id, title}) =>
    S.listItem()
      .id(id)
      .title(title)
      .child(S.document().schemaType(type).documentId(id).title(title).initialValueTemplate('paper-piece-' + type, {id})),
  )

const paperList = (S: StructureBuilder, type: string, title: string, icon: typeof BookIcon) =>
  S.listItem()
    .id(`list-${type}`)
    .title(title)
    .icon(icon)
    .child(S.list().id(`pieces-${type}`).title(title).items(pieces(S, type)))

/** The same, with a second list for what the editor adds. */
const openList = (S: StructureBuilder, type: string, title: string, own: string, icon: typeof BookIcon) =>
  S.listItem()
    .id(`list-${type}`)
    .title(title)
    .icon(icon)
    .child(
      S.list()
        .id(`pieces-${type}`)
        .title(title)
        .items([
          S.listItem()
            .id(`own-${type}`)
            .title(own)
            .icon(icon)
            .child(S.documentTypeList(type).title(own).apiVersion(apiVersion).filter('_type == $type && !(_id in $fixed)').params({type, fixed: PAPER_PIECES[type].flatMap(({id}) => [id, `drafts.${id}`])})),
          S.divider(),
          ...pieces(S, type),
        ]),
    )

/**
 * Studio sidebar. Editors see the things they change most often first.
 * "Home Page" is a single fixed document (id: homePage).
 */
export const structure: StructureResolver = (S) =>
  S.list()
    .title('BTTB Movement')
    .items([
      S.documentTypeListItem('column').title('My column · 내 칼럼 쓰기').icon(EditIcon),
      S.listItem()
        .title('Column heading · 칼럼란 이름과 글쓴이')
        .icon(UserIcon)
        .id('columnDesk')
        .child(S.document().schemaType('columnDesk').documentId('columnDesk').title('Column heading · 칼럼란 이름과 글쓴이')),
      S.listItem()
        .title('Newspaper · 신문의 지면')
        .icon(DocumentTextIcon)
        .id('newspaper')
        .child(
          S.list()
            .id('newspaperPages')
            .title('Newspaper · 신문의 지면')
            .items([
              paperList(S, 'paperStory', 'Stories · 오늘 신문의 기사 (1–7면, 9면)', DocumentTextIcon),
              paperList(S, 'paperVoice', 'Calvin & Bavinck · 칼빈과 바빙크 (7면, 칼럼이 없는 날은 8면도)', BulbOutlineIcon),
              openList(S, 'paperGroup', 'Groups · 단체 소개 (10면)', '＋ 새 단체 넣기', UsersIcon),
              openList(S, 'paperAd', 'Ads · 광고 (11면)', '＋ 새 광고 넣기', TagIcon),
              paperList(S, 'studyWeek', 'Westminster · 매주 공부 (12–13면)', BookIcon),
              paperList(S, 'studyDay', 'Hebrew & Greek · 매일 공부 (14–15면)', CalendarIcon),
              S.listItem()
                .title('Newspaper wording · 신문의 고정 문구')
                .icon(TextIcon)
                .id('paperText')
                .child(S.document().schemaType('paperText').documentId('paperText').title('Newspaper wording · 신문의 고정 문구')),
            ]),
        ),
      S.divider(),
      S.listItem()
        .title('Ark page · 방주 페이지 (예전 첫 화면)')
        .icon(HomeIcon)
        .id('homePage')
        .child(S.document().schemaType('homePage').documentId('homePage').title('Ark page · 방주 페이지 (예전 첫 화면)')),
      S.listItem()
        .title('Temple journey · 성전 여정의 글')
        .icon(SunIcon)
        .id('templeJourney')
        .child(S.document().schemaType('templeJourney').documentId('templeJourney').title('Temple journey · 성전 여정의 글')),
      S.listItem()
        .title('Word for today · 오늘의 말씀 번역')
        .icon(BookIcon)
        .id('dailyVerses')
        .child(S.document().schemaType('dailyVerses').documentId('dailyVerses').title('Word for today · 오늘의 말씀 번역')),
      S.documentTypeListItem('project').title('Works · 작품').icon(PlayIcon),
      S.documentTypeListItem('journalEntry').title('Journal · 글').icon(ComposeIcon),
      S.documentTypeListItem('albumItem').title('My Album · 사진').icon(ImagesIcon),
      S.documentTypeListItem('page').title('Pages · 그 밖의 페이지').icon(DocumentsIcon),
      S.divider(),
      S.listItem()
        .title('Site wording · 사이트 곳곳의 짧은 문구')
        .icon(TextIcon)
        .id('siteText')
        .child(S.document().schemaType('siteText').documentId('siteText').title('Site wording · 사이트 문구')),
      S.listItem()
        .title('Site Settings · 메뉴, 연락처, 바닥글')
        .icon(CogIcon)
        .id('siteSettings')
        .child(S.documentTypeList('siteSettings').title('Site Settings')),
      S.documentTypeListItem('activityLog').title('Activity Log · 기록').icon(ClockIcon),
    ])
