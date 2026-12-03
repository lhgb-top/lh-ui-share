import { describe, expect, it } from 'vitest'
import {
  getNoticeBarAria,
  getNoticeBarClassNames,
  noticeLoopText,
  noticeRollDurationMs,
  resolveNoticeBarProps,
  shouldRollNotice,
  splitNoticeLines,
} from '../../../src/core/notice-bar'
import { LH_NOTICE_BAR_DEFAULTS } from '../../../src/core/notice-bar'

describe('resolveNoticeBarProps', () => {
  it('默认 mode=roll speed=60 delay=1000 closeable=false', () => {
    expect(resolveNoticeBarProps({})).toMatchObject({
      mode: 'roll',
      speed: 60,
      delay: 1000,
      closeable: false,
    })
  })

  it('显式值透传', () => {
    expect(
      resolveNoticeBarProps({ mode: 'none', speed: 100, delay: 500, closeable: true, leftIcon: 'horn' }),
    ).toMatchObject({ mode: 'none', speed: 100, delay: 500, closeable: true, leftIcon: 'horn' })
  })
})

describe('splitNoticeLines', () => {
  it('undefined / 空串 → []', () => {
    expect(splitNoticeLines(undefined)).toEqual([])
    expect(splitNoticeLines('')).toEqual([])
  })

  it('单行原样（去首尾空白）', () => {
    expect(splitNoticeLines('  系统公告  ')).toEqual(['系统公告'])
  })

  it('多行拆分并滤空行保序', () => {
    expect(splitNoticeLines('第一条\n\n  \n第二条\n第三条')).toEqual(['第一条', '第二条', '第三条'])
  })
})

describe('shouldRollNotice', () => {
  it('mode=none 不滚', () => {
    expect(shouldRollNotice('none', 500, 300)).toBe(false)
  })

  it('内容宽度 <= 0 不滚（无法度量）', () => {
    expect(shouldRollNotice('roll', 0, 300)).toBe(false)
  })

  it('溢出即滚', () => {
    expect(shouldRollNotice('roll', 500, 300)).toBe(true)
  })

  it('未溢出不滚', () => {
    expect(shouldRollNotice('roll', 200, 300)).toBe(false)
  })

  it('容器宽度未知（0）按溢出处理', () => {
    expect(shouldRollNotice('roll', 500, 0)).toBe(true)
  })

  it('恰好相等不滚', () => {
    expect(shouldRollNotice('roll', 300, 300)).toBe(false)
  })
})

describe('noticeRollDurationMs', () => {
  it('时长 = (内容宽 + 容器宽) / 速率，向上取整', () => {
    // (500 + 300) / 60 = 13.33s → 13334ms
    expect(noticeRollDurationMs(500, 300, 60)).toBe(13334)
  })

  it('speed<=0 回退默认 60', () => {
    expect(noticeRollDurationMs(120, 0, 0)).toBe(Math.ceil((120 / 60) * 1000))
    expect(noticeRollDurationMs(120, 0, -5)).toBe(Math.ceil((120 / 60) * 1000))
  })

  it('未传 speed 用默认', () => {
    expect(noticeRollDurationMs(60, 0)).toBe(1000)
  })

  it('宽度为 0 时防 0 除（距离至少 1）', () => {
    expect(noticeRollDurationMs(0, 0, 60)).toBe(Math.ceil((1 / 60) * 1000))
  })
})

describe('noticeLoopText', () => {
  it('溢出/容器未知时复制一份（含间隔）', () => {
    expect(noticeLoopText('公告', 500, 300)).toBe('公告\u00A0\u00A0公告')
    expect(noticeLoopText('公告', 500, 0)).toBe('公告\u00A0\u00A0公告')
  })

  it('未溢出时原文不复制', () => {
    expect(noticeLoopText('短公告', 100, 300)).toBe('短公告')
  })

  it('空文案 → 空串', () => {
    expect(noticeLoopText('', 500, 300)).toBe('')
  })
})

describe('getNoticeBarClassNames', () => {
  it('默认仅根类名', () => {
    expect(getNoticeBarClassNames({})).toEqual(['lh-notice-bar'])
  })

  it('roll 加 --rollable', () => {
    expect(getNoticeBarClassNames({ mode: 'roll' })).toContain('lh-notice-bar--rollable')
  })

  it('closeable 加 --closeable', () => {
    expect(getNoticeBarClassNames({ closeable: true })).toContain('lh-notice-bar--closeable')
  })
})

describe('getNoticeBarAria', () => {
  it('自定义标签优先', () => {
    expect(getNoticeBarAria('系统公告')).toBe('系统公告')
  })

  it('无自定义回退固定标识', () => {
    expect(getNoticeBarAria()).toBe('lh-notice-bar')
  })
})

describe('LH_NOTICE_BAR_DEFAULTS', () => {
  it('四项默认值', () => {
    expect(LH_NOTICE_BAR_DEFAULTS).toEqual({ mode: 'roll', speed: 60, delay: 1000, closeable: false })
  })
})
