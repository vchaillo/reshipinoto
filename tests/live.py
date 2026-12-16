"""Check GitHub Pages from an isolated browser. No external messages or user data."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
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
        expect(page.locator('.masthead nav a')).to_have_text(['Ma semaine', 'Découvrir'])
        guides = page.locator('.footer nav a')
        expect(guides).to_have_text(['Dictionnaire culinaire', 'Fruits et légumes de saison', 'Comprendre la nutrition'])
        assert guides.evaluate_all('(links) => links.map(link => link.getAttribute("href"))') == ['dictionnaire.html','saisons.html','nutrition.html']
        assert guides.evaluate_all('(links) => links.every(link => link.offsetHeight >= 44 && link.getBoundingClientRect().right <= innerWidth)')
        if cached:
            page.click('.mobile-toggle')
            expect(page.locator('#mobile-menu nav a')).to_have_text(['Mon carnet','Ma semaine','Découvrir'])
            page.keyboard.press('Escape')
        else:
            expect(page.locator('.masthead nav')).to_be_visible()
        print('Header and footer passed.')
        print('Cached legacy file:',cached,'Week:',page.locator('#days').inner_text()[:45], 'basket:',page.locator('.basket').count(),errors)
        expect(page.locator('[data-slot]')).to_have_count(14)
        expect(page.locator('.basket')).to_be_visible()
        page.click('#generate')
        expect(page.locator('#proposal>div')).to_have_count(14)
        page.click('#confirm-week')
        expect(page.locator('#summary')).to_contain_text('14/14')
        expect(page.locator('.slot .estimate')).to_have_count(14)
        page.fill('#guests','4')
        total = page.locator('#week-budget').inner_text().removeprefix('Semaine ')
        assert '€' in total and 'pers.' in total
        page.click('#week-cart')
        expect(page.locator('#order-budget')).to_have_text(total)
        page.click('#week-order button')
        expect(page.locator('#cart-budget span')).to_have_text(total)
        page.click('#source-count')
        expect(page.locator('#portions .estimate').first).to_contain_text('€')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print('Budget transfer passed:',total)
        page.once('dialog',lambda dialog:dialog.accept())
        page.click('#empty-cart')
        page.goto(base+'index.html?verify='+version+'#recette/gratin-dauphinois')
        page.click('.cart-jump')
        expect(page.locator('#add-cart')).to_be_focused()
        page.click('#add-cart')
        expect(page.locator('.basket b')).to_have_text('1')
        page.click('.basket')
        expect(page.locator('#groceries')).to_contain_text('pommes de terre')
        page.goto(base+'index.html?verify='+version)
        feature = page.locator('.feature')
        expect(feature.locator('.feature-label')).to_have_text('De saison')
        first = feature.get_attribute('href')
        page.reload()
        expect(feature.locator('.feature-title')).to_be_visible()
        assert feature.get_attribute('href') != first
        expect(page.get_by_text('Explorer les recettes')).to_have_count(0)
        page.goto(base+'index.html?verify='+version+'#recette/huevos-rancheros')
        page.click('[data-yield="1"]')
        page.click('#ingredients-list a[href="#recette/sauce-ranchero"]')
        expect(page.locator('#recipe h1')).to_have_text('Sauce Ranchero')
        page.click('#recipe .back-link')
        expect(page.locator('#yield-output')).to_contain_text('6 personnes')
        expect(page.locator('[data-ingredient="0"]')).not_to_be_checked()
        page.goto(base+'index.html?verify='+version+'#recette/couscous-boulettes')
        page.click('[data-harissa]')
        expect(page.locator('#word-meaning')).to_contain_text('bouillon')
        page.keyboard.press('Escape')
        for slug in ['semoule-aux-herbes','sauce-yaourt-tahini']:
            page.click('#ingredients-list a[href="#recette/'+slug+'"]')
            expect(page.locator('#recipe .back-link')).to_have_text('Couscous boulettes')
            page.click('#recipe .back-link')
        print('Seasonal rotation and ingredient navigation passed.')
        for slug, portions in [('gravy',8), ('madere',4)]:
            page.goto(base+'index.html?verify='+version+'#recette/sauce-'+slug)
            expect(page.locator('#recipe .review')).to_have_text('Fiche à vérifier')
            expect(page.locator('#yield-output')).to_have_text(str(portions)+' personnes')
            page.click('[data-yield="1"]')
            expect(page.locator('#yield-output')).to_have_text(str(portions+1)+' personnes')
            assert page.locator('#recipe .recipe-header img').evaluate('img => img.decode().then(() => img.naturalWidth > 1000)')
            print('Sauce passed:',slug)
        for slug, portions in [('saumon-gravlax',6), ('beef-wellington-classique',6), ('beef-wellington-noel',8)]:
            page.goto(base+'index.html?verify='+version+'#recette/'+slug)
            expect(page.locator('#yield-output')).to_have_text(str(portions)+' personnes')
            assert page.locator('#recipe .recipe-header img').evaluate('img => img.decode().then(() => img.naturalWidth > 1000)')
            page.click('[data-yield="1"]')
            expect(page.locator('#yield-output')).to_have_text(str(portions+1)+' personnes')
            if 'wellington' in slug:
                expect(page.locator('#recipe h1')).to_contain_text('Bœuf Wellington')
            print('Holiday recipe passed:',slug)
        expect(page.locator('#edit-chef')).to_contain_text('Maman')
        page.click('#ingredients-list a[href="#recette/sauce-madere"]')
        expect(page.locator('#recipe h1')).to_have_text('Sauce madère')
        assert not errors,errors
        print('Live week, recipe and shopping list passed.')
        page.close()
    browser.close()
