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
  p.wait_for_timeout(300)
  p.evaluate("""()=>{
    for(let n=0;n<2;n++){
      let d=JSON.parse(localStorage.getItem('yj-sample-'+n))
      if(!d)continue
      let w=Object.values(d.logs)[0][0],c={name:'跑步',cardio:true,moves:[],seconds:1200,id:'cardio-0'}
      if(!n)d.logs={'2026-12-20':[{...w,seconds:2400},{...w,seconds:0},c],'2026-12-21':[c],'2026-12-22':[{...w,seconds:0}]}
      localStorage.setItem('yj-sample-'+n,JSON.stringify(d))
    }
  }""")
  p.reload()
  p.locator('nav button').nth(1).tap()
  t=p.locator('#compare section').last
  print(t.inner_text())
  t.screenshot(path=str(root/'out'/f'mixed-{mode}.png'))
  for i,expected in [(3,'60分钟·16组'),(4,'20分钟'),(5,'未计时·8组')]:
   t.locator('.dateHit').nth(i).tap()
   val=''.join(t.locator('.pairval').first.inner_text().split())
   print(val)
   assert expected in val
   if i==3:
    assert '力量40分' in t.inner_text() and '有氧20分' in t.inner_text()
    t.screenshot(path=str(root/'out'/f'select-{mode}.png'))
   if i==4:assert '组' not in val
