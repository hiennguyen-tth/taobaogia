/* Mô hình một chứng từ: tạo mới, đánh số, làm sạch dữ liệu đọc từ file hoặc bộ nhớ máy. */
(function (goc, tao) {
  if (typeof module === 'object' && module.exports) module.exports = tao();
  else goc.ChungTu = tao();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LOAI = {
    'bao-gia': { ten: 'Báo giá', dau: 'BG', ky: ['Khách hàng', '', 'Người báo giá'] },
    'phieu-thu': { ten: 'Phiếu thu', dau: 'PT', ky: ['Người nộp tiền', '', 'Người thu tiền'] },
    'de-nghi': { ten: 'Giấy đề nghị thanh toán', dau: 'DN', ky: ['Người đề nghị thanh toán', '', 'Người duyệt'] }
  };
  var MAU = ['ke-o', 'dai-mau', 'it-muc'];
  var SAC = ['xanh-muc', 'do', 'luc', 'nau', 'tim', 'den'];
  var MAX_DONG = 300, MAX_CT = 500, MAX_LOGO = 900000;
  var dem = 0;

  function taoId() { return 'c' + Date.now().toString(36) + (dem++).toString(36) + Math.random().toString(36).slice(2, 7); }
  function dongMoi() { return { ten: '', dvt: '', sl: 1000, gia: '' }; }
  function ngayISO(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function laNgay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    var d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return +m[1] >= 1900 && d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3];
  }
  function congNgay(iso, n) {
    var p = iso.split('-');
    return new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n)).toISOString().slice(0, 10);
  }

  function taoMoi(loai, homNay) {
    return {
      id: taoId(), loai: loai, so: '', ngay: homNay, hieuLuc: '', mau: 'ke-o', sac: 'xanh-muc',
      cach: loai === 'phieu-thu' ? 'mot' : 'bang',
      ben: { ten: '', dc: '', dt: '', email: '', mst: '', tk: '' }, logo: '',
      khach: { ten: '', dc: '', dt: '', mst: '' },
      noiDung: '', kemTheo: '', soTien: '', dong: [dongMoi()],
      giam: { kieu: 'pt', gt: '' }, vat: null, phi: { ten: '', tien: '', vat: false }, coc: { kieu: 'tien', gt: '' },
      ghiChu: '', ky: LOAI[loai].ky.slice(), sua: 0
    };
  }

  // Số kế tiếp trong năm, dạng BG-2026-001
  function soKeTiep(loai, nam, ds) {
    var dau = LOAI[loai].dau + '-' + nam + '-', lon = 0;
    ds.forEach(function (c) {
      if (c.so.indexOf(dau) !== 0) return;
      var duoi = c.so.slice(dau.length);
      if (/^\d{1,6}$/.test(duoi)) lon = Math.max(lon, +duoi);
    });
    return dau + String(lon + 1).padStart(3, '0');
  }

  /* ---- Làm sạch: không tin bất cứ kiểu dữ liệu nào từ bên ngoài ---- */
  function vat(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function chu(x, dai) {
    if (typeof x !== 'string') return '';
    return x.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, dai);
  }
  function tien(x) { return typeof x === 'string' && /^\d{1,15}$/.test(x) ? String(BigInt(x)) : ''; }
  function nguyen(x, max, thay) { return Number.isInteger(x) && x >= 0 && x <= max ? x : thay; }
  function chon(x, ds, thay) { return ds.indexOf(x) >= 0 ? x : thay; }
  function khoan(x, thay) {
    x = vat(x);
    var kieu = chon(x.kieu, ['pt', 'tien'], thay);
    return { kieu: kieu, gt: kieu === 'pt' ? nguyen(x.gt, 10000, '') : tien(x.gt) };
  }
  function laLogo(x) {
    return typeof x === 'string' && x.length <= MAX_LOGO && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
  }

  function lamSach(x, homNay) {
    x = vat(x);
    if (!Object.prototype.hasOwnProperty.call(LOAI, x.loai)) return null;
    var c = taoMoi(x.loai, homNay), ben = vat(x.ben), khach = vat(x.khach), phi = vat(x.phi);
    if (typeof x.id === 'string' && /^c[a-z0-9]{4,40}$/.test(x.id)) c.id = x.id;
    c.so = chu(x.so, 40);
    if (typeof x.ngay === 'string' && (x.ngay === '' || laNgay(x.ngay))) c.ngay = x.ngay;
    if (typeof x.hieuLuc === 'string' && laNgay(x.hieuLuc)) c.hieuLuc = x.hieuLuc;
    c.mau = chon(x.mau, MAU, c.mau);
    c.sac = chon(x.sac, SAC, c.sac);
    c.cach = chon(x.cach, ['mot', 'bang'], c.cach);
    if (c.loai === 'bao-gia') c.cach = 'bang';
    Object.keys(c.ben).forEach(function (k) { c.ben[k] = chu(ben[k], 300); });
    Object.keys(c.khach).forEach(function (k) { c.khach[k] = chu(khach[k], 300); });
    if (laLogo(x.logo)) c.logo = x.logo;
    c.noiDung = chu(x.noiDung, 500);
    c.kemTheo = chu(x.kemTheo, 200);
    c.soTien = tien(x.soTien);
    if (Array.isArray(x.dong) && x.dong.length) {
      c.dong = x.dong.slice(0, MAX_DONG).map(function (d) {
        d = vat(d);
        return { ten: chu(d.ten, 1000), dvt: chu(d.dvt, 30), sl: nguyen(d.sl, 999999999, 0), gia: tien(d.gia) };
      });
    }
    c.giam = khoan(x.giam, 'pt');
    c.coc = khoan(x.coc, 'tien');
    c.vat = nguyen(x.vat, 10000, null);
    c.phi = { ten: chu(phi.ten, 100), tien: tien(phi.tien), vat: phi.vat === true };
    c.ghiChu = chu(x.ghiChu, 5000);
    if (Array.isArray(x.ky)) c.ky = [0, 1, 2].map(function (i) { return chu(x.ky[i], 60); });
    c.sua = nguyen(x.sua, 1e14, 0);
    return c;
  }

  function dongGoi(ds) { return { ung_dung: 'bao-gia', phien_ban: 1, chung_tu: ds }; }

  /** Đọc nội dung file JSON. Trả về {ds, bo} hoặc ném Error có câu tiếng Việt. */
  function moGoi(text, homNay) {
    var o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('File này không phải JSON đọc được.'); }
    o = vat(o);
    if (o.ung_dung !== 'bao-gia' || !Array.isArray(o.chung_tu)) throw new Error('File này không phải file xuất ra từ trang này.');
    if (o.phien_ban !== 1) throw new Error('File thuộc phiên bản khác, trang này chưa đọc được.');
    var ds = [], bo = Math.max(0, o.chung_tu.length - MAX_CT);
    o.chung_tu.slice(0, MAX_CT).forEach(function (x) {
      var c = lamSach(x, homNay);
      if (c) { c.id = taoId(); ds.push(c); } else bo++;
    });
    if (!ds.length) throw new Error('Trong file không có chứng từ nào đọc được.');
    return { ds: ds, bo: bo };
  }

  return {
    LOAI: LOAI, MAU: MAU, SAC: SAC, MAX_DONG: MAX_DONG, taoId: taoId, taoMoi: taoMoi, dongMoi: dongMoi, soKeTiep: soKeTiep,
    lamSach: lamSach, dongGoi: dongGoi, moGoi: moGoi, ngayISO: ngayISO, laNgay: laNgay, congNgay: congNgay, laLogo: laLogo
  };
});
