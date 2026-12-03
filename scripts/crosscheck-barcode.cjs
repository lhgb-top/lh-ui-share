/* 一次性对照脚本（share 仓内长期保留）：自研 barcode 编码器 vs
 * jsbarcode@3.11.6（Johan Lindell，MIT，从 npm registry 下载至
 * ../node_modules/.cache/lh-ui-barcode-reference/jsbarcode-bin/）。
 * 模块位逐位比较：CODE128（自动子集选择同口径）与 EAN-13（含校验位
 * 与守护条）。margin=0：静区双方均 0 后比对编码位。
 * 校验位加权口径（起始符计 1、数据符号 1,2,3…）另经 zint-wasm
 * （@rmhaiderali/zint-wasm，Zint C 库编译）SVG 模块位互证一致。
 *
 * 用途：core/barcode 后续改动后的回归对照（非门禁，需人工准备依赖）。
 * 依赖位置：把 jsbarcode 包的 bin/ 目录放到
 * ../node_modules/.cache/lh-ui-barcode-reference/jsbarcode-bin/ 下（仓内
 * gitignore 的 cache 目录）。
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const path = require('node:path')

const refRoot = path.resolve(__dirname, '../node_modules/.cache/lh-ui-barcode-reference/jsbarcode-bin/barcodes')
let CODE128_AUTO
let EAN13
try {
  CODE128_AUTO = require(path.join(refRoot, 'CODE128/CODE128_AUTO.js')).default
  EAN13 = require(path.join(refRoot, 'EAN_UPC/EAN13.js')).default
} catch (e) {
  console.log('skip: 参考库未就绪（依赖见文件头注释）:', e.message.split('\n')[0])
  process.exit(0)
}

const mine = require('../lib/core/barcode/logic.js')

const code128Texts = [
  'lhgb.top',
  '0',
  '1234567890',
  'ABC123',
  'Hello World',
  '0123456789012345678901234567890',
  'A1B2C3D4E5',
  '9876543210xyz',
  '20261125',
  'PA000001-A',
  'Ctrl',
  '1234A',
  'A1234',
  'x'.repeat(80),
  '690123456789',
  'SP-001/2026',
  'A',
  '12',
  '123',
  '12345',
]

const ean13Values = [
  '5901234123457',
  '4006381333931',
  '6929000100142',
  '2001234567893',
  '6901028180290',
  '9787111111115',
  // 12 位（自动补校验位）
  '590123412345',
  '692900010014',
  '458913479213',
]

let fail = 0
let pass = 0

for (const text of code128Texts) {
  const ref = new CODE128_AUTO(text, {}).encode()
  let mineBits
  try {
    mineBits = mine.encodeBarcode(text, { type: 'CODE128', margin: 0 }).bits.join('')
  } catch (e) {
    console.log(`FAIL CODE128 "${text}" 自研抛错: ${e.message}`)
    fail++
    continue
  }
  if (mineBits === ref.data) {
    pass++
  } else {
    fail++
    console.log(`FAIL CODE128 "${text}"`)
    console.log(`  ref : ${ref.data.slice(0, 40)}… (len ${ref.data.length})`)
    console.log(`  mine: ${mineBits.slice(0, 40)}… (len ${mineBits.length})`)
    // 定位首个分歧
    for (let i = 0; i < Math.max(ref.data.length, mineBits.length); i++) {
      if (ref.data[i] !== mineBits[i]) {
        console.log(`  首处分歧于模块 ${i}（ref=${ref.data[i]} mine=${mineBits[i]}）`)
        break
      }
    }
  }
}

for (const value of ean13Values) {
  let refBits
  let refText
  try {
    const ref = new EAN13(value, {}).encode()
    // EAN13.encode() 返回段数组：起始守护条 / 左 6 位 / 中间守护条 / 右 6 位 / 结束守护条
    refBits = ref.map((seg) => seg.data).join('')
    refText = ref.filter((seg) => seg.text).map((seg) => seg.text).join('')
  } catch (e) {
    console.log(`FAIL EAN13 "${value}" 参考库抛错: ${e.message}`)
    fail++
    continue
  }
  let mineRes
  try {
    mineRes = mine.encodeBarcode(value, { type: 'EAN13', margin: 0 })
  } catch (e) {
    console.log(`FAIL EAN13 "${value}" 自研抛错: ${e.message}`)
    fail++
    continue
  }
  const mineBits = mineRes.bits.join('')
  // 参考库把首位数字单独渲染（text 不含首位），自研 text 为完整 13 位，
  // 比对时对齐：参考 text === 自研 text 去首位
  const textOk = refText === mineRes.text.slice(1) && mineRes.text.length === 13
  if (mineBits === refBits && textOk) {
    pass++
  } else {
    fail++
    console.log(`FAIL EAN13 "${value}" ${mineBits === refBits ? 'text 不一致' : 'bits 不一致'}`)
    console.log(`  ref : ${refBits.slice(0, 40)}… (len ${refBits.length}) text=${refText}`)
    console.log(`  mine: ${mineBits.slice(0, 40)}… (len ${mineBits.length}) text=${mineRes.text}`)
  }
}

console.log(`\nPASS ${pass} / FAIL ${fail}`)
process.exit(fail === 0 ? 0 : 1)
