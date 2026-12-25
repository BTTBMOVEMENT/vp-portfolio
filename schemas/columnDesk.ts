import {UserIcon} from '@sanity/icons'
import {defineField, defineType} from 'sanity'
import defaults from '../sanity/columnDefaults.json'

const wording = (name: 'en' | 'ko', title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    initialValue: defaults[name],
    options: {collapsible: false},
    fields: [
      defineField({name: 'name', title: '칼럼란 이름', type: 'string'}),
      defineField({name: 'byline', title: '글쓴이 이름', type: 'string'}),
      defineField({name: 'about', title: '이름 아래 한 줄 소개', type: 'string'}),
      defineField({name: 'earlier', title: '지난 칼럼 묶음의 제목', type: 'string'}),
      defineField({name: 'empty', title: '지난 칼럼이 아직 없을 때', type: 'string'}),
    ],
  })

/** The fixed wording around the columns: the name of the column, the writer, the small labels. */
export default defineType({
  name: 'columnDesk',
  title: 'Column heading',
  type: 'document',
  icon: UserIcon,
  fields: [
    wording('en', 'English'),
    wording('ko', '한국어'),
    defineField({name: 'portrait', title: '글쓴이 사진 (없어도 됩니다)', type: 'image', options: {hotspot: true}}),
  ],
  preview: {prepare: () => ({title: 'Column heading · 칼럼란 이름과 글쓴이'})},
})
