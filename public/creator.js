// Creator caption block + Web Share Target text extraction. Pure, tested.
export function captionBlock({title,rows,link,lang}){
  const lines=rows.filter(r=>r.title).map(r=>
    `${r.title} ${r.sets}x${r.repMax?r.reps+'-'+r.repMax:r.reps}`);
  const head=title&&title!=='My routine'?title:(lang==='es'?'Mi rutina':'My routine');
  const cta=lang==='es'
    ?'Guárdala en tu Hevy con tus pesos, en dos toques:'
    :'Save it to your Hevy with your weights, in two taps:';
  return [head,'',...lines,'',cta,link].join('\n');
}
export function sharedTextFromParams(params){
  const text=(params.get('text')||'').trim();
  const title=(params.get('title')||'').trim();
  const url=(params.get('url')||'').trim();
  // Instagram/Android share often puts the caption in text and the post
  // URL separately; the URL alone is not a routine.
  if(text)return title&&!text.includes(title)?title+'\n'+text:text;
  return '';
}
