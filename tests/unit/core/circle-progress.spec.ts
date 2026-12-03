import { describe, expect, it } from 'vitest'
import {
  clampPercent,
  degreesToRadians,
  drawCircleArc,
  drawCircleTrack,
  formatCircleText,
  formatPercentText,
  getCircleCircumference,
  getCircleDashArray,
  getCircleCenter,
  getCircleProgressAria,
  getCircleProgressClassNames,
  getCircleRadius,
  getCircleRotation,
  getArcPath,
  getStartRadians,
  percentToSweepAngle,
  resolveCircleColors,
  resolveCircleProgressProps,
} from '../../../src/core/circle-progress'
import { LH_CIRCLE_PROGRESS_DEFAULTS } from '../../../src/core/circle-progress'

/** 桩 canvas 2d 上下文（记录调用） */
function mockCtx() {
  const calls: string[] = []
  const gradient = { addColorStop: (offset: number, color: string) =>
    calls.push(`stop:${offset}:${color}`) }
  return {
    calls,
    ctx: {
      save: () => calls.push('save'),
      restore: () => calls.push('restore'),
      beginPath: () => calls.push('beginPath'),
      arc: (...args: number[]) => calls.push(`arc:${args.map(String).join(',')}`),
      stroke: () => calls.push('stroke'),
      createLinearGradient: () => {
        calls.push('gradient')
        return gradient
      },
      lineWidth: 0,
      strokeStyle: '',
      lineCap: '',
    } as unknown as CanvasRenderingContext2D,
  }
}

describe('几何换算', () => {
  it('getCircleRadius / getCircleCenter', () => {
    expect(getCircleRadius(120, 6)).toBe(57)
    expect(getCircleRadius(6, 120)).toBe(0)
    expect(getCircleCenter(120)).toEqual({ cx: 60, cy: 60 })
  })

  it('getCircleCircumference（复用 progress 口径）', () => {
    expect(getCircleCircumference(120, 6)).toBeCloseTo(2 * Math.PI * 57)
  })

  it('getCircleRotation：12 点钟口径 → SVG 3 点钟口径', () => {
    expect(getCircleRotation(0)).toBe(-90)
    expect(getCircleRotation(90)).toBe(0)
  })

  it('degreesToRadians / getStartRadians', () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI)
    expect(getStartRadians(0)).toBeCloseTo(-Math.PI / 2)
  })

  it('percentToSweepAngle：钳制 + 逆时针为负', () => {
    expect(percentToSweepAngle(50)).toBe(180)
    expect(percentToSweepAngle(50, false)).toBe(-180)
    expect(percentToSweepAngle(150)).toBe(360)
    expect(percentToSweepAngle(-10)).toBe(0)
  })
})

describe('getCircleDashArray', () => {
  it('50% → 半周长可见 + 全周长间隙', () => {
    const c = getCircleCircumference(120, 6)
    const { dasharray, dashoffset } = getCircleDashArray(c, 50)
    expect(dasharray).toBe(`${c / 2} ${c}`)
    expect(dashoffset).toBe(0)
  })

  it('0% / 100% / 越界钳制', () => {
    const c = getCircleCircumference(120, 6)
    expect(getCircleDashArray(c, 0).dasharray).toBe(`0 ${c}`)
    expect(getCircleDashArray(c, 100).dasharray).toBe(`${c} ${c}`)
    expect(getCircleDashArray(c, 120).dasharray).toBe(`${c} ${c}`)
  })
})

describe('getArcPath', () => {
  it('起笔 12 点钟方向（startDeg=0 → 顶部）', () => {
    const path = getArcPath(60, 60, 50, 0, 90)
    const [m, x1, y1] = path.split(' ')
    expect(m).toBe('M')
    expect(Number(x1)).toBeCloseTo(60)
    expect(Number(y1)).toBeCloseTo(10, 5)
    expect(path).toContain('A 50 50 0 0 1')
  })

  it('超过 180 度走大弧标记', () => {
    expect(getArcPath(60, 60, 50, 0, 90)).toContain(' 0 0 1 ')
    expect(getArcPath(60, 60, 50, 0, 270)).toContain(' 0 1 1 ')
  })
})

describe('resolveCircleColors', () => {
  it('单色字符串', () => {
    const r = resolveCircleColors('#f00')
    expect(r).toEqual({ isGradient: false, colors: ['#f00'], solid: '#f00' })
  })

  it('数组 ≥2 判定渐变', () => {
    const r = resolveCircleColors(['#f00', '#00f'])
    expect(r.isGradient).toBe(true)
    expect(r.colors).toEqual(['#f00', '#00f'])
    expect(r.solid).toBe('#f00')
  })

  it('数组去空 + 单元素降级单色', () => {
    expect(resolveCircleColors(['', '#f00']).isGradient).toBe(false)
    expect(resolveCircleColors(['', '']).colors).toEqual([])
  })

  it('未传 / 空串', () => {
    expect(resolveCircleColors(undefined)).toEqual({ isGradient: false, colors: [], solid: '' })
  })
})

