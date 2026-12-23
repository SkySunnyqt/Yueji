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
  p.locator('.quick').tap()
  if mode=='solo':
   p.locator('.dayInfo .row.mint:visible').tap()
   assert p.locator('input[name=weight]').input_value()=='72.40'
   print('solo ok')
   continue
  for idx in range(3):
   if idx:
    p.locator('[aria-label=关闭]:visible').last.tap()
    p.locator('.day[title^="2026-12-'+('22' if idx==1 else '01')+'"]').tap()
   cells=p.locator('button.hit:visible')
   cells.first.wait_for()
   print(idx,cells.all_inner_texts())
   assert cells.count()==7
   p.wait_for_timeout(220)
   p.screenshot(path=str(root/'out'/f'{idx}.png'))
   for i in range(7):
    label=cells.nth(i).get_attribute('aria-label')
    cells.nth(i).tap()
    h=p.locator('.sheethead:visible').last.inner_text()
    assert label.split(' · ')[0] in h and '选择成员' not in h,(label,h)
    p.locator('[aria-label=返回]:visible').last.tap()
  print('21 taps passed')
