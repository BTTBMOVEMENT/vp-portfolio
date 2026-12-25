import {EditIcon, HighlightIcon} from '@sanity/icons'
import type {ReactNode} from 'react'
import {defineArrayMember, defineField, defineType} from 'sanity'

type Shown = {children?: ReactNode}
const Centered = ({children}: Shown) => <div style={{textAlign: 'center'}}>{children}</div>
const Lead = ({children}: Shown) => <div style={{fontSize: '1.3em', lineHeight: 1.45}}>{children}</div>
const Verse = ({children}: Shown) => <div style={{fontStyle: 'italic', paddingLeft: '2em'}}>{children}</div>
const Shout = ({children}: Shown) => <div style={{fontSize: '1.7em', fontWeight: 700, lineHeight: 1.2, textAlign: 'center'}}>{children}</div>
const Red = ({children}: Shown) => <span style={{color: '#a3341c'}}>{children}</span>
const Mark = ({children}: Shown) => <mark style={{background: '#ecd48a', color: 'inherit'}}>{children}</mark>
const Large = ({children}: Shown) => <span style={{fontSize: '1.35em'}}>{children}</span>
const Small = ({children}: Shown) => <span style={{fontSize: '0.82em'}}>{children}</span>

/** The body of a column: everything the writer may put on the page, in any order. */
export const columnBody = defineType({
  name: 'columnBody',
  title: '칼럼 본문',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        {title: '본문', value: 'normal'},
        {title: '큰 첫 문단', value: 'lead', component: Lead},
        {title: '큰 제목', value: 'h2'},
        {title: '작은 제목', value: 'h3'},
        {title: '인용', value: 'blockquote'},
        {title: '가운데 큰 글', value: 'shout', component: Shout},
        {title: '가운데 정렬', value: 'center', component: Centered},
        {title: '시 · 성경 구절', value: 'verse', component: Verse},
      ],
      lists: [
        {title: '점 목록', value: 'bullet'},
        {title: '번호 목록', value: 'number'},
      ],
      marks: {
        decorators: [
          {title: '굵게', value: 'strong'},
          {title: '기울임', value: 'em'},
          {title: '밑줄', value: 'underline'},
          {title: '취소선', value: 'strike-through'},
          {title: '형광펜', value: 'highlight', icon: HighlightIcon, component: Mark},
          {title: '붉은 글자', value: 'red', icon: () => <b style={{color: '#a3341c'}}>가</b>, component: Red},
          {title: '크게', value: 'large', icon: () => <b>가+</b>, component: Large},
          {title: '작게', value: 'small', icon: () => <small>가-</small>, component: Small},
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: '링크',
            fields: [
              defineField({
                name: 'href',
                title: '주소',
                type: 'url',
                validation: (Rule) => Rule.uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']}).required(),
              }),
            ],
          },
        ],
      },
    }),
    defineArrayMember({
      type: 'image',
      title: '사진',
      options: {hotspot: true},
      fields: [
        defineField({name: 'caption', title: '사진 설명', type: 'string'}),
        defineField({name: 'credit', title: '사진 출처', type: 'string'}),
        defineField({
          name: 'tone',
          title: '사진 색',
          type: 'string',
          options: {list: [{title: '옛날 신문처럼 흑백', value: 'press'}, {title: '원래 색 그대로', value: 'plain'}], layout: 'radio'},
          initialValue: 'press',
        }),
      ],
    }),
    defineArrayMember({
      type: 'object',
      name: 'columnFilm',
      title: '유튜브 영상',
      fields: [
        defineField({name: 'url', title: '유튜브 주소', description: '영상 주소를 그대로 붙여 넣습니다.', type: 'url', validation: (Rule) => Rule.required()}),
        defineField({name: 'caption', title: '영상 설명', type: 'string'}),
      ],
      preview: {select: {title: 'caption', subtitle: 'url'}},
    }),
    defineArrayMember({
      type: 'object',
      name: 'columnRule',
      title: '구분선',
      fields: [
        defineField({
          name: 'mark',
          title: '모양',
          type: 'string',
          options: {list: [{title: '가는 줄', value: 'line'}, {title: '두 줄', value: 'double'}, {title: '별 셋', value: 'stars'}], layout: 'radio'},
          initialValue: 'stars',
        }),
      ],
      preview: {prepare: () => ({title: '구분선'})},
    }),
  ],
})

const version = (name: string, title: string, description: string) =>
  defineField({
    name,
    title,
    description,
    type: 'object',
    group: name,
    options: {collapsible: false},
    fields: [
      defineField({name: 'title', title: '제목', type: 'string'}),
      defineField({name: 'deck', title: '부제 (없어도 됩니다)', type: 'text', rows: 2}),
      defineField({name: 'body', title: '본문', type: 'columnBody'}),
    ],
  })

/** One column by the owner of the paper. */
export default defineType({
  name: 'column',
  title: 'Column',
  type: 'document',
  icon: EditIcon,
  groups: [
    {name: 'en', title: 'English', default: true},
    {name: 'ko', title: '한국어'},
    {name: 'look', title: '모양과 발행'},
  ],
  fields: [
    version('en', 'English', '한 언어만 써도 됩니다. 비워 둔 쪽을 고른 독자에게는 쓰신 언어의 글이 나옵니다.'),
    version('ko', '한국어', '한 언어만 써도 됩니다. 비워 둔 쪽을 고른 독자에게는 쓰신 언어의 글이 나옵니다.'),
    defineField({
      name: 'publishAt',
      title: '실을 날짜',
      description: '신문에 찍히는 날짜입니다. 칼럼은 이 날짜의 신문에만 실리고, 다음 날부터는 지난 칼럼이 됩니다. 앞으로 올 날짜를 넣고 Publish 하면 그날 신문에 나옵니다.',
      type: 'datetime',
      group: 'look',
      initialValue: () => new Date().toISOString(),
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'onFront',
      title: '1면에 알리기',
      description: '켜 두면 신문 첫 장에 제목이 함께 나옵니다.',
      type: 'boolean',
      group: 'look',
      initialValue: true,
    }),
    defineField({
      name: 'titleSize',
      title: '제목 크기',
      type: 'string',
      group: 'look',
      options: {list: [{title: '아주 크게', value: 'huge'}, {title: '크게', value: 'large'}, {title: '조용하게', value: 'quiet'}], layout: 'radio', direction: 'horizontal'},
      initialValue: 'large',
    }),
    defineField({
      name: 'setting',
      title: '본문 짜기',
      type: 'string',
      group: 'look',
      options: {list: [{title: '두 단', value: 'two'}, {title: '넓게 한 단', value: 'one'}], layout: 'radio', direction: 'horizontal'},
      initialValue: 'two',
    }),
    defineField({
      name: 'dropCap',
      title: '첫 글자 크게',
      type: 'boolean',
      group: 'look',
      initialValue: true,
    }),
  ],
  validation: (Rule) =>
    Rule.custom((doc) => {
      const d = doc as {en?: {title?: string}; ko?: {title?: string}} | undefined
      return d?.en?.title || d?.ko?.title ? true : '영어나 한국어 가운데 한 쪽에는 제목이 있어야 합니다.'
    }),
  orderings: [{title: '최근 것부터', name: 'recent', by: [{field: 'publishAt', direction: 'desc'}]}],
  preview: {
    select: {en: 'en.title', ko: 'ko.title', at: 'publishAt'},
    prepare: ({en, ko, at}) => ({title: ko || en || '제목 없는 칼럼', subtitle: at ? new Date(at).toLocaleDateString('ko-KR') : ''}),
  },
})
