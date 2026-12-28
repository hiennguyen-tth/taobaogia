/* Đọc số nguyên thành chữ tiếng Việt.
 * Quy ước (dùng thống nhất trong cả trang):
 *  - Hàng chục bằng 0: "linh" (không dùng "lẻ"): 105 = một trăm linh năm.
 *  - Đơn vị 1 sau hai mươi trở lên: "mốt" (21), còn 11 = mười một, 101 = một trăm linh một.
 *  - Đơn vị 4 sau hai mươi trở lên: "tư" (24), còn 14 = mười bốn, 104 = một trăm linh bốn.
 *  - Đơn vị 5 khi có hàng chục: "lăm" (15, 25), còn 105 = một trăm linh năm.
 *  - "nghìn" (không dùng "ngàn"), "tỷ" (không dùng "tỉ").
 *  - Nhóm ba số toàn 0 thì bỏ qua; nhóm đứng sau có hàng trăm 0 vẫn đọc "không trăm".
 *  - Trên tỷ: đọc phần trên rồi thêm "tỷ": 10^12 = một nghìn tỷ, 10^15 = một triệu tỷ, 10^18 = một tỷ tỷ.
 */
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.SoThanhChu = tao();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  var TY = 1000000000n;

  // n: 0..999. day = true khi nhóm đứng sau nhóm khác, phải đọc đủ "không trăm".
  function docBa(n, day) {
    var tram = Math.floor(n / 100), chuc = Math.floor(n / 10) % 10, dv = n % 10, ra = [];
    var coTram = day || tram > 0;
    if (coTram) ra.push(SO[tram], 'trăm');
    if (chuc === 0) {
      if (dv > 0) { if (coTram) ra.push('linh'); ra.push(SO[dv]); }
      return ra.join(' ');
    }
    if (chuc === 1) ra.push('mười'); else ra.push(SO[chuc], 'mươi');
    if (dv === 1) ra.push(chuc === 1 ? 'một' : 'mốt');
    else if (dv === 4) ra.push(chuc === 1 ? 'bốn' : 'tư');
    else if (dv === 5) ra.push('lăm');
    else if (dv > 0) ra.push(SO[dv]);
    return ra.join(' ');
  }

  // n: BigInt 0 < n < 10^9
  function docDuoiTy(n, day) {
    var so = Number(n), ra = [];
    [[Math.floor(so / 1e6), 'triệu'], [Math.floor(so / 1e3) % 1000, 'nghìn'], [so % 1000, '']].forEach(function (x) {
      if (x[0] > 0) {
        ra.push(docBa(x[0], day));
        if (x[1]) ra.push(x[1]);
      }
      if (x[0] > 0) day = true;
    });
    return ra.join(' ');
  }

  function docDuong(n) {
    if (n < TY) return docDuoiTy(n, false);
    var duoi = n % TY;
    return docDuong(n / TY) + ' tỷ' + (duoi > 0n ? ' ' + docDuoiTy(duoi, true) : '');
  }

  /** Nhận BigInt, số nguyên an toàn hoặc chuỗi chữ số. Sai kiểu thì ném RangeError. */
  function docSo(giaTri) {
    var n;
    if (typeof giaTri === 'bigint') n = giaTri;
    else if (typeof giaTri === 'number' && Number.isSafeInteger(giaTri)) n = BigInt(giaTri);
    else if (typeof giaTri === 'string' && /^-?\d{1,36}$/.test(giaTri)) n = BigInt(giaTri);
    else throw new RangeError('Cần một số nguyên');
    if (n === 0n) return 'không';
    return n < 0n ? 'âm ' + docDuong(-n) : docDuong(n);
  }

  /** "Một triệu hai trăm nghìn đồng" */
  function docTien(giaTri) {
    var s = docSo(giaTri) + ' đồng';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  return { docSo: docSo, docTien: docTien };
});
