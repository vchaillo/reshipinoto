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
    export function writeRecipe(){}
    export async function saveGroup(book,item,remove){book.groups=[...(remove?[]:[item]),...(book.groups||[]).filter(g=>g.id!==item.id)]}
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
        page.click('[data-tab=groups]')
        page.click('[data-add]')
        page.fill('.album-dialog input[required]','Noël')
        page.click('.album-dialog .book-cta')
        expect(page.locator('#my-albums strong')).to_have_text('Noël')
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
        page.click('#book-share')
        page.click('#publish-book')
        expect(page.locator('#copy-book')).to_be_visible()
        expect(page.locator('#send-book')).to_be_visible()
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
        page.click('#new-group')
        expect(page.locator('.album-picker input')).to_have_count(2)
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
        page.click('[data-add]')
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
        expect(recipe.locator('.membership')).to_have_text('Desserts')
        page.locator('#records h3').first.evaluate("n=>n.textContent='Très long titre '.repeat(8)")
        covers=page.locator('.record-photo').evaluate_all("els=>els.map(e=>e.getBoundingClientRect().top)")
        page.click('[data-tab=groups]')
        page.click('[data-add]')
        page.fill('.album-dialog input[required]','Italie')
        page.click('.album-dialog .book-cta')
        page.click('[data-tab=book]')
        page.click('button[data-view=list]')
        expect(recipe.locator('.membership')).to_be_hidden()
        recipe.locator('.more').click()
        page.get_by_text('Ajouter à une collection',exact=True).click()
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
        expect(recipe.locator('.membership')).to_have_text('Desserts · Italie')
        page.click('#create')
        for size in [320,390,1366]:
            page.set_viewport_size({'width':size,'height':844})
            assert page.locator('#editor .sheet-inner').evaluate('e=>e.scrollWidth<=e.clientWidth'),size
            assert page.locator('#editor .editor-actions').evaluate('''e=>{
                const boxes=[...e.querySelectorAll('button,select')].map(n=>n.getBoundingClientRect())
                return e.scrollWidth<=e.clientWidth && boxes.every(b=>Math.abs(b.y-boxes[0].y)<4)
            }'''),size
        page.click('#cancel')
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
        expect(page.locator('#recipe h1')).to_be_visible()
        assert not errors,errors
        page.close()
        print('Notebook checks passed at',width)
