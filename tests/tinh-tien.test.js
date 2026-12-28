'use strict';
const test = require('node:test'), assert = require('node:assert');
const T = require('../js/tinh-tien.js'), C = require('../js/chung-tu.js');
const to = (o) => Object.assign(C.taoMoi('bao-gia', '2026-12-28'), o);
const eq = (a, b) => assert.deepEqual(a, b);

test('đọc ô tiền', () => {
  for (const [s, n] of [['1500000', 1500000n], ['1.500.000', 1500000n], ['1,500,000', 1500000n], ['1 500 000 đ', 1500000n], ['1.500.00', 150000n], ['1500000.00', 1500000n], ['1,500,000.50', 1500001n], ['1.500,4', 1500n], ['1.500,5', 1501n], ['0', 0n], ['000120', 120n], ['999999999999999', 999999999999999n]]) eq(T.docTienNhap(s), n);
  eq(T.docTienNhap(''), null); eq(T.docTienNhap('  '), null);
  for (const s of ['-5', 'abc', '1e6', '1000000000000000', '12a', ',5']) eq(T.docTienNhap(s), undefined);
});
test('đọc ô số lượng: phẩy là phần lẻ, chấm nhóm ba là phần nghìn', () => {
  for (const [s, n] of [['1,5', 1500], ['1.5', 1500], ['1.500', 1500000], ['1,500', 1500], ['0.500', 500], ['0,125', 125], ['12.000,25', 12000250], ['2', 2000], ['1,0005', 1001], ['1,0004', 1000], [',5', 500], ['3,', 3000], ['999999,999', 999999999]]) eq(T.docSoLuong(s), n);
  for (const s of ['-1', '1,2,3', 'x', '1000000', '.', ',']) eq(T.docSoLuong(s), undefined);
});
test('đọc ô phần trăm', () => {
  eq(T.docPhanTram('8'), 800); eq(T.docPhanTram('7,5'), 750); eq(T.docPhanTram('100'), 10000); eq(T.docPhanTram('0'), 0); eq(T.docPhanTram(''), null);
  eq(T.docPhanTram('100,01'), undefined); eq(T.docPhanTram('-1'), undefined);
});
test('viết số kiểu Việt Nam', () => {
  eq(T.nhom(0n), '0'); eq(T.nhom(999), '999'); eq(T.nhom(1000), '1.000'); eq(T.nhom(1234567890n), '1.234.567.890'); eq(T.nhom(-1500), '-1.500');
  eq(T.vietSoLuong(1500), '1,5'); eq(T.vietSoLuong(1500000), '1.500'); eq(T.vietSoLuong(5), '0,005'); eq(T.vietSoLuong(0), '0'); eq(T.vietPhanTram(750), '7,5'); eq(T.vietPhanTram(1000), '10');
});
test('viết ra rồi đọc lại không đổi giá trị', () => {
  for (let n = 0; n < 3000000; n += 137) eq(T.docSoLuong(T.vietSoLuong(n)), n);
  for (let n = 0; n <= 10000; n++) eq(T.docPhanTram(T.vietPhanTram(n)), n);
  for (let n = 0n; n < 10n ** 9n; n += 1234567n) eq(T.docTienNhap(T.nhom(n)), n);
});
test('thành tiền làm tròn từ nửa đồng trở lên', () => {
  eq(T.thanhTien({ sl: 1500, gia: '333' }), 500n);   // 499,5
  eq(T.thanhTien({ sl: 333, gia: '1000' }), 333n);
  eq(T.thanhTien({ sl: 1001, gia: '499' }), 499n);   // 499,499
  eq(T.thanhTien({ sl: 100, gia: '3' }), 0n);        // 0,3
  eq(T.thanhTien({ sl: 2000, gia: '' }), 0n);
  eq(T.thanhTien({ sl: 999999999, gia: '999999999999999' }), 999999998999999000000n); // 999.999,999 x (10^15 - 1) = 999999998999999000000,001
});
test('tờ đầy đủ: giảm %, phí, VAT, cọc %', () => {
  // 3,2 x 2.800.000 = 8.960.000; 2,5 x 2.400.000 = 6.000.000; cộng 14.960.000
  // giảm 5% = 748.000 -> 14.212.000; VAT 8% = 1.136.960; phí 600.000; tổng 15.948.960; cọc 30% = 4.784.688
  const c = to({ dong: [{ sl: 3200, gia: '2800000' }, { sl: 2500, gia: '2400000' }], giam: { kieu: 'pt', gt: 500 }, vat: 800, phi: { ten: '', tien: '600000', vat: false }, coc: { kieu: 'pt', gt: 3000 } });
  const k = T.tinh(c);
  eq([k.tamTinh, k.giam, k.sauGiam, k.vat, k.phi, k.tong, k.coc, k.conLai], [14960000n, 748000n, 14212000n, 1136960n, 600000n, 15948960n, 4784688n, 11164272n]);
  c.phi.vat = true; // VAT 8% của 14.812.000 = 1.184.960
  eq(T.tinh(c).vat, 1184960n); eq(T.tinh(c).tong, 15996960n);
});
test('giảm bằng tiền, không vượt quá tiền hàng', () => {
  const c = to({ dong: [{ sl: 1000, gia: '100000' }], giam: { kieu: 'tien', gt: '30000' } });
  eq(T.tinh(c).tong, 70000n);
  c.giam.gt = '150000'; eq([T.tinh(c).giam, T.tinh(c).tong, T.tinh(c).giamQua], [100000n, 0n, true]);
});
test('VAT 0% khác với không ghi VAT nhưng tiền như nhau; làm tròn VAT', () => {
  const c = to({ dong: [{ sl: 1000, gia: '1005' }] });
  eq(T.tinh(c).tong, 1005n); c.vat = 0; eq(T.tinh(c).tong, 1005n);
  c.vat = 1000; eq(T.tinh(c).vat, 101n); // 100,5
});
test('cọc lớn hơn tổng thì còn lại âm để màn hình cảnh báo', () => {
  eq(T.tinh(to({ dong: [{ sl: 1000, gia: '1000' }], coc: { kieu: 'tien', gt: '1500' } })).conLai, -500n);
});
test('một khoản: bỏ qua bảng, giảm giá, VAT', () => {
  const k = T.tinh(to({ cach: 'mot', soTien: '2500000', vat: 1000, dong: [{ sl: 1000, gia: '9' }], coc: { kieu: 'tien', gt: '7' } }));
  eq([k.tong, k.conLai, k.vat], [2500000n, 2500000n, 0n]);
});
test('cộng 300 dòng lẻ không trôi số', () => {
  eq(T.tinh(to({ dong: Array.from({ length: 300 }, () => ({ sl: 100, gia: '101' })) })).tong, 3000n); // mỗi dòng 10,1 -> 10
});
