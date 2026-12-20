// Vector plates share a 200 × 120 drawing surface, with dashed guides for cuts.
const gold='#edbd71',cream='#ffedc5',red='#d77c59',green='#96b892',steel='#b1cfcd',dark='#8f4834',white='#fffaf1';
const path=(d,c='none')=>`<path d="${d}" fill="${c}"/>`;
const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const tile=(n,dx,dy,shape)=>Array.from({length:n},(_,i)=>`<g transform="translate(${dx*i} ${dy*i})">${shape}</g>`).join('');
const guide=d=>`<path d="${d}" fill="none" stroke="#b14630" stroke-width="3" stroke-dasharray="5 5"/>`;
const arrow=d=>`<path d="${d}" stroke="#b14630" stroke-width="3" fill="none"/>`;
const bowl=path('M39 58Q48 106 100 106T161 58Z',steel)+oval(100,58,61,13,cream);
const pot=path('M49 54H25v8h24m102 0h24v-8h-24',dark)+path('M46 45v42q0 17 54 17t54-17V45',steel)+oval(100,45,54,11,cream);
const pan=path('M136 67l48-33q10-2 6 8l-50 37',dark)+path('M20 68Q30 100 84 100t64-32',steel)+oval(84,68,64,16,cream);
const puff=tile(3,25,0,path('M73 40c-14-10 13-14 0-25'));
const bird=oval(100,61,44,47,gold)+path('M64 39Q27 12 52 62l14-4M136 39q37-27 12 23l-14-4',red)+path('M60 66Q43 73 58 89L41 99l5 8 23-10Q98 88 60 66M140 66q17 7 2 23l17 10-5 8-23-10q-29-9 9-31',red);
const fish=path('M19 60Q62 0 146 50L178 31L171 61L178 90L146 69Q62 118 19 60Z',steel)+oval(40,52,4,4,dark)+path('M52 39Q67 60 50 80M82 42l20-4M92 48l19-3');
const filet=path('M30 33Q66 14 166 62L176 83Q79 105 27 81Z','#f69773')+tile(4,20,3,path('M45 44l12 15-10 16'));
const ring=path('M38 43v49h124V43',steel);
const crust=ring+path('M42 42v45h116V42h-10v36H52V42Z',gold);
const disk=oval(100,73,71,26,gold);
const roller=path('M21 43h158v8H21Z',dark)+path('M48 30h104v34H48Z',cream)+oval(48,47,5,17,gold);
const whisk=path('M103 61L146 11l7 6-43 50Z',dark)+path('M114 57C30 83 92 114 114 57Q59 99 114 57');
const leaves=path('M42 81Q24 22 161 24Q150 96 42 81Z',green)+path('M27 95L138 37M79 67l1-20M95 60l21 8');
const grain=tile(7,12,0,oval(58,57,4,2,white));
const drops=tile(5,16,0,oval(67,35,3,3,white));
const blocks=tile(3,34,0,path('M47 48l15-6 14 6v16l-14 7-15-6Z M47 48l15 7 14-7M62 55v16',gold));
const milk=path('M51 12h44L84 41H51ZM84 41Q99 49 103 63Q104 44 91 35',white);
const beans=tile(4,24,0,oval(62,68,10,9,dark));
const art={
 onion:path('M100 15C85 35 48 32 48 71Q48 103 100 103T152 71C152 32 115 35 100 15Z',cream)+path('M100 23Q44 68 90 101M100 23q56 45 10 78')+guide('M100 8v101'),
 slice:path('M43 69h109v24H43Z',gold)+path('M29 36h48V22q44 0 96 39H77V45H29Z',steel)+arrow('M112 68v17m-6-6 6 6 6-6'),
 rings:tile(5,22,0,path('M27 82q0-80 50-25Q36 35 34 85Z',cream)),
 parallel:path('M39 90Q32 21 100 21T161 90Z',gold)+tile(6,17,0,guide('M57 44v52')),
 dice:blocks+tile(2,34,0,path('M64 80l15-6 14 6v16l-14 7-15-6Z M64 80l15 7 14-7M79 87v16',red))+arrow('M56 19h87m-7-6 7 6-7 6'),
 carrot:path('M41 38Q13 61 39 85L166 65Q180 56 41 38Z',red)+path('M32 54L12 31M32 57L9 54M68 43v12m33-7v9')+guide('M53 25v70M111 30v59'),
 slabs:tile(3,0,-18,path('M43 87l35-13h81l-35 13v8H43Z M43 87h81',gold)),
 sticks:tile(6,5,11,path('M32 40l98-21 8 5-99 22Z',red)),
 cross:oval(100,61,47,44,red)+path('M83 47l34 30m0-30L83 77',cream),
 citrus:oval(100,61,48,46,gold)+guide('M52 30h96M52 92h96'),
 peel:oval(96,60,44,42,gold)+path('M101 18Q174 23 144 77l21 12Q180 13 101 18Z',red)+arrow('M55 20Q25 54 47 87l-12-3m12 3 2-12'),
 segments:tile(3,39,0,path('M24 37Q65 128 94 58Z',gold)),
 leaf:leaves,roll:path('M43 39h112v45H43Z',green)+oval(43,61,19,23,cream)+path('M44 62q0 13 9 2Q58 47 43 47T33 73')+guide('M128 25v72M140 25v72'),
 bird,leg:bird+guide('M51 64q40-4 35 34M149 64q-40-4-35 34')+arrow('M49 75H17l7-7m-7 7 7 7'),
 breast:bird+guide('M95 19v70M105 19v70')+arrow('M112 52l21-10-9-3m9 3-4 9'),
 fish:fish+guide('M57 26q18 33-2 68'),spine:fish+guide('M64 34Q93 26 147 47')+arrow('M78 20Q113 17 143 33l-4-9m4 9-9 3'),
 fillet:filet,bones:filet+path('M68 9l21 48 7-49M76 9l13 39 2-40',steel)+arrow('M108 43V13l-6 7m6-7 6 7'),
 skin:path('M18 82h164v8H18Z',steel)+path('M63 81q8-46 105-49v49Z',red)+path('M20 67l65 13H20Z',white)+arrow('M67 101H19l8-6m-8 6 8 6'),
 flour:bowl+path('M48 60Q108-7 152 60Z',white),egg:bowl+oval(100,55,18,11,gold),
 crumb:bowl+grain+tile(2,0,7,tile(6,14,0,oval(65,49,3,3,gold))),
 butter:pan+path('M67 43l29-5 13 10v19l-29 5-13-10ZM67 43l13 10 29-5M80 53v19',gold),
 cold:bowl+tile(3,31,0,path('M60 38l20-4 4 22-20 4Z',steel)),
 steam:pot+puff,lid:pot+path('M40 43Q100-19 160 43Z',steel)+oval(100,13,13,6,dark),
 simmer:pot+oval(80,46,5,4,white)+oval(125,40,4,4,white),
 boil:pot+drops+tile(3,22,0,oval(76,20,5,5,white)),
 drain:path('M41 35H13v7h31q50 79 112 0h33v-7Z',steel)+tile(5,15,0,oval(70,50,2,2,white))+tile(3,23,0,oval(77,88,2,5,steel)),
 whisk:bowl+whisk,sear:pan+oval(85,65,41,12,dark)+tile(4,15,0,path('M57 68l9-10')),
 pour:bowl+milk,rice:bowl+tile(3,0,-6,grain),
 roast:path('M30 37h140l19 58H11Z',steel)+beans+path('M58 31h82'),
 pan,pot,skim:pot+oval(112,38,27,6,white)+path('M135 37l44-26'),
 tie:path('M29 47l141-11v40L29 85Z',green)+path('M59 44v39m6-39v39m64-44v39m6-39v39M64 45q-26-41-6-20l6 20q26-36 13-15Z'),
 brown:pan+oval(83,68,51,11,dark),coat:oval(77,67,43,29,gold)+path('M109 45l58-33 6 9-55 38',steel)+path('M75 41v52h6V41Z',steel),
 oil:bowl+path('M132 13l-24 23 10 8 31-20Z',gold)+oval(105,50,3,6,gold),
 brush:crust+path('M58 76l7-28 25-18 12 12-29 24Z',cream)+path('M79 37l35-28 9 8-34 31Z',dark)+arrow('M82 69h49l-6-6m6 6-6 6'),
 dust:crust+drops+tile(4,17,0,oval(74,54,2,2,white)),
 pin:disk+roller+arrow('M101 70v29l-7-6m7 6 7-6'),
 drape:ring+path('M18 53Q100 86 180 53L165 34H33Z',gold)+roller,
 corner:crust+arrow('M86 29L59 70l12-3m-12 3-1-12M114 29l27 41-12-3m12 3 1-12'),
 trim:crust+guide('M18 40h164')+path('M122 28l63-15v15Z',steel),
 weights:crust+beans+tile(3,24,0,oval(74,49,10,9,gold)),
 ball:oval(100,62,54,41,cream)+path('M65 53q6-15 25-19'),
 press:disk+path('M33 31h134v15H33Z',steel)+tile(3,41,0,arrow('M59 10v15l-5-5m5 5 5-5')),
 fold:path('M27 25h146v70H27Z',cream)+guide('M76 25v70m48-70v70')+arrow('M40 60Q68 8 94 59l-11-4m11 4 1-11M161 67q-20 41-50 0l11 2m-11-2 1 11'),
 turn:disk+arrow('M44 51C36 5 165 6 158 54l-9-10m9 10 7-11'),
 pipe:path('M74 13l61 20-40 48Z',cream)+path('M89 70l17 5-13 12Z',steel)+oval(92,96,23,7,gold),
 stretch:path('M50 29Q99 45 150 29L164 85Q101 71 36 85Z',cream)+arrow('M49 56H14l8-6m-8 6 8 6M151 56h35l-8-6m8 6-8 6'),
 peak:bowl+path('M51 55Q94 46 92 12Q117 48 151 55',white),
 lift:bowl+arrow('M92 26C68 109 173 68 135 28l-1 12m1-12 12 2'),
 flat:pan+oval(86,61,52,16,gold)+tile(4,18,0,oval(58,60,3,2,dark)),
 pleat:path('M22 84Q100-41 178 84Q100 102 22 84Z',cream)+tile(5,19,0,path('M56 48l12 20-2-26',gold))
};
// Keep the food recognisable across consecutive gestures.
const board=path('M22 30H178Q188 30 188 40V89Q188 99 178 99H22Q12 99 12 89V40Q12 30 22 30Z','#efd9b7');
const knife=path('M92 44L148 9Q157 5 160 16L103 51Z',dark)+path('M92 44L30 83Q58 92 110 61Z',steel);
const butterPat=path('M59 54L115 37L140 49V71L84 88L59 75ZM59 54L84 66L140 49M84 66V88',gold);
const greens=tile(5,3,7,path('M45 46Q79 55 146 37Q153 37 148 43Q92 61 45 52Z',green));
const roast=path('M32 63C41 29 90 25 153 46L169 68Q145 103 41 83Z',dark)+path('M39 64Q74 37 151 52Q178 63 148 77Q93 92 39 75Z','#eaa389');
const stripes=tile(4,0,6,path('M55 60Q110 47 142 58'));
const chocolate=tile(3,27,0,path('M57 53l16-9 10 5v12l-16 9-10-5ZM57 53l10 5 16-9M67 58v12','#8d5741'));
const spatula=path('M103 61L145 12Q151 7 155 18L114 66Z',cream)+path('M85 65L103 40L125 56L109 77Q77 90 85 65Z',red);
const swirl=path('M58 60C72 49 146 49 140 60S70 68 84 59Q96 54 113 59');
const panOfRice=pan+tile(3,0,6,tile(8,11,0,oval(45,61,4,2,white)));
const tomato=oval(98,43,23,21,red)+path('M90 28l16 10m-15 0 15-10');
const mold=path('M32 48L42 86Q100 111 158 86L168 48Z',steel)+oval(100,48,68,19,white)+oval(100,50,59,13,cream);
const dough=path('M33 51Q100 85 167 51L160 79Q100 108 40 79Z',gold)+oval(100,50,67,20,gold)+oval(100,52,56,13,cream);
const starch=tile(4,20,0,oval(68,46,3,2,white));
const sheet=path('M60 26L118 15L138 60L81 72Z','#d4e5e3')+path('M72 24L92 69M92 21L112 65M110 18L130 61M67 41L124 30M74 56L131 45');
const steamBowl=pot+path('M34 33Q100 116 166 33Z',white)+oval(100,33,66,13,cream);
Object.assign(art,{
  slice:board+path('M43 80Q43 30 88 30T133 80Z',cream)+tile(4,10,0,path('M69 80Q64 53 89 31'))+knife,
  rings:tile(5,23,0,path('M18 77C18 12 90 12 90 77Q55 13 24 82Z',cream)),
  herbs:tile(4,31,2,path('M26 73Q20 20 57 39T52 78Q26 74 40 51T69 70L82 81L76 87L63 79Q46 51 46 66Q66 76 64 51Q39 23 34 71Z',green)),
  chickenCuts:board+tile(5,19,2,path('M40 77Q28 65 67 36Q82 32 77 48L51 83Z M40 77Q41 58 76 39',cream))+path('M139 60Q132 35 154 40Q172 47 156 66L170 82L161 87Z',gold),
  checkFish:filet+arrow('M52 24H134l-8-7m8 7-8 7M52 24l8-7m-8 7 8 7'),
  skin:board+path('M22 80H172L159 87H22Z',steel)+path('M55 78Q96 26 167 47L172 78Z','#f69773')+path('M24 69L132 75L102 80H24Z',white)+arrow('M67 94H22l6-5m-6 5 6 5'),
  beef:board+roast+stripes,against:board+roast+stripes+tile(4,23,0,guide('M74 39L55 87')),
  meatSlices:board+tile(5,22,1,path('M33 72Q24 62 62 37Q88 34 68 60L47 82Z M39 72L68 42','#e39a84')),
  greenPot:pot+greens,greenCold:bowl+greens+oval(54,56,7,6,white)+oval(123,46,7,6,white),
  tomatoHot:pot+tomato+puff,tomatoCold:bowl+tomato+tile(2,80,0,path('M49 40l16-3 3 19-16 3Z',steel)),
  omelette:pan+path('M38 61Q48 42 125 55Q139 65 119 73Q61 81 38 61Z',gold)+path('M53 59Q93 69 121 60'),
  pat:oval(100,75,76,23,white)+butterPat,
  brush:mold+path('M76 53L121 10Q128 6 132 16L90 64Z',dark)+path('M63 51L80 34L100 52L80 68ZM71 55l10-10m-3 16 11-11',gold),
  dust:mold+starch+tile(4,19,0,oval(78,55,2,2,white))+arrow('M42 34Q96-6 152 33l-4-10m4 10-11 2'),
  corner:dough+arrow('M79 12L49 48l1-12m-1 12 12-3M121 12l30 36-1-12m1 12-12-3'),
  trim:dough+path('M85 31L155 11L112 32Z',steel)+path('M155 11L184 5L188 12L156 20Z',dark),
  weights:dough+path('M38 33L73 41L100 27L131 39L163 31L149 57Q100 76 49 55Z',white)+tile(2,4,11,tile(6,15,0,oval(59,42,7,6,dark))),
  chocolate:board+chocolate+tile(3,19,0,path('M60 80l10-9 6 10Z',dark)),
  ganache:bowl+oval(100,58,56,11,dark)+path('M59 59Q79 50 120 56Q95 56 94 61',cream)+spatula,
  melting:steamBowl+'<g transform="translate(0 -23)">'+chocolate+'</g>',
  bath:steamBowl+path('M57 85Q80 80 101 85T144 85'),
  soak:bowl+sheet,wring:path('M49 35Q82 17 96 37T152 28L148 56Q122 73 100 52T54 63Z',steel)+path('M61 49Q77 28 96 46T143 45')+tile(3,23,0,oval(76,80,3,6,steel)),
  separated:tile(2,88,0,path('M15 49Q54 130 97 49Z',steel)+oval(56,49,41,12,white))+oval(56,46,19,13,gold),
  yolk:bowl+path('M61 28Q100 65 139 28L179 22L178 15L132 21Z',steel)+oval(100,25,23,13,gold)+path('M95 43V58M104 42V54'),
  rinse:bowl+tile(3,0,5,grain)+arrow('M66 31C44 6 147 6 129 32l-2-9m2 9 10-3'),
  pilaf:panOfRice,water:pot+grain,stir:bowl+swirl+spatula,
  caramel:pan+oval(84,67,55,13,'#cb7436')+path('M46 66Q62 59 92 60'),
  sugar:pan+path('M37 67Q79 30 130 67Q90 82 37 67Z',white)+starch,
  ribbon:bowl+path('M74 46Q82 38 98 51T129 48L136 60Q122 71 97 59Q85 51 74 61Z',white)+spatula,
  poach:pot+oval(97,42,30,12,white)+oval(97,41,13,8,gold),
  poached:path('M94 61L175 14L181 21L110 70Z',steel)+oval(79,66,54,18,steel)+oval(79,58,39,16,white)+tile(4,18,0,oval(52,88,2,4,steel))
});
art.noodles=pot+tile(7,6,0,path('M73 47Q66 26 94 13',cream))+path('M73 15L162 7M76 22L163 13');
art.nest=oval(100,84,78,15,cream)+path('M39 54Q40 30 100 32Q159 30 161 54L154 81Q100 104 46 81Z',white)+oval(100,51,60,21,white)+oval(100,53,43,12,cream)+path('M50 62L55 79M68 71L71 85M138 70L133 84M153 62L148 78');
export function plate(key){
  if(!art[key])throw Error('Missing plate: '+key);
  return `<svg aria-hidden="true" viewBox="0 0 200 120" class="gesture" stroke="#50342a" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse cx="100" cy="102" rx="70" ry="7" stroke="none" fill="#72351d15"/>${art[key]}</svg>`;
}
