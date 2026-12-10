import { describe, expect, it } from 'vitest'
import { fitWithin, PHOTO_MAX_EDGE } from '../src/data/image'

describe('fitWithin（写真の縮小サイズ）', () => {
  it('横長の写真は長辺を 1600 に合わせる', () => {
    expect(fitWithin(4032, 3024, PHOTO_MAX_EDGE)).toEqual({ width: 1600, height: 1200 })
  })
  it('縦長の写真も長辺を合わせる', () => {
    expect(fitWithin(3024, 4032, PHOTO_MAX_EDGE)).toEqual({ width: 1200, height: 1600 })
  })
  it('小さい写真は拡大しない', () => {
    expect(fitWithin(800, 600, PHOTO_MAX_EDGE)).toEqual({ width: 800, height: 600 })
  })
  it('とても細長い写真でも 1px 以上', () => {
    expect(fitWithin(20000, 5, 320)).toEqual({ width: 320, height: 1 })
  })
  it('大きさ 0 はエラー', () => {
    expect(() => fitWithin(0, 100, 1600)).toThrow()
  })
})
