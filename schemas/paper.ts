import {BookIcon, BulbOutlineIcon, CalendarIcon, DocumentTextIcon, TextIcon, TagIcon, UsersIcon} from '@sanity/icons'
import {defineArrayMember, defineField, defineType, type FieldDefinition} from 'sanity'
import {PAPER_TEXT, PAPER_TEXT_GROUPS} from '../sanity/paperText'

type Extra = Partial<Pick<FieldDefinition, 'group' | 'description'>>

/** One text in both languages. `rows` makes it a box for longer writing. */
const both = (name: string, title: string, rows = 0, extra: Extra = {}) =>
  defineField({
    name,
    title,
    ...extra,
    type: 'object',
    options: {collapsible: false, columns: rows ? 1 : 2},
    fields: [
      defineField({name: 'en', title: 'English', ...(rows ? {type: 'text', rows} : {type: 'string'})}),
      defineField({name: 'ko', title: '한국어', ...(rows ? {type: 'text', rows} : {type: 'string'})}),
    ],
  })

/** Words of a text explained one by one. */
const terms = (title: string) =>
  defineField({
    name: 'terms',
    title,
    description: '두세 개가 지면에 알맞습니다.',
    type: 'array',
    of: [
      defineArrayMember({
        type: 'object',
        name: 'term',
        fields: [both('word', '낱말'), both('text', '풀이', 3)],
        preview: {select: {title: 'word.ko', subtitle: 'text.ko'}},
      }),
    ],
  })

const hidden = (what: string) =>
  defineField({name: 'hidden', title: `신문에서 빼기`, description: `켜면 이 ${what}이 신문에 나오지 않습니다.`, type: 'boolean', initialValue: false})

const webAddress = (name: string, title: string, description?: string) =>
  defineField({name, title, description, type: 'url', validation: (Rule) => Rule.uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']})})

/** A picture with its caption. It stands under the title. */
const photo = (title = '사진 (없어도 됩니다)', extra: Extra = {}, name = 'photo') =>
  defineField({
    name,
    title,
    description: '직접 찍었거나 써도 된다고 허락받은 사진을 넣습니다. 끌어다 놓거나 Upload를 누릅니다.',
    ...extra,
    type: 'image',
    options: {hotspot: true},
    fields: [
      both('caption', '사진 설명'),
      defineField({name: 'credit', title: '사진 출처', type: 'string'}),
      defineField({
        name: 'tone',
        title: '사진 색',
        type: 'string',
        options: {list: [{title: '옛날 신문처럼 흑백', value: 'press'}, {title: '원래 색 그대로', value: 'plain'}], layout: 'radio', direction: 'horizontal'},
        initialValue: 'press',
      }),
    ],
  })

const isArt = (type: string) => ({parent}: {parent?: {type?: string}}) => parent?.type !== type

/** The large figures, book lists and lines that stand where a picture would. */
const art = defineField({
  name: 'art',
  title: '큰 숫자나 목록 (없어도 됩니다)',
  type: 'object',
  options: {collapsible: false},
  fields: [
    defineField({
      name: 'type',
      title: '무엇을 넣을까요',
      type: 'string',
      options: {list: [{title: '큰 숫자', value: 'figure'}, {title: '책 목록', value: 'books'}, {title: '연도와 글귀', value: 'lines'}], layout: 'radio', direction: 'horizontal'},
    }),
    defineField({name: 'value', title: '큰 숫자 (120 처럼)', type: 'string', hidden: isArt('figure')}),
    {...both('label', '숫자 옆의 설명'), hidden: isArt('figure')},
    defineField({
      name: 'books',
      title: '책',
      type: 'array',
      hidden: isArt('books'),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'paperBook',
          fields: [defineField({name: 'title', title: '책 이름', type: 'string'}), defineField({name: 'by', title: '지은이', type: 'string'}), both('note', '한 줄 설명')],
          preview: {select: {title: 'title', subtitle: 'by'}},
        }),
      ],
    }),
    defineField({
      name: 'lines',
      title: '글귀',
      type: 'array',
      hidden: isArt('lines'),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'paperLine',
          fields: [defineField({name: 'year', title: '연도', type: 'string'}), defineField({name: 'text', title: '글귀', type: 'string'}), defineField({name: 'by', title: '누가', type: 'string'})],
          preview: {select: {title: 'text', subtitle: 'year'}},
        }),
      ],
    }),
  ],
})

/** The fixed words of the newspaper. */
export const paperText = defineType({
  name: 'paperText',
  title: 'Newspaper wording',
  type: 'document',
  icon: TextIcon,
  groups: PAPER_TEXT_GROUPS.map((g, i) => ({name: g.name, title: g.title, default: i === 0})),
  fields: [
    ...PAPER_TEXT.map(([group, name, where, en, ko]) => ({
      ...both(name, where, Math.max(en.length, ko.length) > 70 ? 3 : 0, {group}),
      initialValue: {en, ko},
    })),
    photo('마지막 면 사진 (없어도 됩니다)', {group: 'back'}, 'backPhoto'),
  ],
  preview: {prepare: () => ({title: 'Newspaper wording · 신문의 고정 문구'})},
})

