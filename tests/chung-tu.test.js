'use strict';
const test = require('node:test'), assert = require('node:assert');
const C = require('../js/chung-tu.js');
const NAY = '2026-12-28';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

test('đánh số kế tiếp theo loại và năm', () => {
  const ds = [{ so: 'BG-2026-009' }, { so: 'BG-2025-050' }, { so: 'PT-2026-003' }, { so: 'BG-2026-abc' }, { so: 'tự đặt' }];
  assert.equal(C.soKeTiep('bao-gia', '2026', ds), 'BG-2026-010');
  assert.equal(C.soKeTiep('phieu-thu', '2026', ds), 'PT-2026-004');
  assert.equal(C.soKeTiep('de-nghi', '2026', ds), 'DN-2026-001');
  assert.equal(C.soKeTiep('bao-gia', '2026', [{ so: 'BG-2026-999' }]), 'BG-2026-1000');
});
test('cộng ngày qua tháng, năm, năm nhuận', () => {
  assert.equal(C.congNgay('2026-12-28', 7), '2027-01-04');
  assert.equal(C.congNgay('2028-02-28', 1), '2028-02-29');
  assert.equal(C.congNgay('2027-02-28', 1), '2027-03-01');
});
test('kiểm tra ngày có thật', () => {
  assert.ok(C.laNgay('2028-02-29')); for (const s of ['2027-02-29', '2026-13-01', '2026-1-1', 'x', '']) assert.ok(!C.laNgay(s));
});
test('xuất rồi nhập lại giữ nguyên nội dung, cấp id mới', () => {
  const c = C.taoMoi('bao-gia', NAY);
  Object.assign(c, { so: 'BG-2026-001', logo: PNG, vat: 800, ghiChu: 'a\nb', dong: [{ ten: '<b>x</b>', dvt: 'm²', sl: 1500, gia: '12000' }] });
  const r = C.moGoi(JSON.stringify(C.dongGoi([c])), NAY);
  assert.equal(r.bo, 0); assert.notEqual(r.ds[0].id, c.id);
  assert.deepEqual({ ...r.ds[0], id: 0 }, { ...c, id: 0 });
});
test('dữ liệu sai kiểu bị thay bằng giá trị an toàn', () => {
  const c = C.lamSach({ loai: 'bao-gia', id: '"><img>', so: 5, ngay: '2026-02-31', mau: 'url(x)', sac: '__proto__', ben: [1], khach: null, logo: 'data:image/svg+xml;base64,AAAA', dong: [null, { ten: {}, sl: -1, gia: '-5' }, { ten: 'ok\u0000', sl: 1.5, gia: 100 }], vat: '8', giam: { kieu: 'pt', gt: 99999 }, coc: 'x', phi: { vat: 'true' }, ky: ['a', 2] }, NAY);
  assert.match(c.id, /^c[a-z0-9]+$/); assert.equal(c.so, ''); assert.equal(c.ngay, NAY); assert.equal(c.mau, 'ke-o'); assert.equal(c.sac, 'xanh-muc');
  assert.equal(c.logo, ''); assert.equal(c.vat, null); assert.equal(c.giam.gt, ''); assert.equal(c.phi.vat, false); assert.deepEqual(c.ky, ['a', '', '']);
  assert.deepEqual(c.dong, [{ ten: '', dvt: '', sl: 0, gia: '' }, { ten: '', dvt: '', sl: 0, gia: '' }, { ten: 'ok', dvt: '', sl: 0, gia: '' }]);
});
test('logo chỉ nhận ảnh điểm dạng data URL', () => {
  assert.ok(C.laLogo(PNG));
  for (const x of ['https://x.vn/a.png', 'javascript:alert(1)', PNG + '"onerror=1', 'data:text/html;base64,AAAA', 'data:image/png;base64,' + 'A'.repeat(900001), null]) assert.ok(!C.laLogo(x));
});
test('cắt bớt danh sách quá dài', () => assert.equal(C.lamSach({ loai: 'bao-gia', dong: Array(1000).fill({ ten: 'a' }) }, NAY).dong.length, 300));
test('file sai bị từ chối bằng câu dễ hiểu', () => {
  for (const s of ['', '{', 'null', '[]', '{"ung_dung":"khac","chung_tu":[]}', '{"ung_dung":"bao-gia","phien_ban":1,"chung_tu":[]}', '{"ung_dung":"bao-gia","phien_ban":2,"chung_tu":[{}]}', '{"ung_dung":"bao-gia","phien_ban":1,"chung_tu":[{"loai":"constructor"}]}']) assert.throws(() => C.moGoi(s, NAY), /File|file/);
});
test('mục hỏng bị bỏ qua và được đếm', () => {
  const r = C.moGoi(JSON.stringify({ ung_dung: 'bao-gia', phien_ban: 1, chung_tu: [{ loai: 'phieu-thu' }, 3, { loai: 'x' }] }), NAY);
  assert.equal(r.ds.length, 1); assert.equal(r.bo, 2);
});
