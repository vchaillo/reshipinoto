"""Exercise the actual cooking module in a standalone browser fixture."""
from pathlib import Path
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
fixture = """<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/assets/css/styles.css"><link rel="stylesheet" href="/assets/css/cooking.css"></head>
<body><main id="detail"><button id="cook-start">Cuisiner</button>
<div id="ingredients-list"><div class="recipe-section"><label class="check-row"><input type="checkbox" data-ingredient="0"> Farine</label></div></div>
<span id="yield-output">4 personnes</span></main>
<script type="module">
import {cookingMode} from '/assets/js/cooking.js';
const detail=document.querySelector('#detail');
const recipe={id:'fixture',name:'Gâteau de test',sections:{'Préparation':[
{kind:'item',text:'Verser la farine et le sucre dans le bol.'},
{kind:'item',text:'Émincer les fruits.'},
{kind:'item',text:'Ajouter les fruits.'},
{kind:'item',text:'Servir.'}
]}};
document.addEventListener('click',e=>{if(e.target.closest('[data-word]'))e.preventDefault()});
cookingMode(detail,new AbortController().signal)(recipe);
</script></body></html>"""

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root), **kwargs)
    def log_message(self, *args):
        pass
    def do_GET(self):
        if self.path == '/fixture':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(fixture.encode())
        else:
            super().do_GET()

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page.goto(f'http://127.0.0.1:{server.server_port}/fixture')
        page.click('#cook-start')
        count = page.locator('#cook-count')
        expect(count).to_have_text('Étape 1 sur 4')
        page.locator('#cook-hint').tap()
        expect(count).to_have_text('Étape 2 sur 4')
        page.locator('#cook-text a').first.tap()
        expect(count).to_have_text('Étape 2 sur 4')
        stage = page.locator('#cook-stage').bounding_box()
        x, y = stage['x'] + 20, stage['y'] + 30
        page.touchscreen.tap(x, y)
        expect(count).to_have_text('Étape 3 sur 4')
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 170, y, steps=8)
        page.mouse.up()
        expect(count).to_have_text('Étape 2 sur 4')
        page.click('#cook-list')
        expect(page.locator('#cook-items')).to_be_visible()
        expect(page.locator('#cook-list')).to_have_attribute('aria-expanded', 'true')
        page.locator('#cook-items input').check()
        expect(page.locator('#ingredients-list input')).to_be_checked()
        page.click('#cook-return')
        expect(page.locator('#cook-items')).to_be_hidden()
        expect(count).to_have_text('Étape 2 sur 4')
        page.click('#cook-next')
        expect(count).to_have_text('Étape 3 sur 4')
        page.keyboard.press('ArrowRight')
        expect(count).to_have_text('Étape 4 sur 4')
        page.click('#cook-next')
        expect(page.locator('.cook-finale h2')).to_have_text('Bon appétit !')
        page.touchscreen.tap(x, y)
        expect(page.locator('#cook-next')).to_have_text('Retour à la recette')
        page.click('#cook-next')
        expect(page.locator('#cook')).to_have_count(0)
        page.emulate_media(reduced_motion='reduce')
        page.click('#cook-start')
        expect(page.locator('#cook-count')).to_have_text('Étape 1 sur 4')
        page.click('#cook-list')
        page.click('#cook-return')
        expect(page.locator('#cook-items')).to_be_hidden()
        page.click('#cook-close')
        browser.close()
        print('PASS cooking taps, swipe, glossary, ingredients, finale, restart and reduced motion')
finally:
    server.shutdown()
