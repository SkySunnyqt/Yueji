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
  def tap(t):p.get_by_text(t,exact=True).last.tap()
  def openSport(name):
   p.locator('.dayInfo .paired.training .hit:visible' if mode=='duo' else '.dayInfo .row.training:visible').first.tap()
   tap('有氧训练')
   p.locator('.items button:visible').last.tap()
   p.locator('#customSport').fill(name)
  p.locator('.day[title^="2026-12-22"]').first.tap()
  openSport('椭圆机')
  p.locator('.cardioTime input').nth(1).fill('28')
  tap('保存记录')
  p.reload()
  assert p.locator('.duoTiles strong[title="椭圆机"]').count()==1
  def dims():return p.evaluate("()=>[document.documentElement.scrollHeight,...['footer.wrap','.legend','.days'].map(s=>document.querySelector(s).getBoundingClientRect().y)]")
  before=dims()
  p.locator('.quick').tap()
  openSport('划船机')
  tap('开始计时')
  p.locator('.running').wait_for()
  p.reload()
  p.locator('.workout-bubble').wait_for()
  assert dims()==before,(before,dims())
  assert '划船机' in p.locator('.workout-bubble').get_attribute('aria-label')
  p.clock.set_fixed_time('2026-12-23T12:02:00Z')
  p.locator('.workout-bubble').tap()
  tap('完成训练')
  p.reload()
  assert p.locator('.duoTiles strong[title="划船机"]').count()==1
  for width in [320,360,384,432]:
   p.set_viewport_size({'width':width,'height':round(width*2.14)})
   p.wait_for_timeout(220)
   if mode=='duo':
    assert p.locator('.threeChar').evaluate_all('els=>els.length>=2&&els.every(el=>el.scrollWidth<=el.clientWidth && el.clientWidth>0)')
   if width==384:p.screenshot(path=str(root/'out'/('home-'+mode+'.png')))
  assert not errors,errors
  print(mode,'ok')
