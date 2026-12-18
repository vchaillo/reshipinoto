const vm=require('vm'),fs=require('fs'),assert=require('assert');
const element=()=>({value:'',style:{},dataset:{},append(){},classList:{toggle(){},add(){},contains(){return false}},setAttribute(){},removeAttribute(){}});
let nodes={},get=id=>nodes[id]??={...element(),parentElement:element()};
let context={signal:new AbortController().signal,setupPrinting(){},escape,location:{hash:''},window:{matchMedia:()=>({matches:false}),addEventListener(){}},document:{createElement:element,documentElement:element(),getElementById:get,addEventListener(){}},fetch:async()=>({json:()=>[]})};
vm.runInNewContext(fs.readFileSync('data/produce.js','utf8').replaceAll('export ','')+fs.readFileSync('assets/js/seasons.js','utf8').split('function mount(signal,navigate) {')[1].trim().slice(0,-1).replace(/^import .*$/gm,'').replace(/^const recipes = import[\s\S]*?catch\(\(\)=>null\);/m,'const recipes=Promise.resolve(null);'),context)
for(let i=1;i<=12;i++){
 context.location.hash='#'+i;context.draw()
 assert(get('lists').innerHTML.includes('button'))
 console.log(get('title').textContent,get('lists').innerHTML.match(/data-food/g).length)
}
context.location.hash='#annee';context.draw()
assert.equal(get('lists').innerHTML.match(/data-food/g).length,72)
for(let [id,values] of [['total',[30,12,8]],['grams',[30]],['meal',['a','b','c']]]){
 nodes={}
 vm.runInNewContext(fs.readFileSync('assets/js/learn.js','utf8').split('function mount(signal,navigate) {')[1].trim().slice(0,-1),{document:{createElement:element,documentElement:element(),getElementById:k=>['total','grams','meal'].includes(k)&&k!==id?null:get(k),querySelectorAll:()=>values.map(value=>({value,previousElementSibling:{},addEventListener(){}}))}})
 console.log(get(id).textContent)
 if(id==='grams')assert(get('labelRows').innerHTML.includes('135 kcal'))
}
