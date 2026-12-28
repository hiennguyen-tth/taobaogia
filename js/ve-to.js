/* Vẽ tờ giấy A4 từ một chứng từ. Mọi chữ người dùng gõ đều đi qua textContent. */
var VeTo = (function () {
  'use strict';
  var T = TinhTien;

  function h(the, lop, con) {
    var e = document.createElement(the);
    if (lop) e.className = lop;
    (Array.isArray(con) ? con : [con]).forEach(function (c) {
      if (c == null || c === false) return;
      e.append(c.nodeType ? c : String(c));
    });
    return e;
  }
  function dong(nhan, chu, boNeuTrong) {
    if (!chu && boNeuTrong) return null;
    return h('p', 't-dong', [h('span', '', nhan + ':'), h('span', chu ? '' : 't-trong', chu || '')]);
  }
  function d(n) { return T.nhom(n) + ' đ'; }
  function ngayNgan(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
  function ngayDai(iso) {
    if (!iso) return 'Ngày ...... tháng ...... năm .........';
    var p = iso.split('-');
    return 'Ngày ' + p[2] + ' tháng ' + p[1] + ' năm ' + p[0];
  }
  function logo(ct) {
    if (!ct.logo) return null;
    var i = document.createElement('img');
    i.className = 't-logo'; i.alt = ''; i.src = ct.logo;
    return i;
  }

  var NHAN = {
    'bao-gia': { khach: 'Khách hàng', nd: 'Nội dung', cocTruoc: 'Đặt cọc', con: 'Còn lại', chinh: 'Tổng cộng' },
    'phieu-thu': { khach: 'Người nộp tiền', nd: 'Lý do nộp', cocTruoc: 'Đã thu trước', con: 'Thu lần này', chinh: 'Số tiền' },
    'de-nghi': { khach: 'Kính gửi', nd: 'Nội dung thanh toán', cocTruoc: 'Đã thanh toán trước', con: 'Đề nghị thanh toán', chinh: 'Số tiền đề nghị' }
  };

  /* Số tiền "chính" của tờ: báo giá lấy tổng cộng, hai loại kia lấy phần còn phải trả. */
  function soChinh(ct, k) {
    if (ct.loai === 'bao-gia') return k.tong;
    return k.conLai < 0n ? 0n : k.conLai;
  }
  function nhanChinh(ct, k) {
    if (ct.loai === 'bao-gia' || (ct.cach === 'bang' && k.coc === 0n)) return 'Tổng cộng';
    return ct.cach === 'mot' ? NHAN[ct.loai].chinh : NHAN[ct.loai].con;
  }

  function benBan(ct) {
    var b = ct.ben;
    return [
      b.ten ? h('p', 't-ten', b.ten) : dong('Tên', ''),
      dong('Địa chỉ', b.dc), dong('Điện thoại', b.dt),
      dong('Email/Web', b.email, true), dong('Mã số thuế', b.mst, true)
    ];
  }
  function benKhach(ct) {
    var k = ct.khach;
    return [dong(NHAN[ct.loai].khach, k.ten), dong('Địa chỉ', k.dc), dong('Điện thoại', k.dt, ct.loai !== 'bao-gia'), dong('Mã số thuế', k.mst, true)];
  }
  function noiDung(ct) {
    if (ct.loai === 'bao-gia' && !ct.noiDung) return null;
    return h('div', 't-nd', dong(NHAN[ct.loai].nd, ct.noiDung));
  }

  function bang(ct, k) {
    if (ct.cach === 'mot') return null;
    var than = h('tbody'), n = 0;
    ct.dong.forEach(function (x, i) {
      if (!x.ten && !x.dvt && !x.gia) return;
      n++;
      than.append(h('tr', '', [
        h('td', 'c-stt', n), h('td', 'c-ten', x.ten), h('td', 'c-dvt', x.dvt),
        h('td', 'c-sl', T.vietSoLuong(x.sl)), h('td', 'c-gia', x.gia === '' ? '' : T.nhom(x.gia)),
        h('td', 'c-tt', x.gia === '' ? '' : T.nhom(k.dong[i]))
      ]));
    });
    if (!n) for (; n < 6; n++) {   // tờ trống: vài dòng để viết tay
      than.append(h('tr', '', ['c-stt', 'c-ten', 'c-dvt', 'c-sl', 'c-gia', 'c-tt'].map(function (c) { return h('td', c, c === 'c-stt' ? n + 1 : '\u00a0'); })));
    }
    var cot = [['c-stt', 'STT'], ['c-ten', 'Tên hàng, công việc'], ['c-dvt', 'ĐVT'], ['c-sl', 'Số lượng'], ['c-gia', 'Đơn giá (đ)'], ['c-tt', 'Thành tiền (đ)']];
    var dau = h('tr', '', cot.map(function (c) { var th = h('th', c[0], c[1]); th.scope = 'col'; return th; }));
    return h('table', '', [h('thead', '', dau), than]);
  }

  function tong(ct, k) {
    if (ct.cach === 'mot') return null;
    var ds = [];
    function them(nhan, gt, lop) { ds.push(h('p', lop || '', [h('span', '', nhan), h('span', '', gt)])); }
    var coThem = k.giam > 0n || k.phi > 0n || ct.vat != null;
    if (coThem) them('Cộng tiền hàng', d(k.tamTinh));
    if (k.giam > 0n) them('Giảm giá' + (ct.giam.kieu === 'pt' ? ' ' + T.vietPhanTram(ct.giam.gt) + '%' : ''), '-' + d(k.giam));
    if (k.phi > 0n) them(ct.phi.ten || 'Phí khác', d(k.phi));
    if (ct.vat != null) them('VAT ' + T.vietPhanTram(ct.vat) + '%', d(k.vat));
    var trong = ct.dong.every(function (x) { return x.gia === ''; });
    them('Tổng cộng', trong ? '' : d(k.tong), k.coc > 0n && ct.loai !== 'bao-gia' ? '' : 'lon');
    if (k.coc > 0n) {
      them(NHAN[ct.loai].cocTruoc + (ct.coc.kieu === 'pt' ? ' ' + T.vietPhanTram(ct.coc.gt) + '%' : ''), d(k.coc));
      them(NHAN[ct.loai].con, d(k.conLai < 0n ? 0n : k.conLai), ct.loai === 'bao-gia' ? '' : 'lon');
    }
    return h('div', 't-tong', ds);
  }

  function bangChu(ct, k) {
    var so = soChinh(ct, k), ra = [];
    if (ct.cach === 'mot') ra.push(h('p', '', [NHAN[ct.loai].chinh + ': ', ct.soTien === '' ? '..............................' : h('span', 't-tien', d(so))]));
    var trong = ct.cach === 'mot' ? ct.soTien === '' : ct.dong.every(function (x) { return x.gia === ''; });
    ra.push(trong ? dong('Bằng chữ', '') : h('p', '', ['Bằng chữ' + (ct.cach === 'bang' && ct.loai !== 'bao-gia' && k.coc > 0n ? ' (' + NHAN[ct.loai].con.toLowerCase() + ')' : '') + ': ', h('b', '', SoThanhChu.docTien(so))]));
    return h('div', 't-chu', ra);
  }

  // Hiệu lực, tài khoản, chứng từ kèm: đứng bên trái khối tổng tiền để đỡ tốn giấy
  function kem(ct) {
    var ra = [];
    if (ct.loai !== 'bao-gia' && ct.kemTheo) ra.push(dong('Kèm theo', ct.kemTheo));
    if (ct.loai === 'bao-gia' && ct.hieuLuc) ra.push(dong('Có hiệu lực đến hết ngày', ngayNgan(ct.hieuLuc)));
    if (ct.ben.tk) ra.push(dong('Tài khoản nhận tiền', ct.ben.tk));
    return ra.length ? h('div', 't-kem', ra) : null;
  }
  function ghi(ct) {
    var ra = [];
    if (ct.ghiChu.trim()) ra.push(h('h3', '', 'Ghi chú'), h('p', '', ct.ghiChu.trim()));
    return ra.length ? h('div', 't-ghi', ra) : null;
  }
  function ky(ct, coNgay) {
    var o = ct.ky.filter(function (x) { return x.trim(); });
    if (!o.length) return null;
    return h('div', 't-ky', [coNgay && h('p', 'ngay', ngayDai(ct.ngay)),
      h('div', 'hang', o.map(function (x) { return h('div', '', [h('b', '', x), h('small', '', '(Ký, ghi rõ họ tên)')]); }))]);
  }
  function soTo(ct) { return h('p', '', ['Số: ', h('span', 't-so', ct.so || '................')]); }

  function ve(to, ct, k) {
    var ten = h('h2', 't-td', ChungTu.LOAI[ct.loai].ten), dau;
    if (ct.mau === 'dai-mau') {
      dau = [
        h('div', 't-dai', [h('div', 'trai', [logo(ct), ten]), h('div', 'phai', [soTo(ct), h('p', '', 'Ngày ' + (ngayNgan(ct.ngay) || '...../...../.........'))])]),
        h('div', 't-hai', [h('div', '', [h('h3', '', ct.loai === 'phieu-thu' ? 'Bên thu' : ct.loai === 'de-nghi' ? 'Bên đề nghị' : 'Bên báo giá')].concat(benBan(ct))), h('div', '', [h('h3', '', ct.loai === 'phieu-thu' ? 'Bên nộp' : 'Bên nhận')].concat(benKhach(ct)))])
      ];
    } else if (ct.mau === 'it-muc') {
      dau = [
        h('div', 't-dinh', [
          h('div', '', [ten, h('p', '', ['Số ', h('span', 't-so', ct.so || '................'), ', ngày ' + (ngayNgan(ct.ngay) || '...../...../.........')])]),
          h('div', 'phai', [h('p', '', nhanChinh(ct, k)), h('p', 't-to', d(soChinh(ct, k)))])
        ]),
        h('div', 't-hai', [h('div', '', [logo(ct)].concat(benBan(ct))), h('div', '', benKhach(ct))])
      ];
    } else {
      dau = [
        h('div', 't-dau', [logo(ct), h('div', 't-ben', benBan(ct))]),
        h('div', 't-giua', [ten, h('p', '', [ngayDai(ct.ngay), h('span', 't-cach', ''), 'Số: ', h('span', 't-so', ct.so || '................')])]),
        h('div', 't-khach', benKhach(ct))
      ];
    }
    to.dataset.mau = ct.mau;
    to.dataset.sac = ct.sac;
    to.replaceChildren.apply(to, dau.concat([noiDung(ct), bang(ct, k), ct.cach === 'mot' ? null : h('div', 't-cong', [kem(ct), tong(ct, k)]), bangChu(ct, k), ct.cach === 'mot' ? kem(ct) : null, ghi(ct), ky(ct, false)]).filter(Boolean));
  }

  return { ve: ve, soChinh: soChinh, nhanChinh: nhanChinh };
})();
