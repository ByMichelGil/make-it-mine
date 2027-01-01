// Creator share state, caption blocks and Web Share Target text extraction.
// Pure and tested; index.html wires these into the UI.
//
// Share format v2 (fragment "#r2=<payload>"):
//   payload = "2." + base64url(UTF-8 JSON) + "." + fnv1a32hex(JSON)
//   JSON    = {v:2, title, rows:[{t,s,r,rm,n,st,ps,ss,cf}]}
// Rows carry exercise title and structure only — never weights, raw pasted
// text, confidence, alternatives or any other private field. The checksum
// makes a truncated or altered link detectable instead of silently loading
// a shortened routine. Legacy "#r=" links (base64url of raw routine text)
// still decode via decodeLegacyShare, but they have no checksum, so
// truncation there can only be caught when it breaks the encoding itself.

const numOrNull=v=>(typeof v==='number'&&Number.isFinite(v))?v:null;
const strOrNull=v=>(typeof v==='string'&&v.trim())?v.trim():null;

// A note is meant to travel ("per side", "slow tempo"), a load is not:
// strip weight tokens a creator may have typed into a note.
function cleanNote(note){
  const n=strOrNull(note);
  if(!n)return null;
  const cleaned=n.replace(/\d+(?:[.,]\d+)?\s*(?:kg|lbs?)\b/gi,'').replace(/\s{2,}/g,' ').trim();
  return cleaned||null;
}

function cleanStructure(st){
  if(!st||typeof st!=='object')return null;
  if(st.type==='amrap')return{type:'amrap'};
  if(st.type==='timed'&&numOrNull(st.seconds)!=null)return{type:'timed',seconds:st.seconds};
  if(st.type==='pyramid'&&Array.isArray(st.reps)){
    const reps=st.reps.filter(r=>numOrNull(r)!=null);
    if(reps.length)return{type:'pyramid',reps};
  }
  if(st.type==='dropset'&&Array.isArray(st.drops)){
    const drops=st.drops.filter(r=>numOrNull(r)!=null);
    if(drops.length)return{type:'dropset',drops};
  }
  const meters=numOrNull(st.distanceMeters)??numOrNull(st.meters);
  if(st.type==='distance'&&meters!=null)
    return{type:'distance',distanceMeters:meters};
  return null;
}

function serialiseRow(row){
  return{
    // Unrecognised rows keep the name the creator typed so the follower
    // sees it flagged for checking instead of it vanishing from the link.
    t:strOrNull(row?.title)||strOrNull(row?.raw),
    s:numOrNull(row?.sets),
    r:numOrNull(row?.reps),
    rm:numOrNull(row?.repMax),
    n:cleanNote(row?.note),
    st:cleanStructure(row?.structure),
    ps:!!row?.perSide,
    ss:strOrNull(row?.superset),
    cf:strOrNull(row?.closestFrom),
  };
}

function deserialiseRow(row){
  return{
    title:strOrNull(row?.t),
    sets:numOrNull(row?.s),
    reps:numOrNull(row?.r),
    repMax:numOrNull(row?.rm),
    note:strOrNull(row?.n),
    structure:cleanStructure(row?.st),
    perSide:!!row?.ps,
    superset:strOrNull(row?.ss),
    closestFrom:strOrNull(row?.cf),
  };
}

// FNV-1a 32-bit over the UTF-8 bytes, as 8 lowercase hex chars.
export function shareChecksum(text){
  let hash=0x811c9dc5;
  for(const byte of new TextEncoder().encode(text)){
    hash^=byte;
    hash=Math.imul(hash,0x01000193)>>>0;
  }
  return hash.toString(16).padStart(8,'0');
}

function base64UrlEncode(text){
  const bytes=new TextEncoder().encode(text);
  let binary='';
  for(let i=0;i<bytes.length;i+=0x8000){
    binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  }
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

// Returns the decoded UTF-8 string, or null when the payload is not valid
// base64url / not valid UTF-8. Standard base64 (+, /, padding) is accepted
// too, matching what older links and some messengers produce.
function base64UrlDecode(payload){
  if(!/^[A-Za-z0-9\-_+/]+={0,2}$/.test(payload))return null;
  const normalised=payload.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'');
  if(normalised.length%4===1)return null;
  try{
    const binary=atob(normalised+'='.repeat((4-normalised.length%4)%4));
    const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  }catch{
    return null;
  }
}

