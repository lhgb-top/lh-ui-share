/**
 * PullRefresh 组件纯函数单测（core 单测唯一一份）
 */
import { describe, expect, it } from 'vitest'
import {
  LH_PULL_REFRESH_DEFAULTS,
  LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT,
  canPull,
  dampenPull,
  getPullRefreshAria,
  getPullRefreshClassNames,
  resolvePullState,
  shouldTriggerRefresh,
} from '../../../src/core/pull-refresh/logic'

describe('pull-refresh 纯函数', () => {
  it('dampenPull：阈值内 1:1 跟手，超阈值阻尼收敛', () => {
    expect(dampenPull(0, 50)).toBe(0)
    expect(dampenPull(30, 50)).toBe(30)
    expect(dampenPull(50, 50)).toBe(50)
    // 超出部分 0.5 倍阻尼
    expect(dampenPull(60, 50)).toBe(55)
    expect(dampenPull(100, 50)).toBe(75)
    expect(dampenPull(-10, 50)).toBe(0)
  })

  it('dampenPull：默认阈值兜底', () => {
    expect(dampenPull(60)).toBe(dampenPull(60, LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT))
  })

  it('canPull：仅 scrollTop 到顶放行', () => {
    expect(canPull(0)).toBe(true)
    expect(canPull(-1)).toBe(true)
    expect(canPull(1)).toBe(false)
    expect(canPull(100)).toBe(false)
  })

  it('resolvePullState：状态机归一', () => {
    expect(resolvePullState(false, 0)).toBe('idle')
    expect(resolvePullState(false, 30, 50)).toBe('pulling')
    expect(resolvePullState(false, 50, 50)).toBe('loosing')
    expect(resolvePullState(false, 80, 50)).toBe('loosing')
    expect(resolvePullState(true, 0)).toBe('loading')
    expect(resolvePullState(true, 80, 50)).toBe('loading')
    // success 优先于 loading
    expect(resolvePullState(true, 0, 50, true)).toBe('success')
  })

  it('shouldTriggerRefresh：过阈值且非 loading 才触发', () => {
    expect(shouldTriggerRefresh(false, 50, 50)).toBe(true)
    expect(shouldTriggerRefresh(false, 49, 50)).toBe(false)
    expect(shouldTriggerRefresh(true, 100, 50)).toBe(false)
    expect(shouldTriggerRefresh(undefined, 80, 50)).toBe(true)
  })

  it('getPullRefreshClassNames：状态修饰', () => {
    expect(getPullRefreshClassNames('idle')).toEqual(['lh-pull-refresh'])
    expect(getPullRefreshClassNames('pulling')).toContain('lh-pull-refresh--pulling')
    expect(getPullRefreshClassNames('loosing')).toContain('lh-pull-refresh--loosing')
    expect(getPullRefreshClassNames('loading')).toContain('lh-pull-refresh--loading')
    expect(getPullRefreshClassNames('success')).toContain('lh-pull-refresh--success')
  })

  it('getPullRefreshAria：aria-busy 与 label', () => {
    expect(getPullRefreshAria({ state: 'loading' })['aria-busy']).toBe('true')
    expect(getPullRefreshAria({ state: 'idle' })['aria-busy']).toBe('false')
    expect(getPullRefreshAria({ label: '刷新订单' })['aria-label']).toBe('刷新订单')
    expect(getPullRefreshAria()).toEqual({ 'aria-busy': 'false' })
  })

  it('LH_PULL_REFRESH_DEFAULTS 对齐基准', () => {
    expect(LH_PULL_REFRESH_DEFAULTS.modelValue).toBe(false)
    expect(LH_PULL_REFRESH_DEFAULTS.headHeight).toBe(50)
    expect(LH_PULL_REFRESH_DEFAULTS.disabled).toBe(false)
  })
})
