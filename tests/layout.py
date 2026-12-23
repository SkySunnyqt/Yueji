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
  p.locator('nav button').nth(1).tap()
  def check():
   return p.evaluate("""()=>{let c=document.querySelector('#compare'),h=c.querySelector('section:last-child .cap'); return [c.clientWidth,c.scrollWidth,c.scrollLeft,h.offsetWidth,getComputedStyle(h).flexShrink,h.parentElement.lastElementChild.getBoundingClientRect().right]}""")
  for width in [320,360,384,393,432]:
   p.set_viewport_size({'width':width,'height':round(width*2.22)})
   for i in [1,0]:
    p.locator('#compare section').last.locator('.dateHit').nth(3).tap()
    a=check()
    assert a[0]==a[1]==width and a[2]==0 and a[-1]<=width-28,(mode,a)
    if width==384 and mode=='duo' and i==1:
     p.screenshot(path=str(root/'out/groups.png'))
   print(mode,width,'ok')
