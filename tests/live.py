"""Check GitHub Pages from an isolated browser. No external messages or user data."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import sys
import time

base='https://vchaillo.github.io/reshipinoto/'
legacy=Path('assets/js/portions.js').read_text().split('// Return a leading amount')[0]
with sync_playwright() as runtime:
    browser=runtime.chromium.launch(channel='chrome')
    for cached in [False,True]:
        page=browser.new_page(viewport={'width':390 if cached else 1280,'height':844})
        page.set_default_timeout(8000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        if cached:
            page.route('**/assets/js/portions.js',lambda route:route.fulfill(body=legacy,content_type='text/javascript'))
        version=str(int(time.time()))
        page.goto(base+'semaine.html?verify='+version)
        print('Cached legacy file:',cached,'Week:',page.locator('#days').inner_text()[:45], 'basket:',page.locator('.basket').count(),errors)
        if 'diagnose' in sys.argv and cached:
            page.goto(base+'index.html?verify='+version+'#recette/gratin-dauphinois')
            print('Recipe button:',page.locator('#add-cart').count(), 'errors:',errors)
            continue
        expect(page.locator('[data-slot]')).to_have_count(14)
        expect(page.locator('.basket')).to_be_visible()
        page.click('#generate')
        expect(page.locator('#proposal>div')).to_have_count(14)
        page.click('#confirm-week')
        expect(page.locator('#summary')).to_contain_text('14/14')
        page.goto(base+'index.html?verify='+version+'#recette/gratin-dauphinois')
        page.click('#add-cart')
        expect(page.locator('.basket b')).to_have_text('1')
        page.click('.basket')
        expect(page.locator('#groceries')).to_contain_text('pommes de terre')
        assert not errors,errors
        print('Live week, recipe and shopping list passed.')
        page.close()
    browser.close()
