(function () {
  'use strict';
  var T = TinhTien, C = ChungTu, KHO = 'bao-gia.v1';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('mau'), congcu = $('congcu'), to = $('to');
  var homNay = function () { return C.ngayISO(new Date()); };

  var ds = [], ct = null, henLuu = 0, tabKhac = false, loiLuu = false, goc = document.title;

  /* ---------- Lưu trên máy ---------- */
  function docKho() {
    try {
      var o = JSON.parse(localStorage.getItem(KHO));
      if (!o || !Array.isArray(o.ds)) return;
      var logo = Array.isArray(o.logo) ? o.logo : [];
      ds = o.ds.map(function (x) {
        if (x && Number.isInteger(x.logo)) x.logo = logo[x.logo];
        return C.lamSach(x, homNay());
      }).filter(Boolean);
      ct = ds.find(function (c) { return c.id === o.dang; }) || ds[0] || null;
    } catch (e) { /* kho hỏng hoặc bị chặn: bắt đầu tờ mới */ }
  }
  function luuNgay() {
    clearTimeout(henLuu); henLuu = 0;
    if (tabKhac) return;
    var logo = [];   // logo giống nhau chỉ lưu một lần
    var goi = ds.map(function (c) {
      if (!c.logo) return c;
      var i = logo.indexOf(c.logo);
      if (i < 0) i = logo.push(c.logo) - 1;
      return Object.assign({}, c, { logo: i });
    });
    try {
      localStorage.setItem(KHO, JSON.stringify({ dang: ct.id, logo: logo, ds: goi }));
      loiLuu = false;
      $('canhbao').hidden = true;
      var g = new Date();
      $('trangthai').textContent = 'Đã lưu trên máy này lúc ' + g.getHours() + ':' + String(g.getMinutes()).padStart(2, '0');
    } catch (e) {
      if (!loiLuu) canhBao('Trình duyệt không lưu được (hết chỗ hoặc đang ở chế độ ẩn danh). In hoặc xuất file trước khi đóng trang.');
      loiLuu = true;
      $('trangthai').textContent = 'Chưa lưu được';
    }
  }
  function henGio() { clearTimeout(henLuu); henLuu = setTimeout(luuNgay, 350); }
  function canhBao(chu, nut, viec) {
    var o = $('canhbao');
    o.replaceChildren(chu);
    if (nut) { var b = document.createElement('button'); b.type = 'button'; b.className = 'nut'; b.textContent = nut; b.onclick = viec; o.append(' ', b); }
    o.hidden = false;
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== KHO && e.key !== null) return;
    tabKhac = true; clearTimeout(henLuu);
    $('trangthai').textContent = 'Đang tạm dừng lưu';
    canhBao('Giấy tờ vừa được sửa ở một thẻ khác. Tải lại để thấy bản mới nhất; phần vừa sửa ở thẻ này sẽ không được lưu.', 'Tải lại', function () { location.reload(); });
  });
  window.addEventListener('pagehide', function () { if (henLuu) luuNgay(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && henLuu) luuNgay(); });

  /* ---------- Vẽ ---------- */
  function ve() {
    var k = T.tinh(ct);
    VeTo.ve(to, ct, k);
    $('chan-nhan').textContent = VeTo.nhanChinh(ct, k);
    $('chan-tong').textContent = T.nhom(VeTo.soChinh(ct, k)) + ' đ';
    form.querySelectorAll('#dong li').forEach(function (li, i) { if (k.dong.length) li.querySelector('output').textContent = T.nhom(k.dong[i]) + ' đ'; });
    var l = [];
    if (k.giamQua) l.push('Giảm giá lớn hơn tiền hàng, trang chỉ trừ tới 0 đồng.');
    if (k.conLai < 0n) l.push((ct.loai === 'bao-gia' ? 'Đặt cọc' : 'Số đã trả trước') + ' lớn hơn tổng cộng ' + T.nhom(-k.conLai) + ' đồng.');
    hienLoi($('loi-tong'), l.join(' '));
    hienLoi($('loi-hieuluc'), ct.loai === 'bao-gia' && ct.hieuLuc && ct.ngay && ct.hieuLuc < ct.ngay ? 'Ngày hết hiệu lực đang sớm hơn ngày lập.' : '');
    coTo();
  }
  function hienLoi(o, chu) { o.textContent = chu; o.hidden = !chu; }
  function coTo() {
    var ban = $('ban');
    if (!ban.clientWidth) return;
    var that = congcu.classList.contains('cothat');
    to.style.zoom = that ? 1 : Math.min(1, (ban.clientWidth - 14) / 794);
    var n = demTrang(that ? 1 : +to.style.zoom);
    $('sotrang').textContent = n === 1 ? 'Vừa 1 trang A4.' : 'Khi in khoảng ' + n + ' trang A4, tiêu đề bảng lặp lại ở mỗi trang.';
  }
  // Ước số trang in: xếp lần lượt từng khối, từng dòng bảng vào vùng in cao 267mm (297 trừ lề 15 + 15)
  function demTrang(tyle) {
    var cao = 267 * 96 / 25.4 * tyle, n = 1, dau = null;
    function xep(e, them) {
      var r = e.getBoundingClientRect();
      if (dau === null) dau = r.top;
      if (r.bottom - dau > cao + 1) {
        n++; dau = r.top - them;
        while (r.bottom - dau > cao + 1) { n++; dau += cao; }
      }
    }
    Array.prototype.forEach.call(to.children, function (e) {
      if (e.tagName === 'TABLE') { var h = e.tHead.getBoundingClientRect().height; e.querySelectorAll('tr').forEach(function (r) { xep(r, h); }); }
      else if (e.className === 't-ghi') Array.prototype.forEach.call(e.children, function (x) { xep(x, 0); });
      else xep(e, 0);
    });
    return n;
  }
  function doi() { ct.sua = Date.now(); ve(); henGio(); }

  /* ---------- Biểu mẫu ---------- */
  function lay(k) { return k.split('.').reduce(function (o, x) { return o[x]; }, ct); }
  function dat(k, v) { var p = k.split('.'), c = p.pop(); p.reduce(function (o, x) { return o[x]; }, ct)[c] = v; }
  function kieuSo(el) {
    if (el.dataset.k === 'giam.gt') return ct.giam.kieu;
    if (el.dataset.k === 'coc.gt') return ct.coc.kieu;
    return el.dataset.so || '';
  }
  var LOI = { tien: 'Chỉ nhập số tiền, tối đa 15 chữ số.', pt: 'Nhập số từ 0 đến 100.', sl: 'Nhập số từ 0 đến 999.999,999.' };
  function docO(kieu, s) { return kieu === 'tien' ? T.docTienNhap(s) : kieu === 'pt' ? T.docPhanTram(s) : T.docSoLuong(s); }
  function vietO(kieu, v) { return v === '' || v == null ? '' : kieu === 'tien' ? T.nhom(v) : kieu === 'pt' ? T.vietPhanTram(v) : T.vietSoLuong(v); }
  function baoLoiO(el, kieu, sai) {
    if (sai) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    var khung = el.closest('li') || el.closest('.o'), p = khung && khung.querySelector('.loi');
    if (!p) return;
    if (!p.id) p.id = 'loi-' + Math.random().toString(36).slice(2, 8);
    if (sai) el.setAttribute('aria-describedby', p.id); else el.removeAttribute('aria-describedby');
    var con = khung.querySelector('[aria-invalid=true]');
    hienLoi(p, sai ? LOI[kieu] : con ? p.textContent : '');
  }
  // Trả về giá trị để lưu; ô sai coi như trống và có báo lỗi ngay dưới ô.
  function nhapSo(el, kieu) {
    var v = docO(kieu, el.value);
    baoLoiO(el, kieu, v === undefined);
    if (v == null) return el.dataset.k === 'vat' ? null : '';
    return kieu === 'tien' ? String(v) : v;
  }

  function doMau() {
    form.querySelectorAll('[data-k]').forEach(function (el) {
      var v = lay(el.dataset.k), kieu = kieuSo(el);
      if (el.type === 'checkbox') el.checked = v;
      else el.value = kieu ? vietO(kieu, v) : v;
      if (kieu) baoLoiO(el, kieu, false);
    });
    ['loai', 'cach', 'mau', 'sac'].forEach(function (n) {
      document.querySelectorAll('input[name=' + n + ']').forEach(function (r) { r.checked = r.value === ct[n]; });
    });
    veLogo(); veDong(); hinhThuc(); ve();
    $('so-luu').textContent = ds.length;
  }
  function hinhThuc() {
    var bg = ct.loai === 'bao-gia', pt = ct.loai === 'phieu-thu', bang = ct.cach === 'bang';
    form.querySelector('.chi-bg').hidden = !bg;
    form.querySelector('.khong-bg').hidden = bg;
    $('o-cach').hidden = bg;
    $('o-bang').hidden = !bang; $('o-sotien').hidden = bang; $('o-cong').hidden = !bang;
    $('td-khach').textContent = pt ? 'Người nộp tiền' : bg ? 'Khách hàng' : 'Gửi tới';
    $('l-kten').textContent = pt ? 'Họ tên người nộp' : bg ? 'Tên khách' : 'Kính gửi (công ty, phòng ban hoặc người nhận)';
    $('td-tien').textContent = bg ? 'Hàng hoá, công việc' : 'Số tiền';
    $('l-nd').textContent = pt ? 'Lý do nộp' : bg ? 'Nội dung báo giá (không bắt buộc)' : 'Nội dung thanh toán';
    $('l-coc').textContent = bg ? 'Đặt cọc' : pt ? 'Đã thu trước' : 'Đã thanh toán trước';
    $('s-coc').setAttribute('aria-label', $('l-coc').textContent + ' tính theo');
    $('o-cong').querySelector('h2').textContent = 'Giảm giá, phí, VAT, ' + $('l-coc').textContent.toLowerCase();
  }

  function tao(the, thuoc) { var e = document.createElement(the); Object.assign(e, thuoc || {}); return e; }
  function icon(ten) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#' + ten); s.append(u); s.setAttribute('aria-hidden', 'true'); return s;
  }
  function veDong() {
    $('dong').replaceChildren.apply($('dong'), ct.dong.map(function (x, i) {
      var li = tao('li'), ten = tao('div', { className: 'dong-ten' });
      var id = 'd' + i + '-', o = tao('textarea', { id: id + 'ten', value: x.ten, rows: 1, maxLength: 1000 });
      o.dataset.d = 'ten';
      var xoa = tao('button', { type: 'button', className: 'nut bieu', ariaLabel: 'Xoá dòng ' + (i + 1) });
      xoa.setAttribute('aria-label', 'Xoá dòng ' + (i + 1)); xoa.dataset.xoa = ''; xoa.append(icon('i-xoa'));
      ten.append(tao('label', { htmlFor: o.id, textContent: 'Tên hàng, công việc' }), o, xoa);
      ten.className += ' dong-o-ten';
      li.append(ten);
      [['dvt', 'Đơn vị', x.dvt, 'text'], ['sl', 'Số lượng', vietO('sl', x.sl), 'decimal'], ['gia', 'Đơn giá (đồng)', vietO('tien', x.gia), 'numeric']].forEach(function (f) {
        var d = tao('div', { className: 'dong-o' }), inp = tao('input', { id: id + f[0], value: f[2] });
        inp.dataset.d = f[0]; inp.inputMode = f[3];
        if (f[0] === 'dvt') { inp.maxLength = 30; inp.placeholder = 'cái, m², công'; } else inp.className = 'tien';
        d.append(tao('label', { htmlFor: inp.id, textContent: f[1] }), inp);
        li.append(d);
      });
      var tt = tao('p', { className: 'dong-tt' });
      tt.append('Thành tiền ', tao('output'));
      li.append(tao('p', { className: 'loi', hidden: true }), tt);
      return li;
    }));
    $('dong').querySelectorAll('textarea').forEach(cao);
    $('b-themdong').disabled = ct.dong.length >= C.MAX_DONG;
  }
  function cao(t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = Math.max(44, t.scrollHeight + 2) + 'px'; }
  function themDong() {
    if (ct.dong.length >= C.MAX_DONG) return bao('Mỗi tờ tối đa ' + C.MAX_DONG + ' dòng.');
    ct.dong.push(C.dongMoi()); veDong(); doi();
    $('d' + (ct.dong.length - 1) + '-ten').focus();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) {
    var el = e.target;
    if (el.dataset.d) {
      var x = ct.dong[Array.prototype.indexOf.call($('dong').children, el.closest('li'))], f = el.dataset.d;
      if (f === 'sl') { var n = nhapSo(el, 'sl'); x.sl = n === '' ? 0 : n; }
      else if (f === 'gia') x.gia = nhapSo(el, 'tien');
      else { x[f] = el.value; if (f === 'ten') cao(el); }
      return doi();
    }
    if (!el.dataset.k || el.tagName === 'SELECT') return;
    var kieu = kieuSo(el);
    dat(el.dataset.k, el.type === 'checkbox' ? el.checked : kieu ? nhapSo(el, kieu) : el.value);
    doi();
  });
  form.addEventListener('focusout', function (e) {   // rời ô thì viết lại số cho dễ đọc
    var el = e.target, kieu = el.dataset.d === 'gia' ? 'tien' : el.dataset.d === 'sl' ? 'sl' : el.dataset.k ? kieuSo(el) : '';
    if (!kieu) return;
    var v = docO(kieu, el.value);
    if (v != null) el.value = vietO(kieu, v);
  });
  form.addEventListener('change', function (e) {
    var el = e.target;
    if (el.tagName === 'SELECT') {           // đổi % <-> đồng: số cũ không còn nghĩa, xoá đi
      var k = el.dataset.k.split('.')[0];
      ct[k] = { kieu: el.value, gt: '' };
      var o = form.querySelector('[data-k="' + k + '.gt"]'); o.value = ''; baoLoiO(o, el.value, false);
      return doi();
    }
    if (el.name === 'loai') doiLoai(el.value);
    if (el.name === 'cach') { ct.cach = el.value; hinhThuc(); veDong(); doi(); }
  });
  form.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.dataset.d === 'gia') { e.preventDefault(); if (e.target.closest('li') === $('dong').lastElementChild) themDong(); }
    else if (e.target.tagName === 'INPUT') e.preventDefault();
  });
  form.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hl) { ct.hieuLuc = C.congNgay(ct.ngay || homNay(), +b.dataset.hl); $('f-hieuluc').value = ct.hieuLuc; doi(); }
    if ('xoa' in b.dataset) {
      var cua = ct, i = Array.prototype.indexOf.call($('dong').children, b.closest('li')), cu = ct.dong.splice(i, 1)[0], thay = null;
      if (!ct.dong.length) { thay = C.dongMoi(); ct.dong.push(thay); }
      veDong(); doi();
      $('d' + Math.min(i, ct.dong.length - 1) + '-ten').focus();
      if (cu.ten || cu.gia) bao('Đã xoá dòng ' + (i + 1) + '.', 'Hoàn tác', function () {
        if (thay && cua.dong[0] === thay && !thay.ten && !thay.gia) cua.dong.shift();
        cua.dong.splice(i, 0, cu); veDong(); doi();
      });
    }
  });
  $('b-themdong').onclick = themDong;

  function doiLoai(moi) {
    var cu = ct.loai, nam = (ct.ngay || homNay()).slice(0, 4);
    if (cu === moi) return;
    ct.loai = moi;
    if (!ct.so || new RegExp('^' + C.LOAI[cu].dau + '-\\d{4}-\\d+$').test(ct.so)) ct.so = C.soKeTiep(moi, nam, ds.filter(function (c) { return c !== ct; }));
    if (ct.ky.join('|') === C.LOAI[cu].ky.join('|')) ct.ky = C.LOAI[moi].ky.slice();
    var coBang = ct.dong.some(function (x) { return x.ten || x.gia; });
    if (moi === 'bao-gia') ct.cach = 'bang';
    else if (moi === 'phieu-thu' && !coBang) ct.cach = 'mot';
    doMau(); doi();
  }

  /* ---------- Logo: vẽ lại bằng canvas nên chỉ còn điểm ảnh, tối đa 480px ---------- */
  function veLogo() {
    var o = $('logo-xem'); o.replaceChildren();
    if (ct.logo) o.append(tao('img', { src: ct.logo, alt: '' }));
    $('b-bologo').hidden = !ct.logo;
    $('nhan-logo').textContent = ct.logo ? 'Đổi logo' : 'Chọn logo';
    hienLoi($('loi-logo'), '');
  }
  $('f-logo').onchange = function () {
    var f = this.files[0], cua = ct; this.value = '';
    if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, hh = img.naturalHeight, r = Math.min(1, 480 / Math.max(w, hh));
      var c = tao('canvas', { width: Math.max(1, Math.round(w * r)), height: Math.max(1, Math.round(hh * r)) }), g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      var s = c.toDataURL('image/png');
      if (s.length > 200000) {
        g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        s = c.toDataURL('image/jpeg', 0.88);
      }
      URL.revokeObjectURL(url);
      if (!C.laLogo(s)) return hienLoi($('loi-logo'), 'Không dùng được ảnh này. Hãy thử ảnh PNG hoặc JPG khác.');
      cua.logo = s;
      if (cua === ct) { veLogo(); doi(); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); hienLoi($('loi-logo'), 'Không mở được ảnh. Hãy chọn file PNG, JPG hoặc WebP.'); };
    img.src = url;
  };
  $('b-bologo').onclick = function () { ct.logo = ''; veLogo(); doi(); $('f-logo').focus(); };

  /* ---------- Nhiều tờ ---------- */
  function moTo(c) { ct = c; doMau(); luuNgay(); if (congcu.classList.contains('dangxem')) xemTo(false); }
  function toMoi(loai) {
    var c = C.taoMoi(loai, homNay());
    if (ct) { c.ben = Object.assign({}, ct.ben); c.logo = ct.logo; c.mau = ct.mau; c.sac = ct.sac; }
    c.so = C.soKeTiep(loai, c.ngay.slice(0, 4), ds);
    c.sua = Date.now();
    ds.unshift(c);
    return c;
  }
  function banSao(c) {
    var m = JSON.parse(JSON.stringify(c));
    m.id = C.taoId(); m.ngay = homNay(); m.sua = Date.now();
    m.so = C.soKeTiep(m.loai, m.ngay.slice(0, 4), ds);
    // giữ nguyên số ngày hiệu lực so với ngày lập
    if (c.hieuLuc && c.ngay && c.hieuLuc >= c.ngay) m.hieuLuc = C.congNgay(m.ngay, Math.round((Date.parse(c.hieuLuc) - Date.parse(c.ngay)) / 864e5));
    ds.unshift(m);
    return m;
  }
  $('b-moi').onclick = function () { moTo(toMoi(ct.loai)); bao('Đã mở tờ mới, số ' + ct.so + '.'); $('f-kten').focus({ preventScroll: true }); };
  $('b-nhanban').onclick = function () { moTo(banSao(ct)); bao('Đã nhân bản thành ' + ct.so + ', ngày hôm nay.'); };

  var dDs = $('d-ds');
  function veDs() {
    $('so-luu').textContent = ds.length;
    $('ds').replaceChildren.apply($('ds'), ds.map(function (c) {
      var k = T.tinh(c), li = tao('li', { className: c === ct ? 'dang' : '' });
      var mo = tao('button', { type: 'button', className: 'mo' });
      if (c === ct) mo.setAttribute('aria-current', 'true');
      mo.append(tao('b', { textContent: C.LOAI[c.loai].ten + ' ' + (c.so || 'chưa có số') }),
        tao('span', { textContent: (c.khach.ten || 'Chưa ghi tên khách') + ', ' + T.nhom(VeTo.soChinh(c, k)) + ' đ' + (c.ngay ? ', ngày ' + c.ngay.split('-').reverse().join('/') : '') }));
      mo.onclick = function () { dDs.close(); moTo(c); };
      var nb = tao('button', { type: 'button', className: 'nut bieu' }), x = tao('button', { type: 'button', className: 'nut bieu' });
      nb.setAttribute('aria-label', 'Nhân bản ' + (c.so || 'tờ này')); nb.append(icon('i-chep'));
      x.setAttribute('aria-label', 'Xoá ' + (c.so || 'tờ này')); x.append(icon('i-xoa'));
      nb.onclick = function () { dDs.close(); moTo(banSao(c)); bao('Đã nhân bản thành ' + ct.so + ', ngày hôm nay.'); };
      x.onclick = function () {
        hoi('Xoá ' + C.LOAI[c.loai].ten.toLowerCase() + ' ' + (c.so || 'chưa có số') + '? Xoá rồi không lấy lại được.', 'Xoá tờ này', function () {
          ds = ds.filter(function (y) { return y !== c; });
          if (c === ct) { var ke = ds[0] || toMoi(c.loai); moTo(ke); } else luuNgay();
          veDs();
        });
      };
      li.append(mo, nb, x);
      return li;
    }));
  }
  function baoDs(s) { $('ds-bao').textContent = s; }
  $('b-danhsach').onclick = function () { veDs(); baoDs('Giấy tờ chỉ lưu trên máy này. Xuất file để giữ một bản dự phòng.'); dDs.showModal(); };
  dDs.querySelector('[data-dong]').onclick = function () { dDs.close(); };

  $('b-xuat').onclick = function () {
    var url = URL.createObjectURL(new Blob([JSON.stringify(C.dongGoi(ds), null, 1)], { type: 'application/json' }));
    var a = tao('a', { href: url, download: 'giay-to-' + homNay() + '.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    baoDs('Đã xuất ' + ds.length + ' tờ ra file.');
  };
  $('f-nhap').onchange = function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    if (f.size > 20e6) return baoDs('File lớn quá 20 MB nên không nhập được.');
    f.text().then(function (s) {
      var r = C.moGoi(s, homNay());
      ds = r.ds.concat(ds); luuNgay(); veDs();
      baoDs('Đã thêm ' + r.ds.length + ' tờ. Các tờ cũ giữ nguyên.' + (r.bo ? ' Bỏ qua ' + r.bo + ' mục không đọc được.' : ''));
    }).catch(function (e) { baoDs(e.message); });
  };
  $('b-xoahet').onclick = function () {
    hoi('Xoá toàn bộ ' + ds.length + ' tờ, thông tin bên bạn và logo khỏi máy này? Xoá rồi không lấy lại được.', 'Xoá tất cả', function () {
      clearTimeout(henLuu); henLuu = 0;
      try { localStorage.removeItem(KHO); } catch (e) { /* không có gì để xoá */ }
      ds = []; ct = null; ct = toMoi('bao-gia'); doMau(); veDs();
      $('trangthai').textContent = 'Đã xoá dữ liệu trên máy này';
      dDs.close(); bao('Đã xoá dữ liệu trên máy này.');
    });
  };
  $('b-vidu').onclick = function () {
    var c = toMoi('bao-gia');
    Object.assign(c, {
      ben: { ten: 'Xưởng mộc Ví Dụ', dc: 'Số 1 đường Ví Dụ, phường Ví Dụ', dt: '0900 000 000', email: '', mst: '', tk: '' }, logo: '',
      khach: { ten: 'Chị Khách Mẫu', dc: 'Căn hộ 01, chung cư Ví Dụ', dt: '', mst: '' }, noiDung: 'Đóng và lắp tủ bếp',
      hieuLuc: C.congNgay(c.ngay, 15), coc: { kieu: 'pt', gt: 3000 }, phi: { ten: 'Vận chuyển, lắp đặt', tien: '600000', vat: false },
      dong: [{ ten: 'Tủ bếp dưới, gỗ công nghiệp chống ẩm', dvt: 'm dài', sl: 3200, gia: '2800000' }, { ten: 'Tủ bếp trên, cánh phủ melamine', dvt: 'm dài', sl: 2500, gia: '2400000' }, { ten: 'Bản lề giảm chấn', dvt: 'cái', sl: 16000, gia: '45000' }],
      ghiChu: 'Giao và lắp trong 12 ngày kể từ ngày nhận cọc.\nGiá chưa gồm mặt đá và chậu rửa.'
    });
    dDs.close(); moTo(c); bao('Đây là tờ ví dụ. Giấy tờ của bạn vẫn nằm trong mục Đã lưu.');
  };

  var viecHoi = null;
  function hoi(cau, nut, viec) { $('hoi-cau').textContent = cau; $('hoi-co').textContent = nut; viecHoi = viec; $('d-hoi').showModal(); $('hoi-khong').focus(); }
  $('hoi-khong').onclick = function () { $('d-hoi').close(); };
  $('hoi-co').onclick = function () { $('d-hoi').close(); viecHoi(); };

  var henBao = 0;
  function bao(chu, nut, viec) {
    var o = $('bao'); o.replaceChildren(tao('span', { textContent: chu }));
    if (nut) o.append(tao('button', { type: 'button', className: 'nut', textContent: nut, onclick: function () { o.classList.remove('hien'); viec(); } }));
    o.classList.add('hien');
    clearTimeout(henBao); henBao = setTimeout(function () { o.classList.remove('hien'); }, nut ? 8000 : 4000);
  }

  /* ---------- Xem và in ---------- */
  document.querySelectorAll('input[name=mau],input[name=sac]').forEach(function (r) { r.onchange = function () { ct[r.name] = r.value; doi(); }; });
  function xemTo(bat) {
    congcu.classList.toggle('dangxem', bat);
    $('b-xem').querySelector('span').textContent = bat ? 'Sửa' : 'Xem tờ giấy';
    $('b-xem').querySelector('use').setAttribute('href', bat ? '#i-sua' : '#i-xem');
    if (!bat) $('dong').querySelectorAll('textarea').forEach(cao);
    coTo();
  }
  $('b-xem').onclick = function () { xemTo(!congcu.classList.contains('dangxem')); congcu.scrollIntoView(); };
  $('b-cothat').onclick = function () {
    var that = congcu.classList.toggle('cothat');
    this.setAttribute('aria-pressed', that); this.textContent = that ? 'Thu vừa màn hình' : 'Xem cỡ thật'; coTo();
  };
  window.addEventListener('resize', coTo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(coTo);

  // Tên file PDF mặc định lấy theo tiêu đề trang
  window.addEventListener('beforeprint', function () {
    document.title = [C.LOAI[ct.loai].ten, ct.so, ct.khach.ten].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 120);
  });
  window.addEventListener('afterprint', function () { document.title = goc; });
  $('b-in').onclick = function () {
    if (henLuu) luuNgay();
    window.print();
  };

  /* ---------- Ô đổi số thành chữ ---------- */
  function doiChu() {
    var el = $('f-doi'), s = el.value, v = T.docTienNhap(s), sai = v === undefined, ra = $('doi-chu');
    if (sai) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    hienLoi(el.parentNode.querySelector('.loi'), sai ? LOI.tien : '');
    ra.textContent = v == null ? '' : SoThanhChu.docTien(v);
    $('b-chepchu').disabled = v == null;
  }
  $('f-doi').oninput = doiChu;
  $('f-doi').onblur = function () { var v = T.docTienNhap(this.value); if (v != null) this.value = T.nhom(v); };
  $('b-chepchu').onclick = function () {
    var chu = $('doi-chu').textContent;
    function chon() { var r = document.createRange(); r.selectNodeContents($('doi-chu')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); bao('Trình duyệt chặn chép tự động. Dòng chữ đã được bôi đen, bạn chép bằng tay.'); }
    if (navigator.clipboard) navigator.clipboard.writeText(chu).then(function () { bao('Đã chép dòng chữ.'); }, chon); else chon();
  };

  /* ---------- Bắt đầu ---------- */
  docKho();
  if (!ct) ct = toMoi('bao-gia');
  if (!matchMedia('(min-width:1000px)').matches && ct.ben.ten) form.querySelector('.phan').open = false;
  doMau(); doiChu();
  $('trangthai').textContent = 'Tự lưu trên máy này khi bạn nhập';
})();
