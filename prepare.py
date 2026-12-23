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
