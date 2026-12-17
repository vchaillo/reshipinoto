"""Test the mobile meal planner, basket and exports without contacting recipients."""
from playwright.sync_api import sync_playwright,expect
import os

with sync_playwright() as runtime:
    browser=runtime.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    root='http://127.0.0.1:8123/'
    page.route('**/assets/js/portions.js',lambda route:route.fulfill(body='export function scaleIngredient(text){return text}',content_type='text/javascript'))
    page.goto(root+'semaine.html')
    page.click('#generate')
    page.select_option('#period','1')
    page.check('#veg-week')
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
    page.on('dialog',lambda dialog:dialog.accept())
    page.click('#empty-cart')
    page.goto(root+'index.html#recette/gratin-dauphinois')
    page.click('.cart-jump')
    expect(page.locator('#add-cart')).to_be_focused()
    page.click('[data-yield="1"]')
    page.click('#add-cart')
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
    page.uncheck('#pending')
    assert len(page.input_value('#plain').splitlines())==10
    assert page.get_attribute('#wa','href').startswith('https://wa.me/?text=')
    assert page.get_attribute('#mail','href').startswith('mailto:')
    for selector in ('#png','#txt'):
        if selector=='#txt':
            page.reload()
            page.click('#export')
        page.locator(selector+'[href]').wait_for()
        print('Checking download',selector,errors)
        with page.expect_download(timeout=12000) as downloaded:
            page.click(selector)
        assert os.path.getsize(downloaded.value.path())>100
    assert not errors,errors
    browser.close()