// Defensive cleanup for payloads that were URL-encoded or wrapped with
// whitespace by a messenger. Never throws.
function cleanPayload(payload,prefix){
  let p=typeof payload==='string'?payload.trim():'';
  if(p.startsWith('#'))p=p.slice(1);
  if(prefix&&p.startsWith(prefix))p=p.slice(prefix.length);
  p=p.replace(/\s+/g,'');
  if(p.includes('%')){
    try{p=decodeURIComponent(p);}catch{/* keep as-is; decode will reject it */}
  }
  return p;
}

// encodeShareState({title, rows}) -> payload string for "#r2=" + payload.
// Rows are the edited preview rows; only the fields above are serialised.
export function encodeShareState({title,rows}={}){
  const state={
    v:2,
    title:strOrNull(title),
    rows:(Array.isArray(rows)?rows:[]).map(serialiseRow),
  };
  const json=JSON.stringify(state);
  return `2.${base64UrlEncode(json)}.${shareChecksum(json)}`;
}

// decodeShare(payload) ->
//   {ok:true, title, rows, text:null, legacy:false}
//   {ok:false, reason:'empty'|'corrupt'|'truncated'}
// 'truncated' means the payload is structurally incomplete (missing/short
// checksum, cut-off body) — the classic messenger/bio-field cut. A complete
// payload whose checksum or schema does not match is 'corrupt'.
export function decodeShare(payload){
  const p=cleanPayload(payload,'r2=');
  if(!p)return{ok:false,reason:'empty'};
  const parts=p.split('.');
  if(parts.length<3||parts[0]!=='2'||!parts[1]){
    // A v2-looking prefix with pieces missing was almost certainly cut;
    // anything else was never a v2 payload.
    return{ok:false,reason:parts[0]==='2'?'truncated':'corrupt'};
  }
  const [,body,checksum]=parts;
  if(parts.length>3||!/^[0-9a-f]*$/i.test(checksum))return{ok:false,reason:'corrupt'};
  if(checksum.length<8)return{ok:false,reason:'truncated'};
  if(checksum.length>8)return{ok:false,reason:'corrupt'};
  if(body.length%4===1)return{ok:false,reason:'truncated'};
  const json=base64UrlDecode(body);
  if(json==null)return{ok:false,reason:'corrupt'};
  if(shareChecksum(json)!==checksum.toLowerCase()){
    // Body still parses as JSON but does not match its checksum: altered,
    // not cut. Unparseable body with a full checksum: also corrupt.
    return{ok:false,reason:'corrupt'};
  }
  let state;
  try{state=JSON.parse(json);}catch{return{ok:false,reason:'corrupt'};}
  if(!state||state.v!==2||!Array.isArray(state.rows))return{ok:false,reason:'corrupt'};
  return{
    ok:true,
    title:strOrNull(state.title),
    rows:state.rows.map(deserialiseRow),
    text:null,
    legacy:false,
  };
}

// decodeLegacyShare(textPayload) -> same result shape for old "#r=" links:
//   {ok:true, title:null, rows:null, text, legacy:true}
//   {ok:false, reason:'empty'|'corrupt'|'truncated'}
// No checksum exists in the old format: a cleanly cut link decodes to a
// shorter routine and cannot be detected here. 'truncated' is returned only
// when the cut breaks the base64 length itself.
export function decodeLegacyShare(textPayload){
  const p=cleanPayload(textPayload,'r=');
  if(!p)return{ok:false,reason:'empty'};
  if(!/^[A-Za-z0-9\-_+/]+={0,2}$/.test(p))return{ok:false,reason:'corrupt'};
  if(p.replace(/=+$/,'').length%4===1)return{ok:false,reason:'truncated'};
  const text=base64UrlDecode(p);
  if(text==null)return{ok:false,reason:'corrupt'};
  if(!text.trim())return{ok:false,reason:'empty'};
  // Control characters (other than tab/newline/carriage return) mean the
  // payload was not routine text to begin with.
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))return{ok:false,reason:'corrupt'};
  return{ok:true,title:null,rows:null,text,legacy:true};
}

