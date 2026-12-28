/* Đọc số người dùng gõ và tính tiền bằng số nguyên đồng (BigInt), không dùng số thực.
 * Số lượng lưu theo phần nghìn (1,5 -> 1500). Phần trăm lưu theo phần vạn (8% -> 800).
 * Làm tròn: từng dòng, tiền giảm, tiền VAT, tiền cọc đều làm tròn tới đồng, từ nửa đồng trở lên thì lên.
 */
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.TinhTien = tao();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX_TIEN = 999999999999999n; // 15 chữ số
  var MAX_SL = 999999999;          // 999.999,999

  function chiaTron(tu, mau) { return (tu * 2n + mau) / (mau * 2n); } // chỉ dùng cho số không âm

  /* Các hàm doc*: chuỗi rỗng -> null; không hiểu -> undefined. */
  function docTienNhap(s) {
    s = String(s == null ? '' : s).replace(/[\s\u00a0\u202f]/g, '').replace(/(đ|₫|vnđ|vnd|đồng)$/i, '');
    if (!s) return null;
    var n, m;
    if (/^\d{1,3}(,\d{3})+$/.test(s)) n = BigInt(s.replace(/,/g, ''));           // 1,500,000
    else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(s)) n = lamTron(s.replace(/,/g, '').split('.')); // 1,500,000.00
    else if ((m = /^([\d.]+),(\d+)$/.exec(s))) n = lamTron([m[1].replace(/\./g, ''), m[2]]);   // 1.500,5
    else if (/^\d{4,}\.\d{1,2}$/.test(s)) n = lamTron(s.split('.'));                 // 1500000.00 dán từ bảng tính
    else if (/^\d[\d.]*$/.test(s)) n = BigInt(s.replace(/\./g, ''));
    else return undefined;
    return n > MAX_TIEN ? undefined : n;
  }
  function lamTron(p) {
    if (!p[0]) return 0n;
    return BigInt(p[0]) + (p[1].charAt(0) >= '5' ? 1n : 0n);
  }
  // Trả về số nguyên = giá trị * 10^le
  function docThapPhan(s, le, toiDa) {
    s = String(s == null ? '' : s).replace(/[\s\u00a0\u202f]/g, '');
    if (!s) return null;
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(s) && le === 3) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    var m = /^(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (!m[1] && !m[2])) return undefined;
    var tp = (m[2] || '') + '0000000000';
    var n = BigInt((m[1] || '0') + tp.slice(0, le)) + (tp.charAt(le) >= '5' ? 1n : 0n);
    return n > BigInt(toiDa) ? undefined : Number(n);
  }
  function docSoLuong(s) { return docThapPhan(s, 3, MAX_SL); }
  function docPhanTram(s) { return docThapPhan(s, 2, 10000); }

  function nhom(n) {
    var s = String(n), am = s.charAt(0) === '-';
    if (am) s = s.slice(1);
    return (am ? '-' : '') + s.replace(/\B(?=(\d{3})+$)/g, '.');
  }
  function vietThapPhan(n, le) {
    var s = String(n).padStart(le + 1, '0');
    var tp = s.slice(-le).replace(/0+$/, '');
    return nhom(s.slice(0, -le)) + (tp ? ',' + tp : '');
  }
  function vietSoLuong(n) { return vietThapPhan(n, 3); }
  function vietPhanTram(n) { return vietThapPhan(n, 2); }

  function big(x) { return x === '' || x == null ? 0n : BigInt(x); }
  function thanhTien(dong) { return chiaTron(BigInt(dong.sl || 0) * big(dong.gia), 1000n); }
  function phanTram(goc, pv) { return chiaTron(goc * BigInt(pv), 10000n); }
  function khoan(k, goc) {
    if (!k || k.gt === '' || k.gt == null) return 0n;
    return k.kieu === 'pt' ? phanTram(goc, k.gt) : BigInt(k.gt);
  }

  /* Thứ tự: cộng dòng -> trừ giảm giá -> cộng phí -> cộng VAT -> trừ cọc.
   * VAT tính trên (tiền sau giảm), cộng cả phí nếu phi.vat = true. Giảm giá không vượt quá tiền hàng. */
  function tinh(ct) {
    if (ct.cach === 'mot') {
      var so = big(ct.soTien);
      return { dong: [], tamTinh: so, giam: 0n, sauGiam: so, phi: 0n, vat: 0n, tong: so, coc: 0n, conLai: so, giamQua: false };
    }
    var dong = ct.dong.map(thanhTien);
    var tamTinh = dong.reduce(function (a, b) { return a + b; }, 0n);
    var giamGoc = khoan(ct.giam, tamTinh);
    var giam = giamGoc > tamTinh ? tamTinh : giamGoc;
    var sauGiam = tamTinh - giam;
    var phi = big(ct.phi.tien);
    var vat = ct.vat == null ? 0n : phanTram(sauGiam + (ct.phi.vat ? phi : 0n), ct.vat);
    var tong = sauGiam + phi + vat;
    var coc = khoan(ct.coc, tong);
    return { dong: dong, tamTinh: tamTinh, giam: giam, sauGiam: sauGiam, phi: phi, vat: vat, tong: tong, coc: coc, conLai: tong - coc, giamQua: giamGoc > tamTinh };
  }

  return {
    tinh: tinh, thanhTien: thanhTien, docTienNhap: docTienNhap, docSoLuong: docSoLuong, docPhanTram: docPhanTram,
    nhom: nhom, vietSoLuong: vietSoLuong, vietPhanTram: vietPhanTram, MAX_TIEN: MAX_TIEN, MAX_SL: MAX_SL
  };
});
