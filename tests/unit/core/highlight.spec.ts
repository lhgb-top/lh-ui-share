import { describe, expect, it } from 'vitest'
import {
  countHighlightHits,
  getHighlightAria,
  getHighlightClassNames,
  normalizeKeywords,
  resolveHighlightProps,
  splitByKeywords,
  truncateHighlightContent,
} from '../../../src/core/highlight'

describe('normalizeKeywords', () => {
  it('字符串形态归一为单元素数组', () => {
    expect(normalizeKeywords('lh')).toEqual(['lh'])
  })

  it('去空 + 去重 + 长度降序（最长匹配优先）', () => {
    expect(normalizeKeywords(['', '  ', 'lh', 'lh-ui', 'lh'])).toEqual(['lh-ui', 'lh'])
  })

  it('未传 / 空数组返回空数组', () => {
    expect(normalizeKeywords(undefined)).toEqual([])
    expect(normalizeKeywords([])).toEqual([])
  })

  it('大小写敏感去重键不同（归一时保留首次出现形态）', () => {
    expect(normalizeKeywords(['Lh', 'lh'], true)).toEqual(['Lh', 'lh'])
    expect(normalizeKeywords(['Lh', 'lh'], false)).toEqual(['Lh'])
    expect(normalizeKeywords(['lh', 'Lh'], false)).toEqual(['lh'])
  })
})

describe('truncateHighlightContent', () => {
  it('maxLength<=0 不截断', () => {
    expect(truncateHighlightContent('一二三', 0)).toBe('一二三')
    expect(truncateHighlightContent('一二三', -1)).toBe('一二三')
    expect(truncateHighlightContent('一二三', undefined)).toBe('一二三')
  })

  it('超长截断并追加省略号', () => {
    expect(truncateHighlightContent('一二三四五', 3)).toBe('一二三…')
    expect(truncateHighlightContent('一二三', 3)).toBe('一二三')
  })
})

describe('splitByKeywords', () => {
  const content = 'lh-ui 是跨端组件库，lh-ui 家族八仓齐发'

  it('单关键词：普通文本与命中段交替', () => {
    const segs = splitByKeywords(content, 'lh-ui')
    expect(segs).toEqual([
      { text: 'lh-ui', hit: true, keyword: 'lh-ui', index: 0 },
      { text: ' 是跨端组件库，', hit: false },
      { text: 'lh-ui', hit: true, keyword: 'lh-ui', index: 0 },
      { text: ' 家族八仓齐发', hit: false },
    ])
  })

  it('大小写归一匹配（默认），原样输出命中文本', () => {
    const segs = splitByKeywords('Lh-UI 家族', 'lh-ui')
    expect(segs[0]).toEqual({ text: 'Lh-UI', hit: true, keyword: 'lh-ui', index: 0 })
    expect(segs[1]).toEqual({ text: ' 家族', hit: false })
  })

  it('caseSensitive=true 时大小写不归一', () => {
    const segs = splitByKeywords('Lh-UI 家族 lh-ui', 'lh-ui', { caseSensitive: true })
    expect(segs).toEqual([
      { text: 'Lh-UI 家族 ', hit: false },
      { text: 'lh-ui', hit: true, keyword: 'lh-ui', index: 0 },
    ])
  })

  it('多关键词：重叠取最长匹配', () => {
    const segs = splitByKeywords('lh-ui 组件', ['lh', 'lh-ui'])
    expect(segs[0]).toMatchObject({ text: 'lh-ui', keyword: 'lh-ui' })
    expect(segs[1]).toEqual({ text: ' 组件', hit: false })
  })

  it('非重叠扫描：命中段不参与后续匹配', () => {
    const segs = splitByKeywords('aaa', ['aa'])
    expect(segs).toEqual([
      { text: 'aa', hit: true, keyword: 'aa', index: 0 },
      { text: 'a', hit: false },
    ])
  })

  it('正则元字符按字面量匹配（转义）', () => {
    const segs = splitByKeywords('a.c*d', ['a.c', '*'])
    expect(segs).toEqual([
      { text: 'a.c', hit: true, keyword: 'a.c', index: 0 },
      { text: '*', hit: true, keyword: '*', index: 1 },
      { text: 'd', hit: false },
    ])
    expect(countHighlightHits(segs)).toBe(2)
  })

  it('元字符关键词命中（前缀位）', () => {
    expect(splitByKeywords('$100 一百', '$')[0]).toMatchObject({
      text: '$',
      hit: true,
      keyword: '$',
    })
  })

  it('无关键词：整段普通文本', () => {
    expect(splitByKeywords(content, undefined)).toEqual([{ text: content, hit: false }])
    expect(splitByKeywords(content, [])).toEqual([{ text: content, hit: false }])
  })

  it('空内容返回空数组', () => {
    expect(splitByKeywords('', 'lh')).toEqual([])
  })

  it('无命中：整段普通文本 + index 不出现', () => {
    const segs = splitByKeywords(content, 'xyz')
    expect(segs).toEqual([{ text: content, hit: false }])
  })

  it('maxLength 截断在切分前进行', () => {
    const segs = splitByKeywords('lh-ui 家族八仓', '家族', { maxLength: 7 })
    expect(segs).toEqual([{ text: 'lh-ui 家…', hit: false }])
  })

  it('多关键词 index 对应去重后排序列表', () => {
    const segs = splitByKeywords('lh-ui 与 lh', ['lh', 'lh-ui'])
    const hits = segs.filter((s) => s.hit)
    // 排序后 ['lh-ui', 'lh'] → lh-ui:index 0, lh:index 1
    expect(hits.map((h) => [h.keyword, h.index])).toEqual([
      ['lh-ui', 0],
      ['lh', 1],
    ])
  })
})

describe('countHighlightHits', () => {
  it('统计命中段数', () => {
    expect(countHighlightHits(splitByKeywords('lh-ui 与 lh-ui', 'lh-ui'))).toBe(2)
    expect(countHighlightHits(splitByKeywords('普通文本', 'x'))).toBe(0)
  })
})

describe('getHighlightClassNames', () => {
  it('默认根类名', () => {
    expect(getHighlightClassNames()).toEqual(['lh-highlight'])
  })

  it('无命中加 --plain 修饰', () => {
    expect(getHighlightClassNames({ hasHits: false })).toEqual([
      'lh-highlight',
      'lh-highlight--plain',
    ])
    expect(getHighlightClassNames({ hasHits: true })).toEqual(['lh-highlight'])
  })
})

describe('getHighlightAria', () => {
  it('自定义优先 / 内容前 40 字摘要兜底', () => {
    expect(getHighlightAria('搜索结果', '内容')).toBe('搜索结果')
    expect(getHighlightAria(undefined, '一二三四五六')).toBe('一二三四五六')
    expect(getHighlightAria(undefined, undefined)).toBe('')
  })
})

describe('resolveHighlightProps', () => {
  it('content 归一为字符串，默认值补齐', () => {
    const resolved = resolveHighlightProps({
      content: '文本',
      keywords: ['a'],
    })
    expect(resolved).toEqual({
      content: '文本',
      keywords: ['a'],
      caseSensitive: false,
      maxLength: undefined,
    })
    expect(resolveHighlightProps({ content: undefined as unknown as string }).content).toBe('')
  })
})
