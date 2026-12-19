"""Test the mobile meal planner, basket and exports without contacting recipients."""
from playwright.sync_api import sync_playwright,expect
import os
from urllib.parse import urlparse, parse_qs

import subprocess,sys
subprocess.run([sys.executable,"-u","tests/offline.py"],check=True)

with sync_playwright() as runtime:
    browser=runtime.chromium.launch(channel='chrome')
    page=browser.new_page(service_workers="block",viewport={'width':390,'height':844})
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    root='http://127.0.0.1:8123/'
    from notebooks import check_notebooks
    check_notebooks(browser, root)
    page.route('**/assets/js/portions.js',lambda route:route.fulfill(body='export function scaleIngredient(text){return text}',content_type='text/javascript'))
    page.route('**/firebase-config.js',lambda route:route.fulfill(body='export const firebaseConfig=null;',content_type='text/javascript'))
    # Publish the reviewed fixtures used in the test dinner in this isolated catalogue.
    def dinner_catalog(route):
        rows = route.fetch().json()
        for row in rows:
            if row['id'] in ['gratin-dauphinois','cremes-brulees','houmous','gaspacho-de-pasteque']:
                row['review'] = False
        route.fulfill(json=rows)
    page.route('**/data/recipes.json', dinner_catalog)
    page.add_init_script("localStorage.setItem('reshipinoto.demo','1');localStorage.setItem('reshipinoto.weekView','detail-view')")
    page.goto(root+'semaine.html')
    expect(page.locator('[data-single]')).to_have_count(14)
    page.click('[data-single="1"]')
    page.select_option('#single-veg','vegetarian')
    expect(page.locator('#single-courses select')).to_have_count(3)
    page.click('#reshuffle')
    page.click('#apply-single')
    expect(page.locator('.course h3')).to_have_text(['Entrée','Plat','Dessert'])
    page.reload()
    expect(page.locator('[data-share]')).to_have_count(1)
    first=page.locator('.course a').all_text_contents()
    page.click('[data-single="1"]')
    page.keyboard.press('Escape')
    assert first==page.locator('.course a').all_text_contents()
    page.evaluate('localStorage.clear()')
    page.reload()
    page.click('#generate')
    page.select_option('#period','1')
    page.select_option('#veg-week','vegetarian')
    expect(page.locator('#proposal>div')).to_have_count(7)
    page.click('#confirm-week')
    expect(page.locator('#summary')).to_contain_text('7/14')
    page.click('[data-slot="1"]')
    page.fill('#find','Houmous')
    page.locator('#choices input').check()
    page.click('#save')
    page.click('#generate')
    page.select_option('#period','both')
    expect(page.locator('#proposal>div')).to_have_count(7)
    page.click('#confirm-week')
    expect(page.locator('#summary')).to_contain_text('14/14')
    page.reload()
    expect(page.locator('#days')).to_contain_text('Houmous')
    expect(page.locator('.slot .estimate')).to_have_count(14)
    page.click('#budget-toggle')
    before = page.locator('#week-budget').inner_text()
    page.fill('#guests','4')
    assert before != page.locator('#week-budget').inner_text()
    page.click('#week-cart')
    expect(page.locator('#people')).to_have_value('4')
    page.fill('#people','3')
    expected = page.locator('#order-budget').inner_text()
    assert '€' in expected and 'pers.' in expected
    page.click('#week-order button')
    expect(page.locator('#cart-budget span')).to_have_text(expected)
    expect(page.locator('#groceries label').first).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('#empty-cart')
    page.click('.confirmation button[value=ok]')
    expect(page.locator('#no-cart')).to_be_visible()
    page.goto(root+'index.html#recette/gratin-dauphinois')
    expect(page.locator('#recipe .allergen-note')).to_contain_text('Lait')
    expect(page.locator('.cart-jump')).to_have_count(0)
    expect(page.locator('#recipe .back-link')).to_have_count(0)
    page.click('#share-one')
    for _ in range(3): page.click('#export-minus')
    page.click('#as-text')
    text=page.input_value('#text-preview')
    assert '3 personnes' in text and '½ kg' in text and 'Budget estimé' not in text and 'Repères nutritionnels' not in text,text
    page.check('#include-price')
    page.check('#include-nutrition')
    text=page.input_value('#text-preview')
    assert 'Budget estimé' in text and 'Repères nutritionnels' in text
    page.click('#as-image')
    expect(page.locator('#download-recipe')).to_be_visible(timeout=12000)
    with page.expect_download() as downloaded:
        page.click('#download-recipe')
    image=downloaded.value.path().read_bytes()
    assert image.startswith(b'\x89PNG') and len(image)>100000
    assert int.from_bytes(image[16:20],'big')==2100
    assert int.from_bytes(image[20:24],"big")==2970
    page.keyboard.press('Escape')
    page.click('#share-one')
    for _ in range(3): page.click('#export-plus')
    page.evaluate('window.print=()=>window.previewReady=true')
    page.click('#print-now')
    page.wait_for_function('window.previewReady')
    expect(page.locator('#sheets .portions')).to_have_text('9 personnes')
    expect(page.locator('#sheets')).to_contain_text('1 ½ kg')
    page.keyboard.press('Escape')
    expect(page.locator('#yield-output')).to_have_text('6 personnes')
    print('Recipe text, PNG, allergens and independent PDF portions passed')
    page.click('[data-yield="1"]')
    page.click('#add-cart')
    expect(page.locator('.basket b')).to_have_text('1')
    dot=page.locator('.basket b').bounding_box()
    assert dot['height']==dot['width']
    page.click('#basket-status a')
    page.click('#source-count')
    expect(page.locator('#portions')).to_contain_text('7 personnes')
    old = page.locator('#cart-budget span').inner_text()
    expect(page.locator('#portions .estimate')).to_have_text(old)
    page.locator('#portions button').first.click()
    assert page.locator('#cart-budget span').inner_text() != old
    page.fill('#split','3')
    assert page.locator('#cart-budget span').inner_text() != page.locator('#portions .estimate').inner_text()
    expect(page.locator('#portions')).to_contain_text('6 personnes')
    expect(page.locator('#groceries')).to_contain_text('1 kg de pommes de terre')
    expect(page.locator('#groceries label').filter(has_text='pommes de terre').locator('small')).to_contain_text('€')
    page.locator('#groceries input').first.check()
    page.reload()
    expect(page.locator('#groceries input').first).to_be_checked()
    page.click('#export')
    assert len(page.input_value('#plain').splitlines())==9
    assert all(line.startswith('☐ ') for line in page.input_value('#plain').splitlines())
    page.click('#share-title')
    expect(page.locator('#share')).to_be_visible()
    page.mouse.click(2,2)
    expect(page.locator('#share')).not_to_be_visible()
    page.click('#export')
    page.uncheck('#pending')
    assert len(page.input_value('#plain').splitlines())==10
    assert page.get_attribute('#wa','href').startswith('https://wa.me/?text=')
    assert page.get_attribute('#mail','href').startswith('mailto:')
    text=page.input_value('#plain')
    assert [line[2:] for line in text.splitlines()] == page.locator('#groceries label span').all_text_contents()
    assert text.count('☑ ')==1 and text.count('☐ ')==9
    for target,key in [('#wa','text'),('#mail','body')]:
        assert parse_qs(urlparse(page.get_attribute(target,'href')).query)[key]==[text]
    page.click('#reminder-help')
    expect(page.locator('#shortcut-help')).to_be_visible()
    shortcut=urlparse(page.get_attribute('#run-reminders','href'))
    assert shortcut.scheme=='shortcuts' and shortcut.netloc=='run-shortcut'
    params=parse_qs(shortcut.query)
    assert params['name']==['Courses Reshipinoto']
    assert params['text'][0].splitlines()==[line[2:] for line in text.splitlines()]
    assert page.locator('#share').evaluate('el => el.scrollWidth <= el.clientWidth')
    page.click('#reminder-help')
    for selector in ('#png','#txt'):
        if selector=='#txt':
            page.reload()
            page.click('#export')
        page.locator(selector+'[href]').wait_for()
        print('Checking download',selector,errors)
        with page.expect_download(timeout=12000) as downloaded:
            page.click(selector)
        assert os.path.getsize(downloaded.value.path())>100
        if selector=='#txt':
            assert downloaded.value.path().read_text()==page.input_value('#plain')
    # Build a dinner independently of the generated week.
    page.evaluate('localStorage.clear()')
    page.goto(root+'semaine.html')
    page.click('[data-slot="1"]')
    for slug in ['cremes-brulees','gratin-dauphinois','houmous','gaspacho-de-pasteque']:
        page.check(f'#choices input[value="{slug}"]')
    page.select_option('select[data-course="houmous"]','Entrée')
    page.click('#save')
    page.reload()
    expect(page.locator('.course h3')).to_have_text(['Entrée','Plat','Dessert'])
    page.click('[data-share="1"]')
    text=page.input_value('#menu-text')
    assert text.startswith('Dîner') and 'Houmous' in text and '€' not in text
    assert text.index('Entrée')<text.index('Plat')<text.index('Dessert')
    original=page.locator('#menu-card').evaluate('c=>c.toDataURL()')
    page.fill('#menu-name','Dîner de Noël')
    text=page.input_value('#menu-text')
    assert text.startswith('Dîner de Noël · ') and 'Houmous' in text
    assert page.locator('#menu-card').evaluate('c=>c.toDataURL()')!=original
    for target,key in [('#menu-wa','text'),('#menu-mail','body')]:
        assert parse_qs(urlparse(page.get_attribute(target,'href')).query)[key]==[text]
    with page.expect_download() as downloaded:
        page.click('#menu-download')
    assert downloaded.value.path().read_bytes().startswith(b'\x89PNG')
    assert page.locator('#meal-share').evaluate('d=>d.scrollWidth<=d.clientWidth')
    page.keyboard.press('Escape')
    page.click('[data-slot="0"]')
    page.check('#choices input[value="houmous"]')
    page.click('#save')
    def send_to_cart(selector,size):
        page.click(selector)
        page.fill('#people',str(size))
        page.click('#week-order button')
        page.wait_for_url('**/panier/')
        entries=page.evaluate("JSON.parse(localStorage.getItem('demo.basket')).entries")
        page.goto(root+'semaine.html')
        return entries
    dinner=send_to_cart('[data-buy="1"]',5)
    assert len(dinner)==4 and all(e['slot']==1 and e['people']==5 for e in dinner)
    expect(page.locator('#guests')).to_have_value('2')
    entire=send_to_cart('#week-cart',3)
    assert len(entire)==5
    changed=send_to_cart('[data-buy="1"]',6)
    assert len(changed)==5 and all(e['people']==(6 if e['slot']==1 else 3) for e in changed)
    print('Dinner courses, exports and per-meal cart replacement passed.')
    assert not errors,errors
    browser.close()
