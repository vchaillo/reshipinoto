// Slightly bowed strokes and an uneven baseline echo the notebook lettering.
const strokes = {
  search:'M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM15 15l5 5',
  sparkles:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2M5 2v4M3 4h4M20 18v4M18 20h4',
  image:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8h.1',
  camera:'M3 6h5l2-3h4l2 3h5v15H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  'admin/':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'apprendre/':'M2 9l10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v8',
  'monde/':'M21 12a9 9 0 11-18 0 9 9 0 0118 0M3 12h18M12 3C6 9 7 16 12 21C17 16 18 9 12 3Z',
  printer:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 10.5h1M9 17h6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  copy:'M8 8h12v13H8zM15 5V3H4v13h1',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12ZM17 3v6m-3-3h6',
  dice:'M3 7Q3 5 5 5l12-2q2 0 2 2l2 12q0 2-2 2L7 21q-2 0-2-2ZM8 9h.4m6.8-1h.4M12 12h.4M9 16h.4m6.6-1h.4',
  sort:'M6 4v16m-4-4 4 4 4-5M11 5l10-1m-9 6 8-.5m-6 6h5',
  sliders:'M3 6l4-.2m4-.2 10-.6M3 12l11-.5m4 0 3-.2M3 19l5-.2m4-.2 9-.6M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m7 5.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  clock:'M12 3C0 3 0 21 12 21S24 3 12 3Zm0 4v6l4 2',
  coin:'M12 3C0 3 0 21 12 21S24 3 12 3Zm4 5c-7-4-9 10 0 8M7 11h7m-7 2.5h6',
  carrot:'M3 21c-1-1 4-13 8-14 3-1 7 3 6 6-1 4-13 9-14 8ZM8 10l3 3m-5 1 2 2M15 8c-2-3 0-5 2-6l1 4 4-1q0 4-6 5',
  sprig:'M5 18C-1 5 15 7 21 2c1 16-6 21-16 16ZM3 22l12-12',
  season:'M12 22v-6m0 3-7 1 1-3-5-5 3-1-1-4 5 2-1-6 3 2 2-4 2 4 3-2-1 6 5-2-1 4 3 1-5 5 1 3-7-1Zm0-3V9m0 7-5-4m5 4 5-4',
  language:'M5 22V3m0 1c6-5 9 5 15 0v11c-6 5-9-5-15 0',
  bug:'M7 10h10v6a5 5 0 0 1-10 0Zm1 0V8a4 4 0 0 1 8 0v2M9 5 7 2m8 3 2-3M7 12 3 9m4 6H2m5 3-4 3m14-9 4-3m-4 6h5m-5 3 4 3m-9-8v7',
  login:'M14 3h6v18h-6M3 12h12m-5-5 5 5-5 5',
  logout:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  leaf:'M5 18C-1 6 14 7 20 3c1 10-3 19-12 16M3 22 15 10',

  './':'M2 12q10 1 20-.5-1 8-10 8T2 12m6 9h8M9 10Q8 7 20 2M13 10l9-5M4 9Q2 8 5 5',
  'carnet/':'M5 4Q13 2 20 3l-.5 17Q12 19 5 21Z M8 4l-.5 16M3 8h3m-3 5h3m-3 4h3M11 9l6-1m-6 4 4-.5',
  'menu/':'M3 6Q11 4 21 5l-.5 15Q12 19 3 21Z M7 3v4m9-4v4M3 10l17-1M7 14h1m4 0h1m4-1h.5M7 17h1m4 0h1',
  'panier/':'M2 10q8 1 20-1l-3 11-14 1Z M6 10l5-7m7 6-4-6M8 14l.5 3m4-3v3m4-4-.5 3',
  'profil/':'M7 8c0-7 10-7 10-.5S7 14 7 8Zm-4 13c1-10 16-11 18-1q-8 1-15 .5M8 6q4 1 6-2',
  'importer/':'M12 2q-1 7 0 13M7 11l5 5 5-6M3 15l1 6 16-1 1-6',
  'techniques/':'M5 14C0 13 1 5 7 6Q12-2 17 6C23 5 24 13 19 14V21H5ZM5 17H19M10 14L9 10M14 14L15 10',
  'dictionnaire/':'M12 6Q7 3 2 5l1 14q5-2 9 1 4-3 9-2l1-14q-6-1-10 2v14M5 9l4 1m-4 3 4 1m6-5 4-1m-4 5 3-1',
  'nutrition/':'M12 3C5 3 5 21 12 21S19 3 12 3ZM4 8C1 14 17 23 20 16S7 1 4 8ZM4 16C7 23 23 14 20 8S1 10 4 16ZM12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  share:'M12 15q-.5-6 0-13M7 7l5-5 5 5M7 10l-4 1 1 10 16-1 .5-10H17',
  save:'M5 4q6-2 14-1l-.5 18-7-5-7 5Z',
  more:'M4 11a1.2 1.2 0 1 0 .1 0M12 10a1.3 1.3 0 1 0 .1 0M20 11a1.2 1.2 0 1 0 .1 0',
  refresh:'M20 9Q18 2 11 3C4 3 1 11 5 17q5 7 12 2l3-4M20 3l.5 6-6-.5',
  close:'M5 6q7 5 14 13M6 19Q13 10 19 5',
  hat:'M6 15C0 15 0 6 7 6q5-8 10 0c7-1 7 9 1 9v6H6Zm0 2 12-1M9 14l-1-3m7 3 1-3',
  list:'M9 6l12-1M9 12l11-.5M9 18h12M3 6h1M3 12h1M3 18h1',
  grid:'M3 4l7-1v7H3Zm11 0 7-1v7h-7ZM3 14h7v7H3Zm11 0 7-1v7l-7 1Z',
  back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',done:'M4 13l5 5L20 6'
};

export function icon(name,filled=false){
  if(name==='saisons/')name='season';
  return `<svg width="23" height="23" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`;
}