/** Changes to one story of the day's paper. */
export const paperStory = defineType({
  name: 'paperStory',
  title: 'Story',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    both('kicker', '제목 위 작은 글'),
    both('title', '제목'),
    both('deck', '부제 (없어도 됩니다)'),
    photo(),
    art,
    defineField({name: 'hideArt', title: '큰 숫자나 목록 빼기', description: '켜면 큰 숫자나 목록이 신문에 나오지 않습니다.', type: 'boolean', initialValue: false}),
    defineField({
      name: 'body',
      title: '본문',
      description: '한 칸이 한 문단입니다.',
      type: 'object',
      options: {collapsible: false},
      fields: [
        defineField({name: 'en', title: 'English', type: 'array', of: [defineArrayMember({type: 'text', rows: 5})]}),
        defineField({name: 'ko', title: '한국어', type: 'array', of: [defineArrayMember({type: 'text', rows: 5})]}),
      ],
    }),
    defineField({
      name: 'source',
      title: '원문',
      type: 'object',
      fields: [
        defineField({name: 'name', title: '매체 이름', type: 'string'}),
        webAddress('url', '원문 주소'),
        defineField({name: 'date', title: '원문 날짜 (2026-12-24 처럼)', type: 'string'}),
      ],
    }),
    defineField({
      name: 'video',
      title: '유튜브 영상 (없어도 됩니다)',
      type: 'object',
      fields: [
        defineField({name: 'id', title: '유튜브 주소', type: 'string'}),
        both('title', '영상 제목'),
        defineField({name: 'channel', title: '채널 이름', type: 'string'}),
      ],
    }),
    defineField({name: 'edition', title: '실린 날', type: 'string', readOnly: true, hidden: true}),
  ],
  preview: {select: {title: 'title.ko', subtitle: 'edition', media: 'photo'}},
})

/** A passage from Calvin or Bavinck. */
export const paperVoice = defineType({
  name: 'paperVoice',
  title: 'Calvin & Bavinck',
  type: 'document',
  icon: BulbOutlineIcon,
  fields: [
    both('who', '이름과 연대'),
    both('title', '제목'),
    both('quote', '인용'),
    both('text', '설명', 6),
    both('ref', '출처'),
    webAddress('url', '출처 주소'),
    photo(),
  ],
  preview: {select: {title: 'title.ko', subtitle: 'who.ko'}},
})

/** A group working in film, art or music. */
export const paperGroup = defineType({
  name: 'paperGroup',
  title: 'Group',
  type: 'document',
  icon: UsersIcon,
  fields: [
    both('name', '단체 이름'),
    both('place', '있는 곳'),
    both('about', '무슨 일을 하는지', 4),
    photo('단체 사진이나 로고 (없어도 됩니다)'),
    both('give', '후원 안내 (계좌 등)'),
    webAddress('giveUrl', '후원 페이지 주소'),
    webAddress('url', '누리집 주소'),
    defineField({name: 'email', title: '이메일', type: 'string'}),
    defineField({name: 'phone', title: '전화', type: 'string'}),
    both('address', '주소'),
    hidden('단체'),
  ],
  preview: {select: {title: 'name.ko', subtitle: 'place.ko'}},
})

/** An advertisement. It appears between its two dates. */
export const paperAd = defineType({
  name: 'paperAd',
  title: 'Advertisement',
  type: 'document',
  icon: TagIcon,
  fields: [
    both('title', '광고 제목'),
    both('text', '광고 글', 3),
    both('button', '버튼 글자'),
    webAddress('url', '버튼을 누르면 갈 주소'),
    defineField({
      name: 'image',
      title: '광고 그림 (광고주가 준 것)',
      description: '넣으면 그림이 위에 나오고 글이 아래에 나옵니다.',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'size',
      title: '크기',
      type: 'string',
      options: {list: [{title: '온 폭', value: 'full'}, {title: '반 폭', value: 'half'}], layout: 'radio', direction: 'horizontal'},
      initialValue: 'half',
    }),
    defineField({name: 'from', title: '싣기 시작하는 날 (비우면 바로)', type: 'date'}),
    defineField({name: 'until', title: '마지막 날 (비우면 계속)', type: 'date'}),
    defineField({name: 'house', title: '신문이 직접 낸 알림', description: '끄면 “광고”라고 표시합니다.', type: 'boolean', initialValue: false}),
    hidden('광고'),
  ],
  preview: {select: {title: 'title.ko', subtitle: 'until', media: 'image'}},
})

