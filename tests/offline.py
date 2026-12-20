"""Cold boot against a local Firebase fixture. No production writes or network dependencies."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import shutil, os
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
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
    const auth={currentUser:localStorage.signedOut?null:{uid:'alice',displayName:'Alice'},authStateReady:async()=>{}};
    export const getAuth=()=>auth, onAuthStateChanged=()=>{}, signOut=async()=>{localStorage.signedOut='1';auth.currentUser=null};
    """)
    (path/'firebase-firestore.js').write_text("""
    export const getFirestore=()=>'',doc=(...p)=>p.filter(Boolean).join('/'),collection=doc,query=p=>p,where=()=>null;
    export const onSnapshot=(ref,opts,next)=>{setTimeout(()=>next({metadata:{},docs:[]}),1);return ()=>{}};
    const rows=FIXTURE_ROWS;
    const snap=(id,value)=>({id,data:()=>value,exists:()=>!!value});
    const group={id:'g',name:'Collection privée',ids:['recipe-personal']};
    export async function getDocFromServer(key){
      if(!navigator.onLine)throw Error('offline');
      if(['system/forbidden','system/owner','system/collections'].includes(key))throw {code:'permission-denied'};
      return snap(key,({'system/catalog':{},'users/alice':{saved:[rows[0].id]},
        'users/alice/books/main':{token:'a'},'books/a':{title:'Carnet Alice',color:'sage',font:'serif',saved:[rows[0].id,{kind:'layout',groups:[group]}]}})[key]);
    }
    export async function getDocsFromServer(path){
      if(!navigator.onLine)throw Error('offline');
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
    page.wait_for_function("document.querySelectorAll('.recipe-card').length>0")
    page.goto(base+'profil/')
    expect(page.locator('#offline-info')).to_contain_text('Disponible hors ligne',timeout=30000)
    expect(page.locator('#offline-info')).to_contain_text('Carnet : 2 fiches')
    ctx.close()
    server.online=False
    ctx,page=launch(True)
    try:
        page.goto(base+'techniques/')
        expect(page.locator('#tech-list a')).to_have_count(62)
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
        page.goto(base)
        expect(page.locator('.recipe-card')).to_have_count(88)
        page.fill('#search','okonomiyaki')
        page.locator('.recipe-card').filter(has_text='Okonomiyaki').click()
        expect(page.locator('#recipe')).to_contain_text('aonori')
        page.wait_for_function("document.querySelector('#recipe img')?.naturalWidth>0")
        page.goto(base)
        page.reload()
        expect(page.locator('.recipe-card')).to_have_count(88)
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
        page.click('#cook-close')
        page.goto(base+'carnet/')
        expect(page.locator('#main h1').first).to_have_text('Carnet Alice')
        expect(page.locator('#records article')).to_have_count(2)
        expect(page.locator('#create')).to_be_hidden()
        page.click('[data-tab=groups]')
        page.click('.album')
        page.locator('.record-link').click()
        expect(page.locator('#recipe h1')).to_have_text('Recette privée')
        for slug in ['nutrition','dictionnaire','saisons']:
            page.goto(base+slug+'/')
            expect(page.locator('main h1').first).to_be_visible()
        expect(page.locator('#lists [data-food]').first).to_be_visible()
        page.goto(base+'carnet/?book=demo')
        expect(page.locator('main h1')).to_have_text('Connexion nécessaire')
        page.goto(base+'profil/')
        page.click('#logout')
        expect(page.locator('#guest')).to_be_visible()
        assert page.evaluate("""async()=>!(await (await import('./assets/js/offline.js')).readCache('member'))""")
        print('Cold offline launch, catalog, photos, private collection, chapters and sign-out passed')
    except:
        print(page.url,page.locator('body').inner_text()[:420])
        raise
    finally:
        ctx.close()
        server.shutdown()
