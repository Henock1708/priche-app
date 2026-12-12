# Puts the whole web app (script, fonts, images) into one HTML file the server can serve.
import re, base64, os, sys
js_path = [os.path.join(d, f) for d, _, fs in os.walk('static') for f in fs if f.endswith('.js')][0]
js = open(js_path).read()
types = {'ttf': 'font/ttf', 'jpg': 'image/jpeg', 'png': 'image/png'}
js = re.sub(r'"(\./assets/[^"\\]+)"', lambda m: '"data:%s;base64,%s"' % (types[m.group(1).rsplit('.', 1)[1]], base64.b64encode(open(m.group(1)[2:], 'rb').read()).decode()), js)
html = open('index.html').read()
html = re.sub(r'<script src="[^"]+"[^>]*></script>', lambda m: '<script>' + js.replace('</script', '<\\/script') + '</script>', html)
html = re.sub(r'<link rel="icon"[^>]*>', '', html)
open(sys.argv[1], 'w').write(html)
print('written', sys.argv[1], len(html) // 1024, 'KB')
