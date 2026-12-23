import os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
 for mode in ['duo','solo']:
  p=b.new_page(viewport={'width':360,'height':900},device_scale_factor=2,is_mobile=True,has_touch=True)
  p.set_default_timeout(2700)
  p.on('pageerror',lambda e:print(str(e)[:200]))
  p.clock.set_fixed_time('2026-12-23T12:00:00Z')
  p.add_init_script("localStorage.setItem('yj-mode',JSON.stringify('"+mode+"'));localStorage.setItem('yj-demo-active','true')")
  from zipfile import ZipFile
  data=ZipFile(os.getenv("APK",root/"out/unsigned.apk")).read("assets/index.html")
  p.context.set_offline(True)
  p.route("**/*",lambda r:r.fulfill(body=data,content_type="text/html;charset=utf-8") if r.request.is_navigation_request() else r.abort())
  p.goto("https://localhost/")
  f=p
  errors=[]
  p.on('pageerror',lambda e:errors.append(e))
  p.locator('.day[title^="2026-12-22"]').first.tap()
  p.locator('.dayInfo .paired.training .hit:visible' if mode=='duo' else '.dayInfo .row.training:visible').last.tap()
  def tap(t):p.get_by_text(t,exact=True).last.tap()
  tap('有氧训练')
  tap('骑行')
  def fill(i,v):p.locator('.cardioTime input').nth(i).fill(v)
  fill(1,'61')
  tap('保存记录')
  assert p.locator('.cardioTime').is_visible()
  fill(1,'35')
  fill(2,'12')
  tap('保存记录')
  p.wait_for_timeout(380)
  print(mode,p.locator('body').inner_text()[-155:])
  p.reload()
  p.locator('nav button').nth(1).tap()
  t=p.locator('#compare section').last
  t.locator('.dateHit').nth(5).tap()
  print(t.inner_text())
  assert '35.2' in t.inner_text()
  assert t.locator('.measure').count()==0
  assert t.locator('.setCount').count()>0
  assert t.locator('.split').count()==1
  p.locator('[aria-label="训练详情"]').tap()
  for m in ['近 7 天','近 30 天','近 6 个月']:
   tap(m)
   assert '骑行 35:12' in p.locator('#details').inner_text()
   p.locator('#details .dateHit').last.tap()
   print(m,p.locator('#details .tapRead').inner_text())
  assert not errors
