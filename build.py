"""딸깍 평어·행발 빌드
- dist/index.html  : 아티팩트용 (자료는 evalplan.json, levels.json을 옆에서 불러옴)
- ../딸깍_평어행발.html : 인터넷 없이 더블클릭으로 여는 한 파일 버전 (자료 포함)
"""
import json, pathlib, shutil

ROOT = pathlib.Path(__file__).parent
app = (ROOT / 'src/app.html').read_text(encoding='utf-8')
engine = (ROOT / 'src/engine.js').read_text(encoding='utf-8')
harness = (ROOT / 'src/harness.js').read_text(encoding='utf-8')
page = app.replace('/*__ENGINE__*/', engine).replace('/*__HARNESS__*/', harness)

dist = ROOT / 'dist'
dist.mkdir(exist_ok=True)
(dist / 'index.html').write_text(page.replace('<!--__DATA__-->', ''), encoding='utf-8')
for f in ('evalplan.json', 'levels.json'):
    shutil.copy(ROOT / 'data' / f, dist / f)

plan = json.loads((ROOT / 'data/evalplan.json').read_text(encoding='utf-8'))
levels = json.loads((ROOT / 'data/levels.json').read_text(encoding='utf-8'))
data = json.dumps({'plan': plan, 'levels': levels}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
inline = page.replace('<!--__DATA__-->', f'<script>window.__DATA__={data};</script>')
standalone = ('<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n'
              '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
              '</head>\n<body>\n' + inline + '\n</body>\n</html>\n')
docs = ROOT / 'docs'  # GitHub Pages(웹 서버)용: 한 파일 그대로
docs.mkdir(exist_ok=True)
(docs / 'index.html').write_text(standalone, encoding='utf-8')
(docs / '.nojekyll').write_text('', encoding='utf-8')
out = ROOT.parent / '딸깍_평어행발.html'
out.write_text(standalone, encoding='utf-8')
print('dist/index.html', len(page) // 1024, 'KB')
print(out.name, len(standalone) // 1024, 'KB')
