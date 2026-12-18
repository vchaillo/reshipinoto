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
        page.goto(base+'profil.html?verify='+version)
        expect(page.locator('#login')).to_be_visible(timeout=16000)
        expect(page.locator('#login')).to_have_text('Se connecter avec Google')
        expect(page.locator('.welcome-tools article')).to_have_count(4)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.evaluate('''async()=>{
            const auth=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');
            return auth.getAuth().app.options.projectId==='reshipinoto';
        }''')
        print('Cloud catalogue status',page.evaluate("""async()=>{const m=await import('./assets/js/account.js?v=flow1');await m.ready;const rows=await m.catalog();return [m.account.seeded,rows.length,new Set(rows.map(r=>r.ownerId).filter(Boolean)).size,rows.every(r=>r.status==='published')];}"""))
        print('Firebase Auth initialised. Firestore:',page.locator('#account-status').inner_text() or 'reachable')
        page.evaluate('window.header=document.querySelector("header")')
        page.click('header.masthead .brand')
        page.wait_for_url(base)
        assert page.evaluate('window.header===document.querySelector("header")')
        expect(page.locator('.masthead nav a')).to_have_text(['Connexion'])
        page.click('#vegan')
        expect(page.locator('#vegan')).to_have_attribute('aria-pressed','true')
        page.click('#vegetarian')
        expect(page.locator('#vegan')).to_have_attribute('aria-pressed','false')
        expect(page.locator('#vegetarian')).to_have_attribute('aria-pressed','true')
        print('Live SPA navigation and filters passed')
        guides = page.locator('.footer nav a')
        expect(guides).to_have_text(['Dictionnaire culinaire', 'Fruits et légumes de saison', 'Comprendre la nutrition'])
        assert guides.evaluate_all('(links) => links.map(link => link.getAttribute("href"))') == ['dictionnaire/','saisons/','nutrition/']
        assert guides.evaluate_all('(links) => links.every(link => link.offsetHeight >= 44 && link.getBoundingClientRect().right <= innerWidth)')
        expect(page.locator('.masthead nav')).to_be_visible()
        assert page.locator('.masthead nav a').evaluate_all('(links)=>links.every(a=>a.getBoundingClientRect().right<=innerWidth+1)')
        print('Header and footer passed.')
        expect(guides.locator('svg')).to_have_count(3)
        response=page.goto(base+'page-inconnue-'+version+'/')
        assert response.status==404
        expect(page.locator('.lost-recipes a')).to_have_count(3,timeout=16000)
        page.click('.lost-recipes a:first-child')
        expect(page.locator('.recipe-header')).to_be_visible()
        print('GitHub Pages 404 recovery passed')
        page.goto(base+'index.html?verify='+version+'#recette/shepherd-s-pie')
        expect(page.locator('#recipe .nutrition-card')).to_contain_text('Repères nutritionnels')
        expect(page.locator('#recipe .nutrition-chips > span')).to_have_count(3)
        expect(page.locator('#import-copy')).to_have_count(0)
        expect(page.locator('#bookmark')).to_have_count(0)
        expect(page.locator('#saved-only')).to_be_hidden()
        page.click('#share-one')
        page.mouse.click(2,2)
        expect(page.locator('#binder')).not_to_be_visible()
        page.click('#share-one')
        expect(page.locator('#include-price')).not_to_be_checked()
        expect(page.locator('#include-nutrition')).not_to_be_checked()
        page.evaluate("window.print = () => window.readyForPdf = true")
        page.check('#include-nutrition')
        page.click('#print-now')
        page.wait_for_function('window.readyForPdf')
        expect(page.locator('#sheets .nutrition-card')).to_have_count(1)
        expect(page.locator('#sheets a, #sheets .paper-price, #sheets .word')).to_have_count(0)
        page.keyboard.press('Escape')
        print('Nutrition and PDF options passed.')
        expect(page.locator('.cart-jump')).to_have_count(0)
        expect(page.locator('#recipe .allergen-note')).to_be_visible()
        page.click('#share-one')
        page.fill('#export-count','3')
        dialog_size=page.locator('#binder').bounding_box()
        page.click('#as-text')
        assert page.locator('#binder').bounding_box()==dialog_size
        assert '3 personnes' in page.input_value('#text-preview')
        page.click('#as-image')
        expect(page.locator('#download-recipe')).to_be_visible(timeout=12000)
        assert page.locator('#image-preview').evaluate('async img=>{await img.decode();return img.naturalWidth===2100 && img.naturalHeight===2970}')
        assert page.locator('#binder').evaluate('d=>d.scrollWidth<=d.clientWidth')
        page.keyboard.press('Escape')
        print('Live recipe sharing passed')
        expect(page.locator('#add-cart,.week-link,.basket')).to_have_count(0)
        page.goto(base+'index.html?verify='+version)
        feature = page.locator('.feature')
        expect(feature.locator('.feature-label')).to_have_text('De saison')
        first = feature.get_attribute('href')
        page.reload()
        expect(feature.locator('[aria-hidden=false] .feature-title')).to_be_visible()
        assert feature.get_attribute('href').startswith('#recette/')
        expect(page.get_by_text('Explorer les recettes')).to_have_count(0)
        slide = feature.get_attribute('href')
        page.click('#slide-next')
        assert feature.get_attribute('href') != slide
        page.click('#slide-back')
        assert feature.get_attribute('href') == slide
        box=feature.bounding_box()
        x,y=box['x']+box['width']*.75,box['y']+box['height']*.5
        end=x-box['width']*.45
        if cached:
            session=page.context.new_cdp_session(page)
            session.send('Emulation.setTouchEmulationEnabled',{'enabled':True})
            for action,coords in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':end,'y':y}]),('touchEnd',[])]:
                session.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':coords})
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(end,y,steps=8)
            page.mouse.up()
        page.wait_for_function("old=>document.querySelector('.feature').getAttribute('href')!==old",arg=slide)
        assert '#recette/' not in page.url
        page.wait_for_function("()=>!document.querySelector('.feature-track').getAnimations().length")
        print('Carousel drag passed',cached)
        expect(page.locator('#sort')).to_have_value('recent')
        recent = page.locator('#recipe-grid .recipe-card').first
        seeded=page.evaluate("async()=> (await import('./assets/js/account.js?v=flow1')).account.seeded")
        if not seeded: assert recent.get_attribute('href') in ['#recette/gaspacho-de-pasteque','#recette/crostinis-au-boeuf-et-aux-olives','#recette/soupe-froide-aux-poivrons-et-chevre']
        for mode in ['budget','chef','type','oldest','name']:
            page.select_option('#sort',mode)
            expect(recent).to_be_visible()
        page.select_option('#filters','Desserts')
        expect(recent.locator('.card-category')).to_have_text('Desserts')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('.filter-options .filter:visible').evaluate_all('nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size===1')
        expect(page.locator('.surprise')).to_contain_text('Recette au hasard')
        page.click('.carnet-links a')
        expect(page.locator('#main .topline .eyebrow')).to_have_text('✷ Fruits et légumes de saison')
        expect(page.locator('#monthly')).to_be_visible()
        assert page.locator('#main').bounding_box()['width']==page.locator('.masthead-inner').bounding_box()['width']
        expect(page.locator('#month-cards a[href="./'+slide+'"]')).to_have_count(1)
        page.click('#month a[href="saisons/#7"]')
        expect(page.locator('#month-cards')).to_contain_text('Gaspacho de pastèque')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        monthly=page.locator('#month-cards a').count()
        page.click('#print-picker')
        expect(page.locator('#pick-list input:checked')).to_have_count(monthly)
        expect(page.locator('#binder-title')).to_contain_text('Juillet')
        page.keyboard.press('Escape')
        if cached:
            page.click('#see-produce')
            assert page.locator('#lists').evaluate('el=>el.getAnimations().length>0')
            expect(page.locator('#see-produce')).to_have_attribute('aria-pressed','true')
            page.click('#month a[href="saisons/#8"]')
            expect(page.locator('#lists')).to_be_visible()
            expect(page.locator('#monthly')).to_be_hidden()
            page.click('#month a[href="saisons/#7"]')
        else:
            assert page.locator('#lists').bounding_box()['x']<page.locator('#monthly').bounding_box()['x']
        page.click('[data-food="Cassis"]')
        assert 'google.com/search' in page.locator('#matches .import-recipe').get_attribute('href')
        for path in ['idees.html','carnet.html','panier/','menu/']:
            page.goto(base+path+'?verify='+version)
            page.wait_for_url('**/profil/',timeout=16000)
            expect(page.locator('#login')).to_be_visible()
        page.goto(base+'saisons.html#7')
        print('Private routes and monthly PDF passed')
        page.click('#annual')
        expect(page.locator('#monthly')).to_be_hidden()
        print('Seasonal carousel, sort controls and monthly gallery passed')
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
        if seeded:
            assert not errors,errors
            print('Cloud catalogue active. Remaining fixtures apply only to the initial snapshot.')
            page.close()
            continue
        for slug, portions in [('gravy',8), ('madere',4)]:
            page.goto(base+'index.html?verify='+version+'#recette/sauce-'+slug)
            expect(page.locator('#recipe .review')).to_have_text('Fiche à vérifier')
            expect(page.locator('#yield-output')).to_have_text(str(portions)+' personnes')
            page.click('[data-yield="1"]')
            expect(page.locator('#yield-output')).to_have_text(str(portions+1)+' personnes')
            assert page.locator('#recipe .recipe-header img').evaluate('img => img.decode().then(() => img.naturalWidth > 1000)')
            print('Sauce passed:',slug)
        for slug, revision in {
            'gateau-roule-de-maman': '2',
            'labne-poires-miel-zaatar': '3', 'saumon-gravlax': '3', 'sofrito': '3', 'aioli': '3',
            'buche-praline-pistache-chocolat': '4', 'cake-citron-pavot': '4',
            'pirouette-cacahuete': '4', 'boeuf-effiloche-a-la-mexicaine': '4',
        }.items():
            page.goto(base+'index.html?verify='+version+'#recette/'+slug)
            image = page.locator('#recipe .recipe-header img')
            expect(image).to_have_attribute('src','assets/images/'+slug+'.webp?v='+revision)
            assert image.evaluate('img => img.decode().then(() => img.naturalWidth >= 1200)')
            print('New photo passed', slug)
        page.goto(base+'index.html?verify='+version+'#recette/cremes-brulees')
        expect(page.locator('#recipe h1')).to_have_text('Crème brûlée')
        page.goto(base+'index.html?verify='+version+'#recette/cake-aux-olives-et-au-jambon')
        expect(page.locator('#recipe .byline').first).to_contain_text('Mamie Jeanine')
        page.goto(base+'index.html?verify='+version+'#recette/buche-praline-pistache-chocolat')
        expect(page.locator('#recipe h1')).to_have_text('Bûche praliné pistache et chocolat')
        expect(page.locator('#ingredients-list')).to_contain_text('80 g de chocolat Nestlé Dessert Noir classique')
        expect(page.locator('#recipe')).not_to_contain_text('chocolat blanc')
        expect(page.locator('#chef-filter')).not_to_contain_text('Papilles et Pupilles')
        expect(page.locator('#chef-filter')).to_contain_text('Damien (frère à Gabriel)')
        page.click('#ingredients-list a[href="#recette/praline-pistache"]')
        expect(page.locator('#recipe h1')).to_have_text('Praliné pistache maison')
        expect(page.locator('#yield-output')).to_have_text('1 pot')
        assert page.locator('#recipe .recipe-header img').evaluate('img => img.decode().then(() => img.naturalWidth > 1000)')
        page.click('[data-yield="1"]')
        expect(page.locator('#ingredients-list')).to_contain_text('400 g de pistaches')
        expect(page.locator('#recipe-budget')).to_contain_text('€')
        print('Pistachio praline passed')
        for slug, portions in [('gaspacho-de-pasteque', 6), ('soupe-froide-aux-poivrons-et-chevre', 4), ('crostinis-au-boeuf-et-aux-olives', 4), ('blinis-saumon-citron-aneth',4), ('blinis-avocat-citron-aneth',4), ('buche-praline-pistache-chocolat',8), ('buche-grand-marnier',8), ('pate-a-blinis',4), ('saumon-gravlax',6), ('beef-wellington-classique',6), ('beef-wellington-noel',8)]:
            page.goto(base+'index.html?verify='+version+'#recette/'+slug)
            expect(page.locator('#yield-output')).to_have_text(str(portions)+' personnes')
            assert page.locator('#recipe .recipe-header img').evaluate('img => img.decode().then(() => img.naturalWidth > 1000)')
            page.click('[data-yield="1"]')
            expect(page.locator('#yield-output')).to_have_text(str(portions+1)+' personnes')
            if 'wellington' in slug:
                expect(page.locator('#recipe h1')).to_have_text('Bœuf Wellington de Noël' if slug.endswith('noel') else 'Bœuf Wellington')
            print('Holiday recipe passed:',slug)
        expect(page.locator('#recipe .byline').first).to_contain_text('Maman')
        page.click('#ingredients-list a[href="#recette/sauce-madere"]')
        expect(page.locator('#recipe h1')).to_have_text('Sauce madère')
        assert not errors,errors
        print('Live week, recipe and shopping list passed.')
        page.close()
    browser.close()