const isEs=lang=>lang==='es';

function captionHead(title,lang){
  const head=strOrNull(title);
  if(!head||head==='My routine'||head==='Mi rutina')return isEs(lang)?'Mi rutina':'My routine';
  return head;
}

function rowLine(row,lang){
  const es=isEs(lang);
  const sets=numOrNull(row.sets),reps=numOrNull(row.reps),repMax=numOrNull(row.repMax);
  const st=cleanStructure(row.structure);
  let dose='';
  if(st?.type==='timed'){
    const secs=`${st.seconds}${es?' seg':'s'}`;
    dose=sets!=null?`${sets}x${secs}`:secs;
  }else if(st?.type==='amrap'){
    dose=sets!=null?`${sets}xAMRAP`:'AMRAP';
  }else if(st?.type==='pyramid'){
    dose=st.reps.join('-');
  }else if(sets!=null&&reps!=null){
    dose=`${sets}x${repMax!=null?`${reps}-${repMax}`:reps}`;
  }else if(reps!=null){
    dose=`${reps} reps`;
  }else if(sets!=null){
    dose=es?`${sets} series`:`${sets} sets`;
  }
  const markers=[];
  if(row.perSide)markers.push(es?'por lado':'per side');
  if(row.superset)markers.push(es?`superserie ${row.superset}`:`superset ${row.superset}`);
  if(row.closestFrom){
    markers.push(es?`equivalente más cercano a “${row.closestFrom}”`
                   :`closest match for “${row.closestFrom}”`);
  }else if(typeof row.confidence==='number'&&row.confidence<0.85){
    markers.push(es?'revisa esta coincidencia':'check this match');
  }
  return [row.title,dose,...markers].filter(Boolean).join(' ');
}

function captionLines(rows,lang){
  const es=isEs(lang);
  const list=Array.isArray(rows)?rows:[];
  // Unrecognised rows keep their name in the caption: caption must
  // equal the routine, especially for rows a follower must check.
  const lines=list.map(r=>r?.title?rowLine(r,lang)
    :[String(r?.raw||'').trim()||(es?'Ejercicio por revisar':'Exercise to check'),
      es?'revisa esta coincidencia':'check this match'].join(' — '));
  return lines;
}

// captionBlock({title, rows, link, lang}) -> caption text ending with the
// raw link. Right for DMs and YouTube descriptions, where links are
// tappable. For an Instagram post/Reel caption use captionForBio instead:
// caption links are not tappable there.
export function captionBlock({title,rows,link,lang}={}){
  const cta=isEs(lang)
    ?'Guárdala en tu Hevy con tus pesos:'
    :'Save it to your Hevy with your weights:';
  const parts=[captionHead(title,lang),'',...captionLines(rows,lang),'',cta];
  if(strOrNull(link))parts.push(link.trim());
  return parts.join('\n');
}

// captionForBio({title, rows, lang}) -> caption text with a link-in-bio CTA
// and NO raw URL, for Instagram post/Reel captions (not tappable there).
// Pair it with linkOnly(link) pasted into the bio Links field.
export function captionForBio({title,rows,lang}={}){
  const cta=isEs(lang)
    ?'Guárdala en tu Hevy con tus pesos: enlace en la bio.'
    :'Save it to your Hevy with your weights — link in bio.';
  return [captionHead(title,lang),'',...captionLines(rows,lang),'',cta].join('\n');
}

// linkOnly(link) -> just the URL, for fields that accept a URL only
// (Instagram bio Links, story link sticker). Accepts a string or {link}.
export function linkOnly(link){
  const value=typeof link==='string'?link:link?.link;
  return typeof value==='string'?value.trim():'';
}

