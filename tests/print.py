"""Exercise the actual PDF path with a local server and installed Chrome."""
import json
import fitz
from playwright.sync_api import sync_playwright

with sync_playwright() as runtime:
    browser = runtime.chromium.launch(channel="chrome")
    page = browser.new_page()
    page.on("pageerror", lambda error: print(error))
    page.route('**/firebase-config.js',lambda route:route.fulfill(body='export const firebaseConfig=null;',content_type='text/javascript'))
    page.goto("http://127.0.0.1:8123")
    page.evaluate("window.print = () => { window.readyForPdf = true }")

    def check(button, expected):
        page.evaluate("window.readyForPdf = false")
        page.click(button)
        page.wait_for_function("window.readyForPdf")
        sheets = page.locator('#sheets article')
        assert sheets.count() == expected
        if expected > 2:
            titles = sheets.locator('h1').all_text_contents()
            for title in ['Gaspacho de pastèque', 'Soupe froide aux poivrons et chèvre', 'Crostinis au bœuf et aux olives', 'Blinis au saumon gravlax, mousse citron-aneth', 'Blinis à l’avocat, mousse citron-aneth', 'Bûche praliné pistache et chocolat', 'Bûche de Noël au Grand Marnier', 'Pâte à blinis', 'Praliné pistache maison', 'Pirouette cacahuète', 'Gâteau roulé de Maman']:
                assert titles.count(title) == 1, title
        assert sheets.locator('a, .word, [data-word], .recipe-source').count() == 0
        assert bool(sheets.locator('.paper-price').count()) == page.is_checked('#include-price')
        assert bool(sheets.locator('.nutrition-card').count()) == page.is_checked('#include-nutrition')
        fonts = page.evaluate("Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family)")
        print("Loaded web fonts", sorted(set(fonts)))
        assert {"Fraunces","DM Sans"} <= set(fonts)
        assert page.evaluate("Array.from(document.querySelectorAll('#sheets img')).every(i=>i.naturalWidth>0)")
        sizes = sheets.evaluate_all("""nodes => nodes.map(n => {
          const v=n.querySelector('.recipe-view'), box=v.getBoundingClientRect();
          return [v.querySelector('h1').textContent, Math.round(1200*box.width/v.offsetWidth)/100,
            box.bottom - n.getBoundingClientRect().bottom];
        })""")
        print('Smallest type (pt)', sorted(sizes,key=lambda x:x[1])[:4])
        assert all(bottom < 0 for _,_,bottom in sizes)
        pdf = fitz.open(stream=page.pdf(prefer_css_page_size=True), filetype="pdf")
        print('PDF pages',len(pdf),'expected',expected,'fonts', [f[3] for f in pdf[0].get_fonts()])
        assert len(pdf)==expected
        for i,sheet in enumerate(pdf):
            assert abs(sheet.rect.width-595)<2 and abs(sheet.rect.height-842)<2
            assert sheet.get_images(), i
            assert not sheet.get_links(), i
            assert 'Source de la recette' not in sheet.get_text()
            assert sheet.get_text().strip(), i
        print('Verified photos and text on all pages')

    page.wait_for_selector('a[href="#recette/gratin-dauphinois"]')
    page.click('#print-picker')
    page.click('#pick-all')
    assert not page.is_checked('#include-price')
    assert not page.is_checked('#include-nutrition')
    page.check('#include-price')
    page.check('#include-nutrition')
    check('#print-now', len(json.load(open('data/recipes.json'))))
    page.click('#pick-none')
    page.locator('#pick-list input').nth(0).check()
    page.locator('#pick-list input').nth(1).check()
    page.uncheck('#include-price')
    page.uncheck('#include-nutrition')
    check('#print-now', 2)
    page.keyboard.press('Escape')
    page.locator('a[href="#recette/gratin-dauphinois"]').first.click()
    page.click('[data-yield="1"]')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#print-one')
    assert not page.is_visible('#pick-list')
    page.check('#include-price')
    check('#print-now',1)
    page.uncheck('#include-price')
    page.check('#include-nutrition')
    check('#print-now',1)
    browser.close()
