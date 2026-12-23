import os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
 for mode in ['duo']:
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
  p.wait_for_timeout(350)
  p.evaluate("""()=>{for(let n=0;n<2;n++){
   let key='yj-sample-'+n,d=JSON.parse(localStorage.getItem(key)),k='2026-12-23'
   d.drafts[k]={id:'cardio-'+n,cardio:true,name:n?'骑行':'跑步',moves:[],start:Date.now(),seconds:1126,color:'#7543cd'}
   d.logs[k]=[]
   localStorage.setItem(key,JSON.stringify(d))
  }}""")
  p.reload()
  bubbles=p.locator('.workout-bubble')
  def positions():
   p.wait_for_timeout(350)
   return bubbles.evaluate_all('bs=>bs.map(b=>b.getBoundingClientRect().left)')
  assert positions()==[12,76],positions()
  bubbles.first.tap()
  tap('完成训练')
  if p.locator('dialog[open]').count():p.locator('[aria-label="关闭"]:visible').last.tap()
  assert positions()==[12],positions()
  assert '阿川' in bubbles.inner_text()
  p.reload()
  assert positions()==[12]
  bubbles.first.tap()
  assert '骑行' in p.locator('.running').inner_text()
  tap('完成训练')
  p.reload()
  p.locator('.quick').tap()
  p.locator('.paired.training .hit:visible').last.tap()
  def edit():
   p.locator('.finished-entry:visible').last.tap()
   p.get_by_text('编辑有氧训练',exact=True).wait_for()
  edit()
  assert [e.input_value() for e in p.locator('.cardioTime input').all()]==['00','18','46']
  tap('其他')
  p.locator('#customSport').fill('椭圆机')
  p.locator('.cardioTime input').nth(1).fill('35')
  tap('保存修改')
  edit()
  assert p.locator('#customSport').input_value()=='椭圆机'
  p.locator('#customSport').fill('跳绳')
  tap('保存修改')
  edit()
  assert p.locator('#customSport').input_value()=='跳绳'
  tap('游泳')
  tap('保存修改')
  p.reload()
  logs=p.evaluate("""()=>[0,1].map(n=>JSON.parse(localStorage.getItem('yj-sample-'+n)).logs['2026-12-23'])""")
  assert len(logs[1])==1 and logs[1][0]['name']=='游泳' and logs[1][0]['seconds']==2146 and logs[0][0]['name']=='跑步',logs
  assert not errors,errors
  print('edit, persisted records, bubble positions passed')