describe('formatCircleText', () => {
  it('默认取整百分号 + 越界钳制', () => {
    expect(formatCircleText(33.6)).toBe('34%')
    expect(formatCircleText(150)).toBe('100%')
    expect(formatCircleText(-10)).toBe('0%')
  })

  it('format 优先 + 钳制', () => {
    expect(formatCircleText(50, (v) => `${v}/100`)).toBe('50/100')
    expect(formatCircleText(120, (v) => `${v}`)).toBe('100')
  })

  it('formatPercentText 同源（复用导出）', () => {
    expect(formatPercentText(12.5)).toBe('13%')
    expect(clampPercent(150)).toBe(100)
    expect(clampPercent(NaN)).toBe(0)
  })
})

describe('getCircleProgressClassNames', () => {
  it('默认根类名', () => {
    expect(getCircleProgressClassNames()).toEqual(['lh-circle-progress'])
  })

  it('showText=false 加 --no-text', () => {
    expect(getCircleProgressClassNames({ showText: false })).toEqual([
      'lh-circle-progress',
      'lh-circle-progress--no-text',
    ])
  })
})

describe('getCircleProgressAria', () => {
  it('role=progressbar + 值域 + 钳制', () => {
    expect(getCircleProgressAria({ percentage: 50 })).toEqual({
      role: 'progressbar',
      'aria-valuenow': 50,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
    })
    expect(getCircleProgressAria({ percentage: 150, label: '上传' })).toMatchObject({
      'aria-valuenow': 100,
      'aria-label': '上传',
    })
  })
})

describe('resolveCircleProgressProps', () => {
  it('默认值补齐 + percent 钳制', () => {
    expect(resolveCircleProgressProps({})).toEqual({
      percent: 0,
      size: 120,
      strokeWidth: 6,
      clockwise: true,
      startAngle: 0,
      showText: true,
      linecap: 'round',
    })
    expect(resolveCircleProgressProps({ modelValue: 200, size: 100, clockwise: false }).percent).toBe(100)
    expect(resolveCircleProgressProps({ linecap: 'butt' }).linecap).toBe('butt')
  })

  it('LH_CIRCLE_PROGRESS_DEFAULTS 对齐', () => {
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.size).toBe(120)
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.strokeWidth).toBe(6)
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.clockwise).toBe(true)
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.startAngle).toBe(0)
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.showText).toBe(true)
    expect(LH_CIRCLE_PROGRESS_DEFAULTS.linecap).toBe('round')
  })
})

describe('canvas 绘制（桩 ctx）', () => {
  it('drawCircleTrack：整圆描边 + 轨道色', () => {
    const { ctx, calls } = mockCtx()
    drawCircleTrack({ ctx, size: 120, strokeWidth: 6, color: '#eee' })
    expect(ctx.strokeStyle).toBe('#eee')
    expect(ctx.lineWidth).toBe(6)
    expect(calls).toContain('beginPath')
    expect(calls.some((c) => c.startsWith('arc:60,60,57,0,'))).toBe(true)
    expect(calls).toContain('stroke')
  })

  it('drawCircleArc：50% 半圆，顺时针', () => {
    const { ctx, calls } = mockCtx()
    drawCircleArc({ ctx, size: 120, strokeWidth: 6, percent: 50, colors: ['#f00'] })
    expect(ctx.strokeStyle).toBe('#f00')
    // 从 -PI/2 起笔，顺时针扫 180 度
    const arcCall = calls.find((c) => c.startsWith('arc:'))
    expect(arcCall).toBeDefined()
    const parts = arcCall!.split(':')[1].split(',')
    expect(Number(parts[3])).toBeCloseTo(-Math.PI / 2)
    expect(Number(parts[4])).toBeCloseTo(Math.PI / 2)
    expect(parts[5]).toBe('false')
  })

  it('drawCircleArc：逆时针走 counterclockwise', () => {
    const { ctx, calls } = mockCtx()
    drawCircleArc({ ctx, size: 120, strokeWidth: 6, percent: 50, colors: ['#f00'], clockwise: false })
    const arcCall = calls.find((c) => c.startsWith('arc:'))
    const parts = arcCall!.split(':')[1].split(',')
    expect(Number(parts[3])).toBeCloseTo(-Math.PI - Math.PI / 2)
    expect(Number(parts[4])).toBeCloseTo(-Math.PI / 2)
    expect(parts[5]).toBe('true')
  })

  it('drawCircleArc：渐变色组 → createLinearGradient + 颜色站', () => {
    const { ctx, calls } = mockCtx()
    drawCircleArc({ ctx, size: 120, strokeWidth: 6, percent: 80, colors: ['#f00', '#00f'] })
    expect(calls).toContain('gradient')
    expect(calls).toContain('stop:0:#f00')
    expect(calls).toContain('stop:1:#00f')
  })

  it('drawCircleArc：空色组不绘制', () => {
    const { ctx, calls } = mockCtx()
    drawCircleArc({ ctx, size: 120, strokeWidth: 6, percent: 80, colors: [] })
    expect(calls).not.toContain('stroke')
  })

  it('startAngle 起笔偏移（90 度 → 3 点钟方向起笔）', () => {
    const { ctx, calls } = mockCtx()
    drawCircleArc({
      ctx,
      size: 120,
      strokeWidth: 6,
      percent: 25,
      colors: ['#f00'],
      startAngle: 90,
    })
    const arcCall = calls.find((c) => c.startsWith('arc:'))
    const args = arcCall!.split(':')[1].split(',').map(Number)
    expect(args[3]).toBeCloseTo(0)
    expect(args[4]).toBeCloseTo(Math.PI / 2)
  })
})
