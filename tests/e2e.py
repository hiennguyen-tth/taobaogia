"""Kiểm thử trên trình duyệt thật. Chạy: python3 tests/e2e.py [thư mục lưu ảnh]"""
import base64, functools, http.server, json, os, re, struct, subprocess, sys, tempfile, threading, zlib
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()
class Im(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Im, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'
qua = hong = 0
def ok(dk, ten, them=''):
    global qua, hong
    if dk: qua += 1
    else: hong += 1; print('HỎNG:', ten, them)
def png(w=900, h=300):
    raw = b''.join(b'\0' + b''.join(bytes([38, 44, 105] if (x // 60 + y // 60) % 2 else [240, 185, 199]) for x in range(w)) for y in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
LOGO = os.path.join(tempfile.mkdtemp(), 'logo.png'); open(LOGO, 'wb').write(png())

def trang(b, w, h, **k):
    ctx = b.new_context(viewport={'width': w, 'height': h}, locale='vi-VN', accept_downloads=True, **k)
    p = ctx.new_page(); p.loi = []; p.ngoai = []
    p.on('pageerror', lambda e: p.loi.append(str(e)))
    p.on('console', lambda m: p.loi.append(m.text) if m.type == 'error' else None)
    p.on('request', lambda r: p.ngoai.append(r.url) if not r.url.startswith((URL, 'data:', 'blob:')) else None)
    p.goto(URL); p.evaluate('document.fonts.ready'); return p
def tran(p): return p.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
def shot(p, ten, **k): p.screenshot(path=f'{OUT}/{ten}.png', **k)
def chu(p, s='#to'): return p.locator(s).evaluate('e=>e.innerText')

def luong(b, w, h):
    d = w < 1000; p = trang(b, w, h, has_touch=d, is_mobile=d); T = f'{w}: '
    shot(p, f'{w}-1-dau')
    ok(tran(p) <= 0, T + 'tràn ngang lúc đầu', tran(p))
    p.fill('#f-bten', 'Cơ sở nhôm kính <b>Thử</b>'); p.fill('#f-bdc', '12 Lê Lợi'); p.fill('#f-bdt', '0900000000')
    p.set_input_files('#f-logo', LOGO); p.wait_for_selector('#logo-xem img')
    p.fill('#f-kten', '<img src=x onerror=alert(1)>'); p.click('[data-hl="15"]')
    p.fill('#d0-ten', 'Cửa nhôm'); p.fill('#d0-dvt', 'm²'); p.fill('#d0-sl', '2,5'); p.fill('#d0-gia', '1850000'); p.press('#d0-gia', 'Enter')
    ok(p.input_value('#d0-gia') == '1.850.000', T + 'định dạng tiền khi rời ô')
    ok(p.evaluate('document.activeElement.id') == 'd1-ten', T + 'Enter thêm dòng mới')
    p.fill('#d1-ten', 'Công lắp đặt'); p.fill('#d1-gia', '500000')
    # 2,5 x 1.850.000 = 4.625.000; + 500.000 = 5.125.000; giảm 10% = 512.500 -> 4.612.500; VAT 8% = 369.000; phí 200.000 -> 5.181.500; cọc 2.000.000 -> 3.181.500
    p.fill('#f-giam', '10'); p.fill('#f-vat', '8'); p.fill('#f-phi', '200000'); p.fill('#f-coc', '2000000'); p.fill('#f-ghichu', 'Bảo hành 12 tháng'); p.keyboard.press('Tab')
    ok(p.text_content('#chan-tong') == '5.181.500 đ', T + 'tổng ở thanh dưới', p.text_content('#chan-tong'))
    p.locator('#dong').scroll_into_view_if_needed(); shot(p, f'{w}-2-nhap', full_page=True)
    p.fill('#d1-gia', 'abc'); ok(p.get_attribute('#d1-gia', 'aria-invalid') == 'true' and p.locator('#dong li').nth(1).locator('.loi').is_visible(), T + 'báo lỗi ô sai')
    p.fill('#d1-gia', '500000'); ok(not p.locator('#dong li').nth(1).locator('.loi').is_visible(), T + 'hết lỗi khi sửa')
    p.click('#dong li:nth-child(2) [data-xoa]'); ok(p.locator('#dong li').count() == 1, T + 'xoá dòng')
    p.click('#bao button'); ok(p.locator('#dong li').count() == 2 and p.text_content('#chan-tong') == '5.181.500 đ', T + 'hoàn tác xoá dòng')
    if d: p.click('#b-xem')
    ok(p.locator('#to').is_visible(), T + 'thấy tờ giấy')
    s = p.text_content('#to')
    for x in ['4.625.000', '-512.500 đ', '369.000 đ', '5.181.500 đ', '3.181.500 đ', 'Năm triệu một trăm tám mươi mốt nghìn năm trăm đồng', '<img src=x onerror=alert(1)>', '<b>Thử</b>', 'Bảo hành 12 tháng', 'BG-2026-001']:
        ok(x in s, T + 'tờ giấy có ' + x)
    ok(p.locator('#to img').count() == 1 and p.locator('#to .t-ben b').count() == 0, T + 'không chèn HTML của người dùng')
    for m in ['ke-o', 'dai-mau', 'it-muc']:
        p.locator(f'input[name=mau][value={m}]').check(force=True)
        ok(p.get_attribute('#to', 'data-mau') == m and '5.181.500' in p.text_content('#to'), T + 'kiểu ' + m)
        p.wait_for_timeout(80); shot(p, f'{w}-3-{m}')
    p.locator('input[name=sac][value=luc]').check(force=True); ok(p.get_attribute('#to', 'data-sac') == 'luc', T + 'đổi màu')
    ok(tran(p) <= 0, T + 'tràn ngang khi xem', tran(p))
    p.click('#b-cothat'); ok(tran(p) <= 0, T + 'tràn ngang cỡ thật', tran(p)); p.click('#b-cothat')
    if d: p.click('#b-xem')
    p.wait_for_timeout(450); p.reload(); p.wait_for_selector('#to *', state='attached')
    ok(p.input_value('#f-kten').startswith('<img') and p.text_content('#chan-tong') == '5.181.500 đ' and p.get_attribute('#to', 'data-sac') == 'luc' and p.locator('#logo-xem img').count() == 1, T + 'còn dữ liệu sau khi tải lại')
    # nhân bản rồi đổi thành đề nghị thanh toán
    p.click('#b-nhanban'); ok(p.input_value('#f-so') == 'BG-2026-002', T + 'số nhân bản', p.input_value('#f-so'))
    p.locator('input[name=loai][value=de-nghi]').check(force=True)
    ok(p.input_value('#f-so') == 'DN-2026-001', T + 'số theo loại mới'); ok(p.text_content('#chan-tong') == '3.181.500 đ', T + 'đề nghị phần còn lại', p.text_content('#chan-tong'))
    ok('Ba triệu một trăm tám mươi mốt nghìn năm trăm đồng' in p.text_content('#to'), T + 'bằng chữ phần còn lại')
    p.click('#b-moi'); p.locator('input[name=loai][value=phieu-thu]').check(force=True)
    p.fill('#f-kten', 'Anh Bình'); p.fill('#f-nd', 'Trả tiền cửa nhôm'); p.fill('#f-sotien', '2000000')
    s = p.text_content('#to'); ok('Hai triệu đồng' in s and 'Lý do nộp' in s and 'Người thu tiền' in s and 'table' not in p.inner_html('#to'), T + 'phiếu thu một khoản')
    ok(p.input_value('#f-bten').startswith('Cơ sở'), T + 'tờ mới lấy lại bên bán')
    # danh sách, xuất, nhập, xoá
    p.click('#b-danhsach'); ok(p.locator('#ds li').count() == 3, T + 'ba tờ đã lưu'); shot(p, f'{w}-4-danhsach')
    with p.expect_download() as dl: p.click('#b-xuat')
    f = dl.value.path(); o = json.load(open(f)); ok(len(o['chung_tu']) == 3, T + 'file xuất đủ tờ')
    moi = os.path.join(tempfile.mkdtemp(), 'x.json'); open(moi, 'w').write(json.dumps(o))
    p.set_input_files('#f-nhap', moi); p.wait_for_function("document.querySelectorAll('#ds li').length==6"); ok(True, '')
    open(moi, 'w').write('{"a":1}'); p.set_input_files('#f-nhap', moi); p.wait_for_function("document.getElementById('ds-bao').textContent.includes('không phải file xuất')"); ok(p.locator('#ds li').count() == 6, T + 'file sai không đổi gì')
    p.locator('#ds li').first.locator('button').nth(2).click(); p.click('#hoi-khong'); ok(p.locator('#ds li').count() == 6, T + 'giữ lại')
    p.locator('#ds li').first.locator('button').nth(2).click(); p.click('#hoi-co'); ok(p.locator('#ds li').count() == 5, T + 'xoá một tờ')
    p.click('#b-xoahet'); p.click('#hoi-co')
    ok(p.evaluate("localStorage.getItem('bao-gia.v1')") is None and p.input_value('#f-bten') == '' and p.input_value('#f-so') == 'BG-2026-001', T + 'xoá sạch dữ liệu')
    p.reload(); ok(p.input_value('#f-bten') == '', T + 'tải lại vẫn sạch')
    p.fill('#f-doi', '1005000'); ok(p.text_content('#doi-chu') == 'Một triệu không trăm linh năm nghìn đồng', T + 'đổi số thành chữ')
    p.fill('#f-doi', '12x'); ok(p.locator('.doi .loi').is_visible() and p.text_content('#doi-chu') == '', T + 'đổi số báo lỗi')
    p.fill('#f-doi', '1254000'); shot(p, f'{w}-5-ca-trang', full_page=True)
    ok(not p.loi, T + 'lỗi console', p.loi); ok(not p.ngoai, T + 'gọi ra ngoài', p.ngoai)
    p.context.close()

def mau(n, **k):
    TEN = ['Ống nhựa PVC phi 27', 'Dây điện đôi 2x2,5 mm², lõi đồng, cuộn 100 m, có vỏ bọc chống cháy', 'Công thợ sơn nước hai lớp', 'Xi măng', 'Cát vàng']
    c = dict(loai='bao-gia', id=f'cthu{n}abc', so='BG-2026-0%02d' % n, ngay='2026-12-28', hieuLuc='2027-01-12', mau='ke-o', sac='xanh-muc', cach='bang',
        ben=dict(ten='Cửa hàng vật liệu Thử Nghiệm', dc='12 đường Thử, phường Mẫu, TP. Mẫu', dt='0900 000 000', email='thu@example.com', mst='', tk='000 000 000, Ngân hàng Mẫu, NGUYEN VAN THU'),
        logo='data:image/png;base64,' + base64.b64encode(png()).decode(), khach=dict(ten='Công ty Khách Mẫu', dc='45 đường Mẫu', dt='0911 000 000', mst=''), noiDung='Cung cấp vật tư sửa nhà',
        dong=[dict(ten=TEN[i % 5], dvt=['cây', 'cuộn', 'công', 'bao', 'm³'][i % 5], sl=[4000, 1500, 12000, 20000, 3250][i % 5], gia=['45000', '1250000', '450000', '92000', '520000'][i % 5]) for i in range(n)],
        giam=dict(kieu='pt', gt=500), vat=800, phi=dict(ten='Vận chuyển', tien='300000', vat=False), coc=dict(kieu='pt', gt=3000), ghiChu='Giao hàng trong 3 ngày.\nĐổi trả trong 7 ngày nếu hàng lỗi.', ky=['Khách hàng', '', 'Người báo giá'], sua=1)
    c.update(k); return c
def nap(p, c):
    p.evaluate("c=>{localStorage.setItem('bao-gia.v1',JSON.stringify({dang:c.id,logo:[],ds:[c]}))}", c); p.reload(); p.evaluate('document.fonts.ready'); p.wait_for_selector('#to *', state='attached')
def pdf(p, ten):
    f = f'{OUT}/{ten}.pdf'; p.pdf(path=f, prefer_css_page_size=True, print_background=False)
    pg = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout.split('\f')[:-1]
    ct = subprocess.run(['pdfinfo', f], capture_output=True, text=True).stdout
    subprocess.run(['pdftoppm', '-r', '60', '-png', f, f[:-4]]); return pg, ct
def intest(b):
    p = trang(b, 390, 844)
    for m in ['ke-o', 'dai-mau', 'it-muc']:
        for n in [1, 12, 60]:
            c = mau(n, mau=m); nap(p, c)
            uoc = p.evaluate("(document.getElementById('b-xem').click(),document.getElementById('sotrang').textContent)")
            pg, ct = pdf(p, f'in-{m}-{n}'); t = f'in {m} {n} dòng: '; het = '\n'.join(pg)
            ok(re.search(r'59[45]\.\d+ x 84[12]', ct), t + 'khổ A4')
            stt = [int(x) for x in re.findall(r'^\s*(\d+)\s+(?:Ống|Dây|Công thợ|Xi|Cát)', het, re.M)]
            ok(sorted(stt) == list(range(1, n + 1)), t + 'đủ dòng', stt)
            for i, x in enumerate(pg):
                if re.search(r'^\s*\d+\s+(?:Ống|Dây|Công thợ|Xi|Cát)', x, re.M): ok('Đơn giá' in x, t + f'tiêu đề bảng trang {i+1}')
                ok(f'Trang {i+1}/{len(pg)}' in x, t + 'số trang')
            ky = [i for i, x in enumerate(pg) if 'Người báo giá' in x]; ok(len(ky) == 1 and '(Ký, ghi rõ họ tên)' in pg[ky[0]] and 'Khách hàng' in pg[ky[0]], t + 'khối chữ ký một trang')
            ok(len(pg) == 1 if n == 1 else len(pg) <= (2 if n == 12 else 4), t + 'số trang hợp lý', len(pg))
            ok('7 ngày nếu hàng lỗi' in pg[ky[0]], t + 'chữ ký không nằm trơ một trang')
            for x in ['Shopee', 'Ủng hộ', 'hoá đơn điện tử', 'Thêm dòng']: ok(x not in het, t + 'không in ' + x)
            ok((f'khoảng {len(pg)} trang' if len(pg) > 1 else 'Vừa 1 trang') in uoc, t + 'ước số trang', (uoc, len(pg)))
            print(f'{t}{len(pg)} trang; màn hình báo: {uoc}')
    for m in ['ke-o', 'dai-mau', 'it-muc']:   # tờ 12 dòng thông thường: tên ngắn, không logo
        c = mau(12, mau=m, logo=''); [x.update(ten='Xi măng') for x in c['dong']]; nap(p, c); pg, _ = pdf(p, f'in-{m}-12-gon'); ok(len(pg) == 1, f'in {m} 12 dòng ngắn vừa một trang', len(pg))
    for ten, c in [('phieu-thu', mau(1, loai='phieu-thu', cach='mot', soTien='15400000', kemTheo='01 hợp đồng', noiDung='Đặt cọc cửa nhôm', ky=['Người nộp tiền', 'Thủ quỹ', 'Người thu tiền'])), ('de-nghi', mau(3, loai='de-nghi', mau='dai-mau', sac='nau', ky=['Người đề nghị thanh toán', '', 'Người duyệt'])), ('trong', dict(loai='bao-gia', id='ctrong123', so='', ngay='', dong=[])),
                   ('so-lon', mau(1, dong=[dict(ten='Dài' * 120, dvt='bộ', sl=999999999, gia='999999999999999')], ghiChu='Dòng ghi chú dài.\n' * 60))]:
        nap(p, c); pg, _ = pdf(p, 'in-' + ten); ok(len(pg) == (1 if ten != 'so-lon' else len(pg)), 'in ' + ten, len(pg))
    ok(not p.loi and not p.ngoai, 'lỗi khi in', p.loi + p.ngoai); p.context.close()

def khac(b):
    for w in (360, 320, 768, 1000, 1920):
        p = trang(b, w, 740); nap(p, mau(12)); ok(tran(p) <= 0, f'tràn ngang {w}', tran(p))
        if w < 1000: p.click('#b-xem'); ok(tran(p) <= 0, f'tràn ngang xem {w}', tran(p))
        if w in (360, 768): shot(p, f'{w}-xem')
        nho = p.evaluate("""()=>[...document.querySelectorAll('button,input:not([type=file]),select,textarea,summary,a')].filter(e=>e.offsetParent&&e.type!='checkbox').map(e=>[e.id||e.textContent.trim()||e.name,Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
        ok(not nho, f'vùng bấm nhỏ {w}', nho); p.context.close()
    # bị chặn lưu trữ, kho hỏng
    ctx = b.new_context(viewport={'width': 390, 'height': 844}); p = ctx.new_page(); loi = []; p.on('pageerror', lambda e: loi.append(str(e)))
    p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('chặn')}})"); p.goto(URL)
    p.fill('#f-kten', 'A'); p.wait_for_selector('#canhbao:not([hidden])'); ok(not loi, 'chặn lưu trữ', loi); ctx.close()
    for x in ['{', 'null', '{"ds":[null,1,{"loai":"zz"}]}', '{"ds":[{"loai":"bao-gia","dong":"x"}],"logo":5}']:
        p = trang(b, 390, 844); p.evaluate("x=>localStorage.setItem('bao-gia.v1',x)", x); p.reload(); ok(p.input_value('#f-so') is not None and p.locator('#dong li').count() == 1 and not p.loi, 'kho hỏng ' + x, p.loi); p.context.close()
    # hai thẻ
    p = trang(b, 1280, 800); q = p.context.new_page(); q.goto(URL); q.fill('#f-kten', 'thẻ hai'); q.wait_for_timeout(500)
    ok(p.locator('#canhbao').is_visible(), 'báo khi thẻ khác sửa'); p.fill('#f-kten', 'thẻ một'); p.wait_for_timeout(500)
    ok('thẻ hai' in p.evaluate("localStorage.getItem('bao-gia.v1')"), 'không ghi đè thẻ khác'); p.context.close()
    # tờ ví dụ, tên file PDF
    p = trang(b, 1280, 800); p.click('#b-danhsach'); p.click('#b-vidu'); p.wait_for_timeout(200); shot(p, '1280-vidu')
    ok(p.text_content('#chan-tong') == '16.280.000 đ', 'tờ ví dụ', p.text_content('#chan-tong'))  # 8.960.000+6.000.000+720.000+600.000
    p.evaluate("window.print=()=>{dispatchEvent(new Event('beforeprint'));window.t=document.title;dispatchEvent(new Event('afterprint'))}"); p.click('#b-in')
    ok(p.evaluate('t').startswith('Báo giá - BG-') and p.title().startswith('Làm báo giá'), 'tên file PDF', p.evaluate('t')); p.context.close()
    # SEO: dữ liệu có cấu trúc khớp chữ trên trang
    p = trang(b, 1280, 800); ld = json.loads(p.text_content('script[type="application/ld+json"]')); ds = p.text_content('#hoidap')
    for x in ld['@graph'][1]['mainEntity']: ok(x['name'] in ds and x['acceptedAnswer']['text'] in ds, 'FAQ khớp ' + x['name'])
    ok(p.locator('h1').count() == 1 and len(p.title()) <= 60 and 120 <= len(p.get_attribute('meta[name=description]', 'content')) <= 160, 'thẻ SEO')
    a = p.locator('a[href="https://s.shopee.vn/3BA1q7hrAN"]'); ok(a.get_attribute('rel') == 'sponsored noopener' and a.get_attribute('target') == '_blank', 'link Shopee'); p.context.close()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    luong(b, 390, 844); luong(b, 1280, 800); intest(b); khac(b); b.close()
print(f'{qua} đạt, {hong} hỏng'); sys.exit(1 if hong else 0)