// Destination guidance for the integrator to display next to the copy
// buttons. Instagram post/Reel captions and comments are not tappable, and
// the bio Links field / story link sticker accept a URL only — the full
// caption block only works where links are tappable (DM, YouTube).
export const CREATOR_SHARE_GUIDANCE={
  en:{
    caption:'Instagram post and Reel captions are not tappable. Paste the caption text in your post and put the link itself in your bio.',
    bio:'Bio: paste only the link (Edit profile → Links). One routine per link slot; replace it when you post the next one.',
    story:'Story: add a link sticker and paste only the link. It lasts 24 hours, or save the story to a Highlight to keep it.',
    dm:'DM: paste the full caption + link block — links are tappable in messages.',
    youtube:'YouTube: paste the full caption + link block in the description — links are tappable there.',
    captionCopied:'Caption copied for your post. Put the link itself in your bio or a story sticker — Instagram captions are not tappable.',
    linkCopied:'Link copied. Paste it into your bio Links or a story link sticker — those fields take a URL only.',
    blockCopied:'Caption + link copied. This block works in DMs and YouTube descriptions, where links are tappable.',
  },
  es:{
    caption:'Los enlaces en descripciones de publicaciones y reels de Instagram no se pueden tocar. Pega el texto de la descripción en tu publicación y pon el enlace en tu bio.',
    bio:'Bio: pega solo el enlace (Editar perfil → Enlaces). Una rutina por enlace; reemplázalo cuando publiques la siguiente.',
    story:'Historia: agrega un sticker de enlace y pega solo el enlace. Dura 24 horas, o guarda la historia en una destacada para conservarlo.',
    dm:'Mensaje directo: pega el bloque completo de descripción + enlace; en los mensajes los enlaces sí se pueden tocar.',
    youtube:'YouTube: pega el bloque completo de descripción + enlace en la descripción; ahí los enlaces sí se pueden tocar.',
    captionCopied:'Descripción copiada para tu publicación. Pon el enlace en tu bio o en un sticker de historia: en las descripciones de Instagram no se puede tocar.',
    linkCopied:'Enlace copiado. Pégalo en los enlaces de tu bio o en un sticker de historia: esos campos aceptan solo la URL.',
    blockCopied:'Descripción + enlace copiados. Este bloque funciona en mensajes directos y descripciones de YouTube, donde los enlaces se pueden tocar.',
  },
};

// shareGuidance(lang) -> the guidance strings object for 'es' or 'en'.
export function shareGuidance(lang){
  return CREATOR_SHARE_GUIDANCE[isEs(lang)?'es':'en'];
}

const URL_ONLY_LINE=/^https?:\/\/\S+$/i;

// sharedTextResultFromParams(params) ->
//   {text, reason:null|'empty'|'title-only'|'title-url-only'|'url-only'}
// reason is set when there is no routine text to load, so the UI can say
// why nothing happened instead of silently showing an empty box.
export function sharedTextResultFromParams(params){
  const rawText=(params.get('text')||'').trim();
  const title=(params.get('title')||'').trim();
  const url=(params.get('url')||'').trim();
  // Instagram/Android share often puts the caption in text and the post
  // URL separately; the URL alone is not a routine. A URL-only line inside
  // the text is dropped the same way when real routine text remains.
  const text=rawText.split('\n').filter(line=>!URL_ONLY_LINE.test(line.trim())).join('\n').trim();
  if(text)return{text:title&&!text.includes(title)?title+'\n'+text:text,reason:null};
  if(rawText)return{text:'',reason:'url-only'};
  if(title&&url)return{text:'',reason:'title-url-only'};
  if(title)return{text:'',reason:'title-only'};
  if(url)return{text:'',reason:'url-only'};
  return{text:'',reason:'empty'};
}

// sharedTextFromParams(params) -> routine text, or '' when the share carried
// no routine (see sharedTextResultFromParams for the reason).
export function sharedTextFromParams(params){
  return sharedTextResultFromParams(params).text;
}
