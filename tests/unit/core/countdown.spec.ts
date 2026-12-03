import { describe, expect, it } from 'vitest'
import {
  computeRemaining,
  formatCountdown,
  getCountdownAria,
  getCountdownClassNames,
  LH_COUNTDOWN_FORMAT_DEFAULT,
  parseCountdownFormat,
  splitDuration,
} from '../../../src/core/countdown'

describe('LhCountdown core', () => {
  it('splitDuration 拆分时长（含跨天与毫秒段）', () => {
    // 1 天 2 小时 3 分 4 秒 567 毫秒
    const ms = 86_400_000 + 2 * 3_600_000 + 3 * 60_000 + 4_000 + 567
    expect(splitDuration(ms)).toEqual({
      days: 1,
      hours: 2,
      minutes: 3,
      seconds: 4,
      milliseconds: 567,
    })
    // 负值 / 非法值按 0 处理
    expect(splitDuration(-100).days).toBe(0)
    expect(splitDuration(Number.NaN).milliseconds).toBe(0)
  })

  it('parseCountdownFormat 长令牌优先、字面量保留', () => {
    expect(parseCountdownFormat('HH:mm:ss')).toEqual(['HH', ':', 'mm', ':', 'ss'])
    expect(parseCountdownFormat('DD天HH时mm分ss秒')).toEqual([
      'DD',
      '天',
      'HH',
      '时',
      'mm',
      '分',
      'ss',
      '秒',
    ])
    // 未识别字符并入字面量段（如 'mm:s' 的 s 不是令牌）
    expect(parseCountdownFormat('mm:s')).toEqual(['mm', ':s'])
  })

  it('formatCountdown：默认 HH:mm:ss，无 DD 时小时承载总量（可超 24）', () => {
    // 50 小时 30 分 10 秒
    const ms = 50 * 3_600_000 + 30 * 60_000 + 10_000
    expect(formatCountdown(ms, LH_COUNTDOWN_FORMAT_DEFAULT)).toBe('50:30:10')
    // 带 DD 时小时回到 0-23 本位
    expect(formatCountdown(ms, 'DD天HH:mm:ss')).toBe('02天02:30:10')
  })

  it('formatCountdown：S 毫秒三位补零；负值全零', () => {
    expect(formatCountdown(1_500, 'ss:S')).toBe('01:500')
    expect(formatCountdown(-1, 'HH:mm:ss')).toBe('00:00:00')
  })

  it('computeRemaining 墙钟差值 + 钳制 ≥ 0', () => {
    expect(computeRemaining(10_000, 9_500)).toBe(500)
    expect(computeRemaining(10_000, 20_000)).toBe(0)
    expect(computeRemaining(Number.NaN, 0)).toBe(0)
  })

  it('类名与 aria（role=timer，可达名称兜底为格式化文案）', () => {
    expect(getCountdownClassNames({})).toEqual(['lh-countdown'])
    expect(getCountdownClassNames({ disabled: true })).toContain('lh-countdown--disabled')
    const aria = getCountdownAria({ formatted: '00:10' })
    expect(aria.role).toBe('timer')
    expect(aria['aria-label']).toBe('00:10')
    expect(getCountdownAria({ label: '距开抢', formatted: '00:10' })['aria-label']).toBe(
      '距开抢',
    )
  })
})
