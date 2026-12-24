from pathlib import Path
def read(path):
    return Path(path).read_text(encoding='utf-8')
page=read('dist/index.html')
assert page.count('</head>')==1
head='<script>'+read('android/back.js')+'</script><style>'+read('android/compact.css')+'</style>'
page=page.replace('</head>',head+'</head>')+'<!--'+read('THIRD_PARTY_NOTICES.txt').replace('--','- -')+'-->'
path=Path('out/assets/index.html')
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(page,encoding='utf-8')

# Pages shares the local document. Only the HTTPS page registers the worker.
from json import loads
version = loads(read('package.json'))['version']
assert f"const version = '{version}'" in read('docs/sw.js')
assert f'v{version}</title>' in page
web_head = f'''
<meta name="yueji-version" content="{version}">
<link rel="apple-touch-icon" href="./icon.png">
<link rel="manifest" href="./manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="no">
<meta name="apple-mobile-web-app-title" content="月迹">
<script>
if ('serviceWorker' in navigator) {{
  navigator.serviceWorker.register('./sw.js', {{scope:'./', updateViaCache:'none'}})
    .then(reg => reg.update()).catch(console.warn)
}}
</script>
'''
Path('docs/index.html').write_text(
    page.replace('</head>', web_head + '</head>', 1) + '\n<!--yueji-ready-->\n',
    encoding='utf-8')
