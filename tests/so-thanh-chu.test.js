'use strict';
const test = require('node:test'), assert = require('node:assert');
const { docSo, docTien } = require('../js/so-thanh-chu.js');

// Mọi vế phải đều viết tay theo quy ước ghi ở đầu js/so-thanh-chu.js
const BANG = [
  ['0', 'không'], ['1', 'một'], ['4', 'bốn'], ['5', 'năm'], ['9', 'chín'],
  ['10', 'mười'], ['11', 'mười một'], ['14', 'mười bốn'], ['15', 'mười lăm'], ['19', 'mười chín'],
  ['20', 'hai mươi'], ['21', 'hai mươi mốt'], ['24', 'hai mươi tư'], ['25', 'hai mươi lăm'], ['44', 'bốn mươi tư'], ['55', 'năm mươi lăm'], ['91', 'chín mươi mốt'], ['99', 'chín mươi chín'],
  ['100', 'một trăm'], ['101', 'một trăm linh một'], ['104', 'một trăm linh bốn'], ['105', 'một trăm linh năm'], ['110', 'một trăm mười'], ['111', 'một trăm mười một'], ['115', 'một trăm mười lăm'], ['121', 'một trăm hai mươi mốt'], ['124', 'một trăm hai mươi tư'], ['555', 'năm trăm năm mươi lăm'], ['999', 'chín trăm chín mươi chín'],
  ['1000', 'một nghìn'], ['1001', 'một nghìn không trăm linh một'], ['1010', 'một nghìn không trăm mười'], ['1015', 'một nghìn không trăm mười lăm'], ['1021', 'một nghìn không trăm hai mươi mốt'], ['1100', 'một nghìn một trăm'], ['1234', 'một nghìn hai trăm ba mươi tư'],
  ['10000', 'mười nghìn'], ['15000', 'mười lăm nghìn'], ['21000', 'hai mươi mốt nghìn'], ['24500', 'hai mươi tư nghìn năm trăm'], ['100000', 'một trăm nghìn'], ['105000', 'một trăm linh năm nghìn'], ['101001', 'một trăm linh một nghìn không trăm linh một'],
  ['1000000', 'một triệu'], ['1000005', 'một triệu không trăm linh năm'], ['1000500', 'một triệu năm trăm'], ['1005000', 'một triệu không trăm linh năm nghìn'], ['1254000', 'một triệu hai trăm năm mươi tư nghìn'], ['1050000', 'một triệu không trăm năm mươi nghìn'], ['20500000', 'hai mươi triệu năm trăm nghìn'], ['999999999', 'chín trăm chín mươi chín triệu chín trăm chín mươi chín nghìn chín trăm chín mươi chín'],
  ['1000000000', 'một tỷ'], ['1000000001', 'một tỷ không trăm linh một'], ['1000001000', 'một tỷ không trăm linh một nghìn'], ['1005000000', 'một tỷ không trăm linh năm triệu'], ['2150000000', 'hai tỷ một trăm năm mươi triệu'], ['15400000000', 'mười lăm tỷ bốn trăm triệu'], ['100000000000', 'một trăm tỷ'],
  ['1000000000000', 'một nghìn tỷ'], ['1005000000000', 'một nghìn không trăm linh năm tỷ'], ['1000000000000000', 'một triệu tỷ'], ['1500000000000000', 'một triệu năm trăm nghìn tỷ'], ['1000000000000000000', 'một tỷ tỷ'], ['1000000000000000005', 'một tỷ tỷ không trăm linh năm'], ['1000000005000000000', 'một tỷ không trăm linh năm tỷ'],
  ['-15000', 'âm mười lăm nghìn'], ['007', 'bảy']
];
for (const [so, chu] of BANG) test('đọc ' + so, () => assert.equal(docSo(so), chu));

test('mọi hàng chục từ 11 đến 99 theo quy ước mốt, tư, lăm', () => {
  const S = 'không một hai ba bốn năm sáu bảy tám chín'.split(' ');
  for (let c = 1; c <= 9; c++) for (let d = 0; d <= 9; d++) {
    const cuoi = d === 0 ? '' : d === 5 ? ' lăm' : c > 1 && d === 1 ? ' mốt' : c > 1 && d === 4 ? ' tư' : ' ' + S[d];
    assert.equal(docSo(c * 10 + d), (c === 1 ? 'mười' : S[c] + ' mươi') + cuoi);
  }
});

// Bộ đọc ngược viết độc lập: đọc chữ rồi tính lại số.
function nguoc(chu) {
  const D = { không: 0, một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, sáu: 6, bảy: 7, tám: 8, chín: 9 };
  let tyTruoc = 0n, tong = 0n, nhom = 0n, le = 0n;
  for (const t of chu.split(' ')) {
    if (t in D) le = BigInt(D[t]);
    else if (t === 'trăm') { nhom += le * 100n; le = 0n; }
    else if (t === 'mươi') { nhom += le * 10n; le = 0n; }
    else if (t === 'mười') { nhom += 10n; le = 0n; }
    else if (t === 'linh') le = 0n;
    else if (t === 'nghìn' || t === 'triệu') { tong += (nhom + le) * (t === 'nghìn' ? 1000n : 1000000n); nhom = le = 0n; }
    else if (t === 'tỷ') { tyTruoc = (tyTruoc + tong + nhom + le) * 1000000000n; tong = nhom = le = 0n; }
    else throw new Error('chữ lạ: ' + t);
  }
  return tyTruoc + tong + nhom + le;
}
test('đọc xuôi rồi đọc ngược ra đúng số cũ (0..20000 và 20000 số lớn)', () => {
  for (let i = 0n; i <= 20000n; i++) assert.equal(nguoc(docSo(i)), i);
  let x = 123456789n;
  for (let i = 0; i < 20000; i++) { x = (x * 6364136223846793005n + 1442695040888963407n) % (1n << 64n); const n = x % 10n ** BigInt(1 + i % 18); assert.equal(nguoc(docSo(n)), n); }
});
test('không có khoảng trắng thừa', () => { for (let i = 0; i < 1e6; i += 997) assert.match(docSo(i), /^\S+( \S+)*$/); });
test('docTien viết hoa chữ đầu, kể cả Không, Âm', () => {
  assert.equal(docTien(0), 'Không đồng'); assert.equal(docTien(1254000n), 'Một triệu hai trăm năm mươi tư nghìn đồng');
  assert.equal(docTien('500000'), 'Năm trăm nghìn đồng'); assert.equal(docTien(-1000), 'Âm một nghìn đồng');
});
test('từ chối thứ không phải số nguyên', () => { for (const x of [1.5, NaN, Infinity, 2 ** 53, '1,5', '', 'abc', null, undefined, {}]) assert.throws(() => docSo(x), RangeError); });
