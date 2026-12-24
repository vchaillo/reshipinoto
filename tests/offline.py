"""Cold boot against a local Firebase fixture. No production writes or network dependencies."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import shutil, os, json, re
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
recipes=json.loads((root/'data/recipes.json').read_text())
editions=json.loads((root/'data/editions.json').read_text())
# The public fixture omits the last baseline recipe; the release manifest restores it.
public_count=len({r['id'] for r in recipes[:-1]+editions})
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if not self.server.online:
            self.send_error(503)
            return
        return super().do_GET()
with TemporaryDirectory() as work, sync_playwright() as pw:
    path=Path(work)/'reshipinoto'
    path.mkdir()
    for folder in ['assets','data']:
        shutil.copytree(root/folder,path/folder)
    for file in [root/'index.html',root/'sw.js',*root.glob('*/index.html')]:
        target=path/file.relative_to(root)
        target.parent.mkdir(exist_ok=True)
        shutil.copy(file,target)
    server=ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**kw: Handler(*a,directory=work,**kw))
    server.online=True
    base=f'http://127.0.0.1:{server.server_port}/reshipinoto/'
    for file in [path/'sw.js',path/'assets/js/account.js']:
        file.write_text(file.read_text().replace('https://www.gstatic.com/firebasejs/11.10.0/',base))
    (path/'firebase-app.js').write_text('export const initializeApp=()=>({});')
    (path/'firebase-auth.js').write_text("""
    const auth={currentUser:localStorage.signedOut?null:{uid:'alice',displayName:'Alice',getIdTokenResult:async()=>({claims:{name:'Alice'}})},authStateReady:async()=>{}};
    export const getAuth=()=>auth, onAuthStateChanged=()=>{}, signOut=async()=>{localStorage.signedOut='1';auth.currentUser=null};
    """)
    (path/'firebase-firestore.js').write_text("""
    export const getFirestore=()=>'',doc=(...p)=>p.filter(Boolean).join('/'),collection=doc,query=p=>p,where=()=>null;
    const listeners=new Map();
    const notify=ref=>{for(const next of listeners.get(ref)||[])getDocsFromServer(ref).then(s=>next({...s,metadata:{fromCache:false}}));};
    export const onSnapshot=(ref,opts,next)=>{
      if(ref.startsWith('cartShares/')){setTimeout(()=>next({...snap(ref,store[ref]),metadata:{}}),1);return ()=>{};}
      if(!['activity','reports','submissions'].includes(ref)){setTimeout(()=>next({metadata:{},docs:[]}),1);return ()=>{};}
      if(!listeners.has(ref))listeners.set(ref,new Set());
      listeners.get(ref).add(next);notify(ref);
      return ()=>listeners.get(ref).delete(next);
    };
    export const serverTimestamp=()=>({toMillis:()=>Date.now(),toDate:()=>new Date()});
    export const Timestamp={fromMillis:ms=>({toMillis:()=>ms,toDate:()=>new Date(ms)})};
    const activity={},reports={};
    export const setDoc=async(k,v)=>{activity[k]=v;if(k.startsWith('activity/'))notify('activity');};
    export const addDoc=async(k,v)=>{reports[k+'/test']=v;localStorage.report=v.message;notify('reports');};
    export const updateDoc=async(k,v)=>{if(reports[k]){Object.assign(reports[k],v);notify('reports');}};
    const rows=FIXTURE_ROWS;
    const owner=localStorage.admin==='yes';
    const store=JSON.parse(localStorage.fixture||'{}');
    if(owner){
      store['users/alice/books/main']={token:'admin'};
      store['books/admin']??={title:'Carnet admin',saved:[{kind:'layout',adminCatalog:true,groups:[]}],active:false};
      for(const row of rows.slice(0,-2))store['recipes/'+row.id]??={...row,ownerId:'alice',status:'published'};
    }
    export const runTransaction=async(db,fn)=>{
      const result=await fn({
        get:getDocFromServer,
        set:(path,value)=>{store[path]=value;},
        update:(path,value)=>Object.assign(store[path],value),
        delete:path=>{delete store[path];}
      });
      localStorage.fixture=JSON.stringify(store);
      return result;
    };
    const snap=(id,value)=>({id,data:()=>value,exists:()=>!!value});
    const group={id:'g',name:'Collection privée',ids:['recipe-personal']};
    function count(key){const counts=window.fixtureReads??={};counts[key]=(counts[key]||0)+1;}
    export async function getDocFromServer(key){
      count('doc:'+key);
      if(!navigator.onLine)throw Error('offline');
      if(owner&&key==='system/owner')return snap(key,{});
      if(key==='system/collections'&&localStorage.denyIndex)throw {code:'permission-denied'};
      if(store[key])return snap(key,store[key]);
      if(['system/forbidden','system/owner','system/collections'].includes(key))throw {code:'permission-denied'};
      const value=({'system/catalog':{},'users/alice':{saved:[rows[0].id]},
        'users/alice/books/main':{token:'a'},'books/a':{title:'Carnet Alice',color:'sage',font:'serif',saved:[rows[0].id,{kind:'layout',groups:[group]}]}})[key];
      if(value)store[key]=value;
      return snap(key,value);
    }
    export async function getDocsFromServer(path){
      count('query:'+path);
      if(!navigator.onLine)throw Error('offline');
      if(owner&&['activity','reports'].includes(path))return {docs:Object.entries(path==='reports'?reports:activity).map(([k,v])=>snap(k.split('/')[1],v))};
      if(owner)return {docs:path==='recipes'?Object.entries(store).filter(([k])=>k.startsWith('recipes/')).map(([k,v])=>snap(v.id,v)):[]};
      const personal={...rows[0],name:'Recette privée',ownerId:'alice',status:'private',inBook:true,photo:'assets/images/aioli.webp'};
      return {docs:path==='recipes'?rows.slice(0,-1).map(r=>snap(r.id,{...r,status:'published'})):path==='users/alice/recipes'?[snap('recipe-personal',personal)]:[]};
    }
    """.replace("FIXTURE_ROWS",(root/"data/recipes.json").read_text()))
    Thread(target=server.serve_forever,daemon=True).start()
    def launch(offline):
        context=pw.chromium.launch_persistent_context(str(Path(work)/'profile'),executable_path=shutil.which('google-chrome') or shutil.which('chromium'),offline=offline,viewport={'width':390,'height':844},args=['--no-sandbox'])
        page=context.pages[0]
        page.on('pageerror',lambda e: print('error',e))
        page.set_default_timeout(9000)
        return context,page
    ctx,page=launch(False)
    page.goto(base)
    page.evaluate("localStorage.admin='yes'")
    page.goto(base+'carnet/')
    # New releases must not invalidate the expected chronological order.
    expected=[r['name'] for r in sorted(editions,key=lambda r:r.get('addedAt',''),reverse=True)]
    expect(page.locator('#records h3').filter(has_text='Okonomiyaki d’Osaka')).to_have_count(1)
    names=page.locator('#records h3').all_text_contents()
    assert [name for name in names if name in expected]==expected, names[:10]
    expect(page.locator('#sort')).to_have_value('recent')
    assert page.evaluate('''() => {
        const db=JSON.parse(localStorage.fixture);
        return ['okonomiyaki','entremets-chocolat-clementine'].every(id=>db['recipes/'+id]?.ownerId==='alice' && db['books/admin'].saved.includes(id))
    }''')
    page.locator('#records article').filter(has_text='Okonomiyaki d’Osaka').locator('.more').click()
    expect(page.locator('.action-sheet')).to_contain_text('Modifier')
    page.locator('.action-sheet[open] button').filter(has_text='Gérer les collections').click()
    page.get_by_role('button', name='Nouvelle collection', exact=True).click()
    expect(page.locator('.album-picker input[value="okonomiyaki"]')).to_be_checked()
    page.evaluate("localStorage.denyIndex='1'")
    page.fill('.album-dialog input[required]','Collection test')
    page.click('.album-dialog .book-cta')
    expect(page.locator('.album-dialog')).to_have_count(0)
    expect(page.locator('.review-feedback')).to_contain_text('Synchronisation du site en attente')
    page.evaluate("""() => {
        localStorage.removeItem('denyIndex');
        const db=JSON.parse(localStorage.fixture);
        db['system/collections']??={groups:[]};
        localStorage.fixture=JSON.stringify(db);
    }""")
    page.click('[data-tab=groups]')
    expect(page.locator('#my-albums')).to_contain_text('Collection test')
    expect(page.locator('#my-albums')).to_contain_text('Tout chocolat')
    page.locator('#my-albums .more').first.click()
    expect(page.locator('.action-sheet')).to_contain_text('Renommer')
    page.keyboard.press('Escape')
    page.reload()
    expect(page.locator('#records h3').filter(has_text='Okonomiyaki')).to_have_count(1)
    page.click('[data-tab=groups]')
    expect(page.locator('#my-albums')).to_contain_text('Collection test')
    # Private collections are stored in the owner's planner and must never leak
    # into the public index, even after the deferred index synchronization.
    assert page.evaluate("""() => {
        const db=JSON.parse(localStorage.fixture);
        const privateGroups=JSON.parse(db['users/alice/planner/basket'].json).settings.collections;
        return privateGroups.some(g=>g.name==='Collection test'&&g.ids.includes('okonomiyaki')) &&
          !db['system/collections'].groups.some(g=>g.name==='Collection test');
    }""")
    page.goto(base+'#recette/okonomiyaki')
    page.click('.edit-direct')
    expect(page.locator('#name')).to_have_value('Okonomiyaki d’Osaka')
    page.wait_for_function("document.querySelector('#editor').getAnimations().length===0")
    box=page.locator('#editor').bounding_box()
    assert box['x']==0 and box['width']==390 and box['y']>=30 and abs(box['y']+box['height']-844)<1,box
    assert page.locator('#editor').evaluate("e=>getComputedStyle(e,'::backdrop').backgroundColor!=='rgb(252, 247, 239)'")
    assert page.locator('#editor .editor-buttons .action').bounding_box()['height']>=44
    expect(page.locator('#veg-label')).to_contain_text('Recette végétarienne')
    page.click('#cancel')
    page.goto(base+'menu/')
    expect(page.locator('.menu-metrics')).to_be_hidden()
    expect(page.locator('.menu-calendar button[aria-pressed=true]')).to_have_count(1)
    expect(page.locator('.menu-period')).to_have_count(2)
    expect(page.locator('#today,#week-count,.empty-meal,#generate,#generator,#week-cart')).to_have_count(0)
    first,second=page.locator('.menu-period').evaluate_all('nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON())')
    assert abs(first['y']-second['y'])<1 and second['x']>first['x'],(first,second)
    page.emulate_media(reduced_motion='no-preference')
    assert page.evaluate('''() => {
        const dates=[...document.querySelectorAll('.menu-calendar button')];
        const target=dates.find(b=>b.getAttribute('aria-pressed')==='false');
        target.click();
        const stage=document.querySelector('.day-stage');
        const old=stage.querySelector('.departing'),next=stage.querySelector('.selected-day:not(.departing)');
        return old?.inert && old.getAnimations().length>0 && next.getAnimations().length>0;
    }''')
    expect(page.locator('.day-stage .departing')).to_have_count(0)
    page.locator('.menu-period').first.click()
    expect(page.locator('#meal-picker')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#meal-picker')).to_be_hidden()
    for period in ['6','annee']:
        page.goto(base+'saisons/#'+period)
        page.click('#season-share')
        page.wait_for_function("document.querySelector('.season-export img')?.naturalWidth===1200")
        assert page.locator('.season-export a').get_attribute('download').endswith(('juin' if period=='6' else 'calendrier')+'-1.png')
        page.keyboard.press('Escape')
    print('Owner edit, menu and seasonal PNGs passed')
    page.goto(base+'admin/')
    page.click('#app-dock button[aria-controls=dock-sheet]')
    page.click('#dock-sheet [data-report]')
    page.fill('.bug-report textarea','Essai admin')
    page.click('.bug-report .primary-button')
    expect(page.locator('.bug-report')).to_contain_text('Signalement envoyé')
    page.keyboard.press('Escape')
    expect(page.locator('.bug-report')).to_have_count(0)
    page.keyboard.press('Escape')
    expect(page.locator('#dock-sheet')).not_to_be_visible()
    expect(page.locator('.ops-bar button')).to_have_count(0)
    expect(page.locator('#ops-list')).to_contain_text('Alice')
    page.evaluate("async()=>{const {setDoc,serverTimestamp}=await import(new URL('firebase-firestore.js',document.baseURI).href);await setDoc('activity/bob',{name:'Bob',seen:serverTimestamp()});}")
    expect(page.locator('#ops-list')).to_contain_text('Bob')
    page.evaluate("async()=>{const {setDoc}=await import(new URL('firebase-firestore.js',document.baseURI).href);await setDoc('activity/old',{name:'Compte ancien',seen:{toMillis:()=>0,toDate:()=>new Date(0)}});}")
    expect(page.locator('.ops-person')).to_have_count(3)
    expect(page.locator('.ops-person').last).to_contain_text('Compte ancien')
    expect(page.locator('.ops-person').last).to_contain_text('Inactif')
    expect(page.locator('.ops-metrics,.ops-search')).to_have_count(0)
    assert page.evaluate('''() => {
        document.querySelectorAll('.ops-tabs button')[1].click();
        const stage=document.querySelector('.ops-stage');
        const old=stage.querySelector('.departing'),next=stage.querySelector('#ops-panel');
        return old?.inert && old.getAnimations().some(a=>a.effect.getKeyframes()[1].transform==='translateX('+(-innerWidth)+'px)') && next.getAnimations().some(a=>a.effect.getKeyframes()[0].transform==='translateX('+innerWidth+'px)');
    }''')
    expect(page.locator('#ops-list')).to_contain_text('Essai admin')
    page.click('#ops-list button')
    expect(page.locator('#ops-list')).to_contain_text('Résolu')
    expect(page.locator('.ops-status')).to_be_empty()
    page.click('#ops-list button')
    expect(page.locator('#ops-list')).to_contain_text('Ouvert')
    expect(page.locator('.ops-status')).to_be_empty()
    print('Admin activity, reports and resolution passed')
    page.goto(base+'apprendre/')
    expect(page.locator('.school-list a')).to_have_count(13)
    page.click('.school-hero a')
    page.click('[data-answer="0"]')
    expect(page.locator('#finish')).to_be_disabled()
    page.click('[data-answer="1"]')
    for box in page.locator('.study input').all():
        box.check()
    page.click('#finish')
    expect(page.locator('#result')).to_contain_text('Premier service')
    page.reload()
    expect(page.locator('#finish')).to_be_disabled()
    expect(page.locator('.school-stats')).to_contain_text('100 XP')
    page.goto(base+'profil/')
    expect(page.locator('#profile-badges .earned').first).to_contain_text('Premier service')
    page.goto(base+'apprendre/')
    page.wait_for_selector('.school-list')
    assert page.evaluate('''async()=>{
        const {course}=await import('./data/course.js');
        const recipes=await (await fetch('./data/recipes.json')).json();
        for(const [index,chapter] of course.entries()){
            if(!recipes.some(r=>r.id===chapter.recipe))return false;
            document.querySelectorAll('.school-list a')[index].click();
            if(index){
                document.querySelectorAll('[data-answer]')[chapter.quiz[3]].click();
                document.querySelectorAll('.study input').forEach(box=>box.click());
                document.querySelector('#finish').click();
            }
            document.querySelector('.school-back').click();
        }
        return document.querySelectorAll('.school-list .finished').length===13 &&
          document.querySelector('.school-stats').innerText.includes('1300 XP');
    }''')
    print('School workshop, quiz, persistence and profile badges passed')
    page.goto(base+'monde/')
    expect(page.locator('#journey')).to_contain_text('Okonomiyaki')
    expect(page.locator('#journey')).to_contain_text('soba')
    page.get_by_role('button',name='Europe',exact=True).click()
    expect(page.locator('#journey')).to_contain_text('risotto')
    page.emulate_media(reduced_motion='reduce')
    page.get_by_role('button',name='Asie',exact=True).click()
    globe=page.locator('#earth')
    globe.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    globe.hover()
    box=globe.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    globe.evaluate('el=>{window.earthBefore=el.toDataURL()}')
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+box['width']*.45,y,steps=6)
    page.mouse.up()
    page.wait_for_function('document.querySelector("#earth").toDataURL()!==window.earthBefore',timeout=3000)
    page.mouse.click(x-box['width']*.17,y)
    expect(page.locator('#journey h2')).to_have_text('Afrique')
    page.get_by_role('button',name='Océanie',exact=True).click()
    expect(page.locator('#journey')).to_contain_text('pavlova')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.emulate_media(reduced_motion='no-preference')
    globe.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    globe.hover()
    box=globe.bounding_box()
    page.mouse.down()
    page.mouse.move(box['x']+.6*box['width'],box['y']+.7*box['height'])
    page.mouse.up()
    page.wait_for_timeout(100)
    globe.evaluate('el=>{window.coasting=el.toDataURL()}')
    page.wait_for_function('document.querySelector("#earth").toDataURL()!==window.coasting',timeout=2000)
    print('Collection persistence and world navigation passed')
    page.evaluate('localStorage.clear()')
    ctx.close()
    print('Owner catalog, fallback import, order and collections passed')
    ctx,page=launch(False)
    page.goto(base)
    page.wait_for_function("document.querySelectorAll('.recipe-card').length>0")
    page.wait_for_selector('#launch-screen', state='detached')
    # A warmed SPA should reuse its catalog, notebook and planner even with
    # slow asset or Firestore requests. Use request counts, not flaky wall time.
    page.evaluate("async()=>{await (await import('./assets/js/account.js?v=compat1')).warmData();}")
    page.wait_for_function("""document.querySelector('.masthead nav a[href="carnet/"]')""")
    page.evaluate('''() => {
        window.originalDocument=document;
        window.routeLoads=0;
        new MutationObserver(()=>{if(!document.querySelector('#route-progress').hidden)window.routeLoads++;})
          .observe(document.querySelector('#route-progress'),{attributes:true,attributeFilter:['hidden']});
    }''')
    # Initial realtime snapshots invalidate warmed resources once. Let that
    # startup refresh finish before measuring subsequent route transitions.
    page.wait_for_function("""() => {
        const signature=JSON.stringify(window.fixtureReads);
        if(window.readSignature!==signature){window.readSignature=signature;window.readSettled=performance.now();}
        return performance.now()-window.readSettled>1000;
    }""")
    page.evaluate("async()=>{await (await import('./assets/js/account.js?v=compat1')).warmData();}")
    routes=[('carnet/','#records h3'),('menu/','#days section'),('panier/','#cart-budget'),('./','.recipe-card')]
    def navigate_routes():
        for href,selector in routes:
            page.evaluate("(href)=>document.querySelector('.masthead nav a[href='+JSON.stringify(href)+'], .masthead a.brand[href='+JSON.stringify(href)+']')?.click()",href)
            page.wait_for_function("!document.querySelector('#outlet').inert")
            expect(page.locator(selector).first).to_be_attached()
    navigate_routes()
    page.wait_for_function("""() => {
        const signature=JSON.stringify(window.fixtureReads);
        if(window.readSignature!==signature){window.readSignature=signature;window.readSettled=performance.now();}
        return performance.now()-window.readSettled>1000;
    }""")
    before=page.evaluate("JSON.stringify(window.fixtureReads)")
    navigate_routes()
    after=page.evaluate("JSON.stringify(window.fixtureReads)")
    for key in ['query:recipes','query:users/alice/recipes','doc:users/alice/books/main','doc:books/a','doc:system/collections']:
        assert json.loads(before).get(key)==json.loads(after).get(key),(key,before,after)
    assert page.evaluate("window.originalDocument===document")
    print("Warm navigation progress indicators:",page.evaluate("window.routeLoads"))
    expect(page.locator('.carnet-links .surprise')).to_have_text('Au hasard')
    expect(page.locator('.carnet-links a')).to_have_text('Recettes de saison')
    expect(page.locator('#recettes')).to_be_visible()
    expect(page.locator('#recipe-grid .recipe-card').first).to_be_visible()
    expect(page.locator('.home-guides a')).to_have_count(6)
    for width in [360,390,768,900,1024,1366]:
        page.set_viewport_size({'width':width,'height':845})
        page.wait_for_function("document.documentElement.classList.contains('app-compact')===(innerWidth<=1024)")
        title,links,carousel=[page.locator(selector).bounding_box() for selector in ['#home-title','.carnet-links','#season-carousel']]
        if width>=700:
            assert links['x']+links['width']<=carousel['x'] and links['y']>=title['y']+title['height']-1
        else:
            assert links['y']>=carousel['y']+carousel['height']-1
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    page.set_viewport_size({'width':390,'height':844})
    expect(page.locator('#dock-search')).to_be_visible()
    dock,search=[page.locator(selector).bounding_box() for selector in ['#app-dock','#dock-search']]
    assert search['x']>=dock['x']+dock['width']+4 and abs(search['width']-search['height'])<1,(dock,search)
    page.click('#dock-search')
    expect(page.locator('#global-search')).to_be_visible()
    page.wait_for_function("document.querySelector('#global-search').getAnimations().length===0")
    box=page.locator('#global-search').bounding_box()
    assert box['x']==0 and box['width']==390 and 30<=box['y']<=60 and abs(box['y']+box['height']-844)<1,box
    page.fill('#global-search input','okonomiyaki')
    expect(page.locator('.global-search-result').first).to_contain_text('Okonomiyaki')
    page.click('#global-search .clear-search')
    expect(page.locator('#global-search input')).to_have_value('')
    page.keyboard.press('Escape')
    expect(page.locator('#global-search')).to_be_hidden()
    for code,label in [('en','More'),('it','Altro'),('es','Más'),('fr','Plus')]:
        page.click('#app-dock button[aria-controls=dock-sheet]')
        with page.expect_navigation():
            page.select_option('#dock-sheet select',code)
        expect(page.locator('#app-dock button[aria-controls=dock-sheet] span')).to_have_text(label)
    page.click('#app-dock button[aria-controls=dock-sheet]')
    expect(page.locator('#dock-title .kana')).to_be_visible()
    expect(page.locator('#dock-sheet nav a[href="admin/"]')).to_have_count(0)
    page.wait_for_function("document.querySelector('#dock-sheet').getAnimations().length===0")
    assert page.locator('#dock-sheet').evaluate('e=>Math.abs(e.getBoundingClientRect().bottom-innerHeight)<1')
    expect(page.locator('.dock-tools .theme-picker button')).to_have_count(1)
    for mode in ['dark','light','system']:
        page.click('.dock-tools .theme-picker button')
        assert page.evaluate("localStorage.getItem('reshipinoto.theme')")==mode
    page.click('#dock-sheet [data-report]')
    page.fill('.bug-report textarea','Essai')
    page.click('.bug-report .primary-button')
    expect(page.locator('#dock-sheet output')).to_contain_text('Signalement envoyé')
    assert page.evaluate('localStorage.report')=='Essai'
    page.keyboard.press('Escape')
    page.evaluate("Object.defineProperty(navigator,'share',{configurable:true,value:async data=>window.shared=data})")
    page.click('#dock-sheet [data-send]')
    assert page.evaluate('window.shared.url')==base
    page.keyboard.press('Escape')
    page.click('.carnet-links a')
    expect(page.locator('#season-filter')).to_have_attribute('aria-pressed','true')
    page.wait_for_function('document.querySelector("#recettes").getBoundingClientRect().top<100')
    page.click('#browse-all')
    expect(page.locator('#season-filter')).to_have_attribute('aria-pressed','false')
    print('Dock and seasonal shortcut passed')
    page.click('#meal-idea')
    page.wait_for_function("document.querySelector('#meal-picker').getAnimations().length===0")
    box=page.locator('#meal-picker').bounding_box()
    assert box['x']==0 and box['width']==390 and box['y']>30 and abs(box['y']+box['height']-844)<1,box
    assert page.locator('#meal-picker').evaluate('el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)>=24 && parseFloat(getComputedStyle(el).borderBottomLeftRadius)===0')
    expect(page.locator('#meal-questions')).to_be_visible()
    expect(page.locator('#meal-result')).to_be_hidden()
    page.click('[data-meal-time="60"]')
    page.click('#meal-generate')
    expect(page.locator('#meal-result')).to_be_visible()
    expect(page.locator('#meal-criteria')).to_contain_text('1 h max.')
    expect(page.locator('#meal-courses .course')).to_have_count(1)
    page.click('#meal-back')
    expect(page.locator('#meal-questions')).to_be_visible()
    expect(page.locator('#meal-time')).to_have_value('60')
    page.click('[data-meal-time=""]')
    page.click('#meal-generate')
    expect(page.locator('#meal-courses > *')).to_have_count(4)
    page.get_by_role('button',name='Ajouter un apéritif').click()
    expect(page.locator('#meal-courses .course')).to_have_count(2)
    expect(page.locator('#meal-courses .course').first).to_contain_text('Apéritif')
    expect(page.get_by_role('button',name='Changer · Apéritif')).to_be_visible()
    page.get_by_role('button',name='Retirer un apéritif').click()
    expect(page.locator('#meal-courses .course')).to_have_count(1)
    expect(page.get_by_role('button',name='Ajouter un apéritif')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#meal-picker')).not_to_be_visible()
    page.click('.surprise')
    expect(page.locator('#random-recipe')).to_be_visible()
    expect(page.locator('#random-result[data-ready=true] a')).to_be_visible()
    previous=page.locator('#random-result[data-ready=true] a').get_attribute('href')
    page.emulate_media(reduced_motion='no-preference')
    stage=page.locator('#random-result').bounding_box()
    page.click('#random-again')
    expect(page.locator('#random-result')).to_have_attribute('data-rolling','true')
    page.wait_for_function("[...document.querySelectorAll('#random-result .random-card')].some(card=>card.style.visibility==='visible' && /rotateX/.test(card.style.transform) && !card.style.transform.includes('rotateX(0deg)'))")
    assert page.locator('#random-result').bounding_box()['height']==stage['height']
    expect(page.locator('#random-result[data-ready=true] a')).to_be_visible()
    assert page.locator('#random-result').bounding_box()['height']==stage['height']
    assert page.locator('#random-result[data-ready=true] a').get_attribute('href')!=previous
    page.keyboard.press('Escape')
    expect(page.locator('#random-recipe')).not_to_be_visible()
    page.emulate_media(reduced_motion='no-preference')
    page.click('#browse-all')
    expect(page.locator('#recettes')).to_be_visible()
    expect(page.locator('.catalog-sections button:first-child')).to_have_attribute('aria-pressed','true')
    for target,sign in [('last',1),('first',-1)]:
        assert page.evaluate('''([target,sign])=>{
          document.querySelector('.catalog-sections button:'+target+'-child').click();
          const stage=document.querySelector('#recettes .tab-stage');
          const old=stage.querySelector('.departing'),next=stage.querySelector(':scope > :not([hidden])');
          return old.inert && old.offsetWidth>0 && [old,next].every((el,i)=>
            el.getAnimations().some(a=>a.effect.getKeyframes()[1-i].transform==='translateX('+(i?sign:-sign)*innerWidth+'px)'));
        }''',[target,sign])
        page.wait_for_selector('.tab-stage.sliding',state='detached')
    page.emulate_media(reduced_motion='reduce')
    page.click('.catalog-sections button:last-child')
    assert not page.locator('.tab-stage.sliding').count()
    print('Bottom sheet meal picker and bidirectional catalog motion passed')
    page.set_viewport_size({'width':1366,'height':845})
    page.emulate_media(reduced_motion='no-preference')
    expect(page.locator('#albums h2')).to_have_text('Les collections')
    page.goto(base+'#recette/gratin-dauphinois')
    expect(page.locator('#open-calendar')).to_contain_text('Ajouter au menu')
    page.click('#add-cart')
    page.click('.masthead .basket')
    expect(page.locator('#source-count')).to_be_visible()
    page.wait_for_function("!document.querySelector('#outlet').inert")
    assert page.evaluate('''() => {
        document.querySelector('#source-count').click();
        const body=document.querySelector('.cart-source-body');
        return body.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.height==='0px'));
    }''')
    page.wait_for_function("document.querySelector('.cart-source-body').getAnimations().length===0")
    expect(page.locator('#portions img').first).to_be_visible()
    assert page.evaluate('''() => {
        document.querySelector('#source-count').click();
        const body=document.querySelector('.cart-source-body');
        return document.querySelector('#sources').open && body.getAnimations().some(a=>a.effect.getKeyframes().at(-1).height==='0px');
    }''')
    page.wait_for_function("!document.querySelector('#sources').open")
    first=page.locator('#groceries-pending label').first.inner_text()
    assert page.evaluate("""() => {
        const input=document.querySelector('#groceries-pending input');
        input.click();
        return input.checked && input.closest('label').classList.contains('is-checked') && input.closest('#groceries-pending')!==null;
    }""")
    page.wait_for_function("[...document.querySelectorAll('#groceries label')].some(row=>row.getAnimations().length>0)")
    assert page.locator('#progress').evaluate('el=>el.value')==1
    expect(page.locator('#groceries-checked label')).to_have_count(1)
    assert page.locator('#groceries-checked label').inner_text()==first
    page.locator('#groceries-checked input').uncheck()
    expect(page.locator('#groceries-checked')).to_be_hidden()
    assert page.locator('#groceries-pending label').first.inner_text()==first
    assert page.locator('#progress').evaluate('el=>el.value')==0
    page.locator('#groceries-pending input').first.check()
    expect(page.locator('.cart-title #export svg')).to_have_count(1)
    expect(page.locator('#cart-budget .cart-budget-main strong')).to_be_visible()
    page.evaluate("Object.defineProperty(navigator,'share',{configurable:true,value:async data=>window.sharedBasket=data});Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async text=>window.copiedBasket=text})")
    page.click('#export')
    expect(page.locator('#share #copy')).to_be_hidden()
    page.click('.cart-edit-setting')
    page.click('#share-create')
    expect(page.locator('#share #copy')).to_be_visible()
    page.click('#native')
    assert page.evaluate("""() => {
        const url=new URL(window.sharedBasket.url);
        const token=url.searchParams.get('list');
        const db=JSON.parse(localStorage.fixture);
        const share=db['cartShares/'+token];
        return url.pathname.endsWith('/courses/') && share.editable && share.checked.length===1 && share.lines.length>share.checked.length;
    }""")
    page.click('#copy')
    expect(page.locator('#copy')).to_have_class(re.compile(r'\bcopied\b'))
    assert page.evaluate("window.copiedBasket===window.sharedBasket.url")
    expect(page.locator('#share textarea,#share .pending-option')).to_have_count(0)
    page.wait_for_function("document.querySelector('#share').getAnimations().length===0")
    assert abs(page.locator('#share').bounding_box()['y']+page.locator('#share').bounding_box()['height']-845)<=1
    assert page.locator('.cart-title h1').bounding_box()['x']<page.locator('#export').bounding_box()['x']
    assert page.locator('#empty-cart').bounding_box()['y']>page.locator('.cart-title').bounding_box()['y']
    page.keyboard.press('Escape')
    expect(page.locator('#share')).not_to_be_visible()
    for width in [390,1280]:
        page.set_viewport_size({'width':width,'height':845})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,page.evaluate('''() => [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&e.getClientRects().length).slice(0,12).map(e=>[e.id,e.className,e.getBoundingClientRect().right])'''))
    page.click('#empty-cart')
    expect(page.locator('.confirmation')).to_have_class('confirmation bottom-sheet always-sheet')
    page.click('.confirmation button[value=ok]')
    expect(page.locator('#no-cart')).to_be_visible()
    print('Notebook actions, menu label and shopping interactions passed')
    page.emulate_media(reduced_motion='reduce')
    page.goto(base+'profil/')
    expect(page.locator('#member')).to_be_visible()
    expect(page.locator('#profile-avatar')).to_have_text('A')
    expect(page.locator('#food-options')).not_to_be_visible()
    page.click('[data-base=vegetarian]')
    expect(page.locator('#food-options')).to_be_visible()
    page.click('[data-extra=fish]')
    expect(page.locator('#diet-info')).to_contain_text('Pescétarien')
    page.fill('#allergies','Arachides')
    page.press('#allergies','Enter')
    expect(page.locator('.tag-field button')).to_have_count(1)
    expect(page.locator('#saved-message')).to_contain_text('non enregistrées')
    assert page.evaluate("document.querySelector('#member').getAnimations({subtree:true}).length===0")
    page.click('.tag-field button')
    expect(page.locator('.tag-field button')).to_have_count(0)
    page.click('[data-base=all]')
    page.emulate_media(color_scheme='dark')
    for width in [1024,861,768,320,390]:
        page.set_viewport_size({'width':width,'height':845})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        assert page.locator('#logout').bounding_box()['width']>=44
    print('Home layout, motion preference and profile controls passed')
    page.goto(base+'profil/')
    expect(page.locator('#offline-info')).to_contain_text('Disponible hors ligne',timeout=30000)
    expect(page.locator('#offline-info')).to_contain_text('Carnet : 2 fiches')
    ctx.close()
    server.online=False
    ctx,page=launch(True)
    try:
        page.goto(base+'apprendre/')
        expect(page.locator('.school-list')).to_be_visible()
        page.goto(base+'monde/')
        expect(page.locator('#journey')).to_contain_text('Okonomiyaki')
        page.goto(base+'techniques/')
        expect(page.locator('#tech-list a')).to_have_count(64)
        page.fill('#tech-search','foncer')
        page.locator('#tech-list a').first.click()
        expect(page.locator('#tech-reader')).to_be_visible()
        expect(page.locator('#tech-reader ol li')).to_have_count(4)
        expect(page.locator('#tech-reader')).to_contain_text('Araser')
        expect(page.locator('#tech-reader .gesture')).to_have_count(4)
        page.click('#tech-reader .back-link')
        expect(page.locator('#tech-search')).to_have_value('foncer')
        page.locator('#tech-list a').first.click()
        page.reload()
        expect(page.locator('#tech-heading')).to_contain_text('Foncer')
        expect(page.locator('#tech-reader ol li')).to_have_count(4)
        page.click('#tech-reader .back-link')
        expect(page.locator('#tech-reader')).not_to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print('Offline technique reader, direct link and mobile width passed')
        page.goto(base+'#recettes')
        expect(page.locator('.recipe-card')).to_have_count(public_count)
        page.fill('#search','okonomiyaki')
        page.locator('.recipe-card').filter(has_text='Okonomiyaki').click()
        expect(page.locator('#recipe')).to_contain_text('aonori')
        page.wait_for_function("document.querySelector('#recipe img')?.naturalWidth>0")
        page.goto(base+'#recettes')
        page.reload()
        expect(page.locator('.recipe-card')).to_have_count(public_count)
        page.click('.catalog-sections button:last-child')
        page.locator('#albums .album').filter(has_text='Tout chocolat').click()
        expect(page.locator('.recipe-card').first).to_be_visible()
        page.fill('#search','clémentine')
        page.locator('.recipe-card').filter(has_text='Entremets chocolat').click()
        expect(page.locator('#recipe h1')).to_contain_text('clémentine')
        page.wait_for_function("document.querySelector('#recipe img')?.naturalWidth>0")
        page.click('[data-yield="1"]')
        page.click('#cook-start')
        expect(page.locator('#cook')).to_be_visible()
        for _ in range(60):
            if page.locator('#cook-next').inner_text().startswith('Terminer'):break
            page.click('#cook-next')
        page.click('#cook-next')
        expect(page.locator('.cook-finale h2')).to_have_text('Bon appétit !')
        page.keyboard.press('ArrowRight')
        expect(page.locator('#cook-next')).to_have_text('Retour à la recette')
        page.click('#cook-next')
        expect(page.locator('#cook-start')).to_have_text('Cuisiner')
        page.emulate_media(reduced_motion='reduce')
        page.click('#cook-start')
        expect(page.locator('#cook-count')).to_contain_text('Étape 1 sur')
        page.click('#cook-close')
        print('Offline finale and restart passed')
        expect(page.locator('#recipe .recipe-author')).to_contain_text('Valentin')
        page.locator('#recipe .recipe-guides a').filter(has_text='gélatine').click()
        expect(page.locator('#tech-heading')).to_contain_text('gélatine')
        page.goto(base+'carnet/')
        expect(page.locator('#main h1').first).to_have_text('Carnet Alice')
        expect(page.locator('#records article')).to_have_count(2)
        expect(page.locator('#create')).to_be_hidden()
        page.click('[data-tab=groups]')
        page.click('.album')
        page.locator('.record-link').click()
        expect(page.locator('#recipe h1')).to_have_text('Recette privée')
        assert '/carnet/?preview=1#recette/' in page.url
        expect(page.locator('#app-dock a[href="carnet/"]')).to_have_attribute('aria-current','page')
        page.click('#recipe .back-link')
        expect(page.locator('#records article')).to_have_count(2)
        for slug in ['nutrition','dictionnaire','saisons']:
            page.goto(base+slug+'/')
            expect(page.locator('main h1').first).to_be_visible()
        expect(page.locator('#lists [data-food]').first).to_be_visible()
        page.goto(base+'carnet/?book=demo')
        expect(page.locator('main h1')).to_have_text('Connexion nécessaire')
        page.goto(base+'profil/')
        page.click('#logout')
        expect(page.locator('#guest')).to_be_visible()
        expect(page.locator('main h1')).to_have_text('Connexion')
        assert '/connexion/' in page.url
        expect(page.locator('#member')).to_have_count(0)
        expect(page.locator('#offline-info')).to_have_count(0)
        expect(page.locator('.welcome-tools article')).to_have_count(3)
        for width,height in [(320,568),(375,667),(390,844)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.wait_for_selector('#app-dock')
            assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+1'),(width,page.evaluate('document.documentElement.scrollHeight'))
            expect(page.locator('#login')).to_be_hidden()
        page.click('#app-dock button[aria-controls=dock-sheet]')
        expect(page.locator('#dock-sheet nav a[href="connexion/"]')).to_have_count(0)
        expect(page.locator('.dock-tools a[href="connexion/"]')).to_be_visible()
        page.keyboard.press('Escape')
        print('Compact login and guest shortcut passed')
        assert page.evaluate("""async()=>!(await (await import('./assets/js/offline.js')).readCache('member'))""")
        print('Cold offline launch, catalog, photos, private collection, chapters and sign-out passed')
    except:
        print(page.url,page.locator('body').inner_text()[:420])
        raise
    finally:
        ctx.close()
        server.shutdown()