/** One week of the Westminster Standards. */
export const studyWeek = defineType({
  name: 'studyWeek',
  title: 'Westminster week',
  type: 'document',
  icon: BookIcon,
  fields: [
    both('question', '소요리문답 물음', 2),
    both('answer', '소요리문답 답', 4),
    both('proofs', '성경 근거'),
    photo('소요리문답 면의 사진 (없어도 됩니다)'),
    both('guide', '소요리문답 해설', 8),
    terms('소요리문답 낱말 풀이'),
    both('note', '함께 생각하기', 4),
    defineField({
      name: 'confession',
      title: '신앙고백서',
      type: 'object',
      options: {collapsible: false},
      fields: [
        defineField({name: 'chapter', title: '장', type: 'number'}),
        defineField({name: 'section', title: '절', type: 'number'}),
        both('title', '장 제목'),
        both('text', '본문', 8),
        photo('신앙고백서 면의 사진 (없어도 됩니다)'),
        both('guide', '신앙고백서 해설', 8),
        terms('신앙고백서 낱말 풀이'),
      ],
    }),
  ],
  preview: {select: {title: 'question.ko', subtitle: 'question.en'}},
})

const reference = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    options: {columns: 3},
    fields: [
      defineField({name: 'en', title: 'English', type: 'string'}),
      defineField({name: 'ko', title: '한국어', type: 'string'}),
      defineField({name: 'href', title: '성경 읽기 주소 (/bible/genesis/1)', type: 'string'}),
    ],
  })

const lesson = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    group: name,
    options: {collapsible: false},
    fields: [
      photo('이 면의 사진 (없어도 됩니다)'),
      defineField({
        name: 'words',
        title: '세 단어',
        type: 'array',
        validation: (Rule) => Rule.max(3),
        of: [
          defineArrayMember({
            type: 'object',
            name: 'studyWord',
            fields: [
              defineField({name: 'level', title: '수준', type: 'string', options: {list: [{title: '기초', value: 'basic'}, {title: '중급', value: 'intermediate'}, {title: '고급', value: 'advanced'}], layout: 'radio', direction: 'horizontal'}}),
              defineField({name: 'word', title: '단어', type: 'string'}),
              defineField({name: 'translit', title: '로마자 읽기', type: 'string'}),
              defineField({name: 'read', title: '한글 읽기', type: 'string'}),
              defineField({name: 'en', title: '뜻 (영어)', type: 'string'}),
              defineField({name: 'ko', title: '뜻 (한국어)', type: 'string'}),
              defineField({name: 'times', title: '성경에 나오는 횟수', type: 'number'}),
              reference('verse', '이 단어가 나오는 구절'),
              both('note', '주석: 단어의 짜임, 어원, 문화', 5),
              defineField({
                name: 'origin',
                title: '어원 (헬라어 단어에만)',
                type: 'object',
                options: {collapsible: true, collapsed: true},
                fields: [
                  defineField({name: 'kind', title: '어디서 온 말인지', type: 'string', options: {list: [{title: '물려받은 말', value: 'root'}, {title: '헬라어 안에서 만든 말', value: 'greek'}, {title: '헬라어 이전의 말', value: 'pre'}, {title: '빌려 온 말', value: 'loan'}, {title: '밝혀지지 않음', value: 'unknown'}]}}),
                  both('kin', '다른 언어의 친척'),
                  both('text', '어원 이야기', 3),
                ],
              }),
              both('bond', '다른 언어의 단어와 어떻게 이어지는지'),
              defineField({name: 'mate', title: '짝이 되는 단어 (다른 언어)', type: 'string', description: '한쪽 언어에만 있는 단어면 비워 둡니다.'}),
            ],
            preview: {select: {title: 'word', subtitle: 'ko'}},
          }),
        ],
      }),
      defineField({
        name: 'grammar',
        title: '문법',
        type: 'object',
        options: {collapsible: false},
        fields: [
          both('title', '제목'),
          both('body', '설명', 4),
          defineField({name: 'text', title: '보기 (원어)', type: 'string'}),
          both('meaning', '보기의 뜻'),
          reference('ref', '보기의 성경 구절'),
        ],
      }),
    ],
  })

/** One day of Hebrew and Greek. */
export const studyDay = defineType({
  name: 'studyDay',
  title: 'Hebrew & Greek day',
  type: 'document',
  icon: CalendarIcon,
  groups: [{name: 'hebrew', title: '히브리어', default: true}, {name: 'greek', title: '헬라어'}],
  fields: [lesson('hebrew', '히브리어'), lesson('greek', '헬라어')],
  preview: {select: {title: 'hebrew.grammar.title.ko', subtitle: 'greek.grammar.title.ko'}},
})

export const paperTypes = [paperText, paperStory, paperVoice, paperGroup, paperAd, studyWeek, studyDay]
