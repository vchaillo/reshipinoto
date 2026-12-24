"""Exercise both notebook layouts with an isolated account and no remote writes."""
from playwright.sync_api import expect


def check_notebooks(browser, root):
    fixture = """
    export const account={user:{uid:'demo'},owner:location.search.includes("admin"),seeded:true};
    export const profile={saved:[],diet:'all',allergies:'',intolerances:'',dislikes:''};
    export const ready=Promise.resolve(), cloud=true;
    export function readPlan(){return null}
    export function savePlan(){}
    export async function saveOptions(){}
    export function saveProfile(){}
    export function privateRecipe(){}
    export async function siteGroups(groups){return groups}
    let pending=account.owner;
    export async function proposals(){return pending?[{sourceId:'recipe-0',status:'pending',recipe:(await readBook()).recipes[0]}]:[]}
    export function propose(row,cancel){pending=!cancel}
    export function decide(item,accept){return accept?{...item.recipe,ownerId:'demo'}:null}
    export function writeRecipe(record){record.ownerId="demo"}
    export async function saveGroup(book,item,remove,rows,membership){
      if(membership){
        const ids=new Set(item.ids);
        if(membership.selected)ids.add(membership.id);else ids.delete(membership.id);
        Object.assign(item,{ids:[...ids]});
        return true;
      }
      book.groups=[...(remove?[]:[item]),...(book.groups||[]).filter(g=>g.id!==item.id)];
      return true;
    }
    export function listFavorite(){}
    export function mine(r){return r.ownerId==='demo'}
    const book={title:'Cuisine du marché',color:'sage',font:'serif',active:false,shortcuts:false,
      token:'11111111-2222-3333-4444-555555555555',saved:['recipe-0','recipe-1']};
    export async function loadBook(){return book}
    export async function updateBook(values){Object.assign(book,values)}
    export function isDraft(r){return r.status==='try'}
    export async function catalog(){
      if(location.search.includes('mixed')){
        const recipes=(await readBook()).recipes;
        return [...recipes,{...recipes[0],name:'Essai',id:'draft-1',ownerId:'demo',status:'try'}];
      }
      if(location.search.includes('writer'))return [{...(await readBook()).recipes[0],status:'private',ownerId:'demo'}];
      return location.search.includes('filled')?(await readBook()).recipes:[]}
    export async function readBook(){
      const recipes=['Tarte aux pommes','Salade de riz'].map((name,i)=>({
        id:'recipe-'+i,name,category:'Plats',categories:['Plats'],status:'published',managed:true,
        noPhoto:true,chef:'',summary:'',source:'',addedAt:'',portions:'',
        sections:{Ingrédients:[{kind:'check',text:'1 pomme'}],Préparation:[{kind:'step',text:'Couper.'}],Cuisson:[],Notes:[]}
      }));
      return {...book,recipes,groups:[{id:'one',name:'Noël',ids:['recipe-0','missing']}],shortcuts:location.search.includes('shortcuts')};
    }
    """
    for width in [390, 1366]:
        page=browser.new_page(service_workers="block",viewport={'width':width,'height':844})
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.route('**/account.js*',lambda route:route.fulfill(body=fixture,content_type='text/javascript'))
        page.goto(root+'carnet/')
        expect(page.locator('.blank-book a')).to_be_visible()
        assert page.evaluate('''()=>{
            document.querySelector('[data-tab=groups]').click();
            return document.querySelector('#studio').inert && document.querySelector('#my-albums').getAnimations().length>0;
        }''')
        page.wait_for_selector('.tab-stage.sliding',state='detached')
        page.click('#create')
        page.locator('.action-sheet[open]').get_by_role('button',name='Une collection',exact=True).click()
        page.fill('.album-dialog input[required]','Noël')
        page.click('.album-dialog .book-cta')
        expect(page.locator('#my-albums strong')).to_have_text('Noël')
        expect(page.locator('[data-tab=groups]')).to_have_text('Collections · 1')
        page.click('[data-tab=book]')
        page.click('#book-settings')
        page.fill('.book-dialog input[name=title]','Mes bons plats')
        page.keyboard.press('Escape')
        page.locator('.pending-settings .book-secondary').click()
        expect(page.locator('#main h1').first).to_have_text('Cuisine du marché')
        page.click('#book-settings')
        page.fill('.book-dialog input[name=title]','Mon marché')
        page.locator('.book-option input').check()
        page.mouse.click(4,4)
        page.locator('.pending-settings .book-cta').click()
        expect(page.locator('#main h1').first).to_have_text('Mon marché')
        page.click('#book-visibility')
        page.click('#publish-book')
        expect(page.locator('#copy-book')).to_be_visible()
        expect(page.locator('.visit-book')).to_contain_text('Ton carnet est en ligne')
        expect(page.locator('.visit-book')).to_be_visible()
        expect(page.locator('#publish-book')).to_have_attribute('aria-checked','true')
        expect(page.locator('#send-book')).to_be_visible()
        page.click('#publish-book')
        expect(page.locator('#publish-book')).to_have_attribute('aria-checked','false')
        expect(page.locator('.visit-book')).to_be_hidden()
        page.click('#publish-book')
        expect(page.locator('#publish-book')).to_have_attribute('aria-checked','true')
        page.keyboard.press('Escape')
        expect(page.locator('#book-state')).to_contain_text('En ligne')
        page.goto(root+'carnet/?mixed')
        expect(page.locator('#records article')).to_have_count(3)
        expect(page.locator('.draft-tag')).to_have_text('Brouillon')
        expect(page.locator('.book-tabs button')).to_have_count(2)
        for size in [320,390,540,1366]:
            page.set_viewport_size({'width':size,'height':844})
            assert page.locator('.book-actions').evaluate('''n=>n.scrollWidth<=n.clientWidth && [...n.children].every(b=>b.scrollWidth<=b.clientWidth+1&&b.offsetTop===n.firstElementChild.offsetTop)'''),size
        page.set_viewport_size({'width':width,'height':844})
        page.click('#toggle-filters')
        page.select_option('#book-scope','created')
        page.select_option('#workflow','drafts')
        expect(page.locator('#records article')).to_have_count(1)
        expect(page.locator('#toggle-filters b')).to_have_text('2')
        page.click('#reset-filters')
        expect(page.locator('#records article')).to_have_count(3)
        page.click('#create')
        page.locator('.action-sheet[open]').get_by_role('button',name='Une collection',exact=True).click()
        expect(page.locator('.album-picker input')).to_have_count(3)
        expect(page.locator('.album-picker input[value=draft-1]')).to_be_visible()
        expect(page.locator('.collection-visibility [role=switch]')).to_be_disabled()
        page.keyboard.press('Escape')
        page.goto(root+'carnet/?tab=drafts')
        expect(page.locator('#workflow')).to_have_value('drafts')
        page.goto(root+'carnet/?writer')
        expect(page.locator('[data-op=toggle]')).to_have_count(0)
        page.locator('#records .more').first.click()
        page.click('.action-sheet[open] > button:has-text("Propos")')
        page.click('.confirmation .primary-button')
        expect(page.locator('#records')).to_contain_text('En attente de validation')
        page.locator('#records .more').first.click()
        page.click('.action-sheet[open] > button:has-text("Propos")')
        page.click('.confirmation .primary-button')
        expect(page.locator('#records')).not_to_contain_text('En attente de validation')
        page.locator('#records .more').first.click()
        expect(page.locator('.action-sheet[open]')).to_contain_text('Proposer au site')
        page.goto(root+'carnet/?admin')
        page.click('.review-list summary')
        page.click('[data-approve]')
        page.click('.confirmation .primary-button')
        expect(page.locator('#records')).to_contain_text('Publiée sur le site')
        page.goto(root+'carnet/?filled')
        page.click('[data-tab=groups]')
        page.click('#create')
        page.locator('.action-sheet[open]').get_by_role('button',name='Une collection',exact=True).click()
        page.fill('.album-dialog input[required]','Fêtes')
        page.fill('.album-dialog input[type=search]','tarte')
        page.check('.album-picker input')
        page.click('.album-dialog .book-cta')
        expect(page.locator('#records article')).to_have_count(1)
        page.click('[data-edit]')
        page.fill('.album-dialog input[required]','Desserts')
        page.check('.album-picker input[value=recipe-1]')
        page.click('.album-dialog .book-cta')
        expect(page.locator('#records article')).to_have_count(2)
        page.click('[data-tab=book]')
        recipe=page.locator('#records article').filter(has_text='Salade de riz')
        expect(recipe.locator('.membership,.prep-time')).to_have_count(0)
        page.locator('#records h3').first.evaluate("n=>n.textContent='Très long titre '.repeat(8)")
        covers=page.locator('.record-photo').evaluate_all("els=>els.map(e=>e.getBoundingClientRect().top)")
        page.click('[data-tab=groups]')
        page.click('#create')
        page.locator('.action-sheet[open]').get_by_role('button',name='Une collection',exact=True).click()
        page.fill('.album-dialog input[required]','Italie')
        page.click('.album-dialog .book-cta')
        page.click('[data-tab=book]')
        page.click('button[data-view=list]')
        expect(recipe.locator('.membership')).to_be_hidden()
        expect(recipe.locator('.prep-time')).to_be_visible()
        recipe.locator('.more').click()
        expect(page.locator('.action-sheet[open] .album-count')).to_have_text('1')
        page.locator('.action-sheet[open] button').filter(has_text='Gérer les collections').click()
        choices=page.locator('.action-sheet[open] .collection-choice')
        expect(choices).to_have_text(['Italie','Desserts'])
        expect(choices.last).to_have_attribute('aria-pressed','true')
        choices.last.click()
        choices.first.click()
        expect(choices.last).to_have_attribute('aria-pressed','false')
        expect(choices.first).to_have_attribute('aria-pressed','true')
        choices.last.click()
        expect(choices.last).to_be_enabled()
        page.keyboard.press('Escape')
        page.click('button[data-view=grid]')
        # Wait for the view transition before centering the action in the viewport.
        page.locator('#studio').evaluate("el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished))")
        recipe.locator('.more').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        assert recipe.locator('.more').evaluate("""el=>{
            const b=el.getBoundingClientRect();
            return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el;
        }""")
        recipe.locator('.more').click()
        expect(page.locator('.action-sheet[open] .album-count')).to_have_text('2')
        page.keyboard.press('Escape')
        page.click('#create')
        page.locator('.action-sheet[open]').get_by_role('button',name='Une recette',exact=True).click()
        expect(page.locator('#editor')).to_be_visible()
        expect(page.locator('#name')).to_be_focused()
        expect(page.locator('#stage')).to_have_value('incomplete')
        page.click('#recipe-assistant')
        expect(page.locator('.creator [data-file]')).to_have_count(2)
        with page.expect_file_chooser() as picker:
            page.click('[data-file=gallery]')
        assert picker.value.element.get_attribute('accept')=='image/*,.txt,.md,text/plain'
        page.keyboard.press('Escape')
        expect(page.locator('.creator')).to_have_count(0)
        page.fill('#name','Entremets test')
        for host in ['ingredient-rows','step-rows','heat-rows']:
            section=page.locator('#'+host)
            for name in ['Mousse','Ganache']:
                page.click('#'+host+' ~ .add-section')
                section.locator('.compose-heading textarea').last.fill(name)
                section.locator('.compose-line textarea').last.fill('Test '+name)
            section.locator('.add-here').first.click()
            expect(section.locator(':scope > div').first.locator('.compose-line')).to_have_count(2)
            section.locator(':scope > div').first.locator('.compose-line .remove').last.click()
            section.locator('.compose-heading .up').last.click()
            expect(section.locator('.compose-heading textarea').first).to_have_value('Ganache')
            section.locator('.compose-line .down').first.click()
            expect(section.locator(':scope > div').last.locator('.compose-line')).to_have_count(2)
            section.locator('.compose-line .up').first.click()
        page.click('#toggle-view')
        expect(page.locator('#preview h3').filter(has_text='Ganache')).to_have_count(3)
        page.click('#toggle-view')
        for size in [320,390,1366]:
            page.set_viewport_size({'width':size,'height':844})
            assert page.locator('#editor .sheet-inner').evaluate('e=>e.scrollWidth<=e.clientWidth'),size
            assert page.locator('#editor .editor-actions').evaluate('''e=>{
                const select=e.querySelector('select').getBoundingClientRect(),save=e.querySelector('.action').getBoundingClientRect(),row=e.querySelector('.editor-buttons').getBoundingClientRect();
                return e.scrollWidth<=e.clientWidth && select.bottom<=save.top && save.height>=44 && Math.abs(save.width-row.width)<1
            }'''),size
        page.click('#draft .action')
        expect(page.locator('#editor')).not_to_be_visible()
        page.locator('#records article').filter(has_text='Entremets test').locator('.more').click()
        page.click('.action-sheet[open] > button:has-text("Modifier")')
        for host in ['ingredient-rows','step-rows','heat-rows']:
            expect(page.locator('#'+host+' .compose-heading textarea').first).to_have_value('Ganache')
        page.click('#cancel')
        page.set_viewport_size({'width':width,'height':844})
        sample='Tarte test\nPour 4 personnes\nIngrédients\nPâte :\n100 g de farine\nPréparation\nPétrir\nCuisson\n20 min'
        for method in ['url','text','file','camera']:
            page.click('#create')
            page.locator('.action-sheet[open]').get_by_role('button',name='Une recette',exact=True).click()
            expect(page.locator('#editor')).to_be_visible()
            page.click('#recipe-assistant')
            if method in ['url','text']:
                page.fill('.creator textarea[name=paste]','https://example.org/tarte' if method=='url' else sample)
                page.click('.creator .book-cta')
            elif method=='file':
                page.set_input_files('.creator input[name=gallery]',{'name':'test.txt','mimeType':'text/plain','buffer':sample.encode()})
            else:
                page.set_input_files('.creator input[name=camera]','assets/app-192.png')
            expect(page.locator('.creator')).to_have_count(0)
            expect(page.locator('#mock')).to_be_visible()
            expect(page.locator('#stage')).to_have_value('incomplete')
            if method in ['text','file']:
                expect(page.locator('#servings')).to_have_value('4')
                expect(page.locator('#ingredients')).to_have_value('100 g de farine')
            page.click('#cancel')
        page.goto(root+'importer/')
        expect(page.locator('#editor')).to_be_visible()
        assert 'carnet/?new=1' in page.url
        print('Recipe sources, section moves, preview and reopen passed',width)
        assert abs(covers[0]-covers[1])<1,covers
        page.set_viewport_size({'width':width,'height':844})
        page.goto(root+'carnet/?book=demo')
        expect(page.locator('#home-title')).to_have_text('Cuisine du marché')
        expect(page.locator('#season-carousel')).to_have_count(0)
        expect(page.locator('.carnet-links')).to_be_hidden()
        page.click('.catalog-sections button:last-child')
        page.click('#albums .album')
        expect(page.locator('.recipe-card')).to_have_count(1)
        page.fill('#search','tarte')
        expect(page.locator('.recipe-card')).to_have_count(1)
        page.locator('.recipe-card').click()
        expect(page.locator('#recipe h1')).to_have_text('Tarte aux pommes')
        assert '?book=demo#recette/recipe-0' in page.url
        page.locator('.back-link').click()
        expect(page.locator('#search')).to_have_value('tarte')
        page.goto(root+'carnet/?book=shortcuts')
        expect(page.locator('.carnet-links')).to_be_visible()
        page.click('.surprise')
        expect(page.locator('#random-result[data-ready=true] a')).to_be_visible()
        page.click('#random-result[data-ready=true] a')
        expect(page.locator('#recipe h1')).to_be_visible()
        assert not errors,errors
        page.close()
        print('Notebook checks passed at',width)

