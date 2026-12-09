from pathlib import Path
root = Path(__file__).resolve().parent
page = (root/'src/page.html').read_text()
for slot, file in [('CORE','core.js'),('APP','app.js')]:
    page = page.replace('/* '+slot+' */', (root/'src'/file).read_text())
for name in ['Open_PVT.html','index.html']:
    (root/name).write_text(page)
