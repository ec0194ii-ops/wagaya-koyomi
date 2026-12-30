{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const WHO={p:'パパ',m:'ママ',b:'ふたり'};
// 出産準備リスト。中身（予定日・産院・品物の説明など）はここに書かず、ログインしたあとデータベース（note / type:"baby"）から読む。
let P=[],BAG={id:'bag',i:[]},S=[],Q=[],WK=[],JOY=[],SPECIAL=null;const FUN={id:'fun',i:[]};
const G0=[[24,660],[26,892],[28,1163],[30,1470],[32,1805],[34,2156],[36,2507],[38,2838],[40,3125]];
let f='',left=false,seg='sort',ck={},ex={},inf={},sh={},memo={},last=null;const pend=new Map(),q={},open=new Set(),openM=new Set();
const store={checks:()=>ck,extra:()=>ex,info:()=>inf,shop:()=>sh,memo:()=>memo};
const say=t=>$('st').textContent=t;
/* ---------- こよみと同じ保存先（koyomi-api） ---------- */
const API='https://psxhtyfllmhfkadzltxi.supabase.co/functions/v1/koyomi-api',LG=k=>{try{return localStorage.getItem(k)}catch{return null}},LP=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const token=LG('koyomi-token'),CK='koyomi-baby-cache',PK='koyomi-baby-pend',ver=new Map();
let loaded=false;try{for(const[k,v]of JSON.parse(LG(PK)||'[]'))pend.set(k,v)}catch{}
const keepPend=()=>LP(PK,JSON.stringify([...pend]));
async function api(action,data){
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,...data})}),j=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(j.error||'error'),{status:r.status,body:j});return j}
function save(col,id,v){ // v=null は削除
  if(v===null)delete store[col]()[id];else store[col]()[id]=v;
  const p=col+'/'+id;pend.set(p,v);keepPend();flush(p)}
function flush(p){q[p]=(q[p]||Promise.resolve()).then(async()=>{
  if(!pend.has(p))return;const v=pend.get(p),[col,key]=p.split('/'),id='baby-'+col+'-'+key;
  const send=n=>api('save',{id,kind:'note',version:n,payload:{type:'baby',col,key,v:v||{}},deleted:v===null&&n>0});
  try{let j;if(v===null&&!ver.has(id))j={};else try{j=await send(ver.get(id)||0)}catch(e){if(e.status!==409||!e.body?.record)throw e;j=await send(e.body.record.version)}   // 家族が先に変えていたら、その続きとして保存
    if(j.record)ver.set(id,j.record.version);if(pend.get(p)===v){pend.delete(p);keepPend()}say('保存しました。家族にも同じ内容が出ます。')}
  catch(e){if(e.status===401)return gate('ログインが切れました。こよみを開いて、もう一度ログインしてください。');say('まだ保存できていません。電波のよいところで自動で送り直します。')}})}
function take(items){
  const o={checks:{},extra:{},info:{},shop:{},memo:{},content:{}};ver.clear();
  for(const r of items){const y=r.payload;if(!y||y.type!=='baby'||r.owner||!o[y.col])continue;ver.set(r.id,r.version);o[y.col][y.key]=y.v||{}}
  for(const[p,v]of pend){const[c,k]=p.split('/');if(o[c])v===null?delete o[c][k]:o[c][k]=v}
  ck=o.checks;ex=o.extra;inf=o.info;sh=o.shop;memo=o.memo;return o.content}
function gate(t){$('gateT').textContent=t;$('gate').hidden=false;document.querySelector('main').hidden=$('tabs').hidden=true}
async function refresh(){
  const j=await api('snapshot'),items=j.items.filter(r=>r.kind==='note'&&r.payload?.type==='baby');
  LP(CK,JSON.stringify(items.map(({id,owner,version,payload})=>({id,owner,version,payload}))));show(items);[...pend.keys()].forEach(flush)}
function show(items){const c=take(items);if(!c.todo)return gate('出産準備リストの中身がまだありません。');
  if(!loaded){setup(c);loaded=true}draw()}
let tm;function saveU(col,id,v,msg){last=[col,id,store[col]()[id]?{...store[col]()[id]}:null];save(col,id,v);$('unt').textContent=msg;$('un').hidden=false;clearTimeout(tm);tm=setTimeout(()=>$('un').hidden=true,6000)}
const uid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const noEpi=()=>inf.epi?.v==='no',done=id=>!!ck[id]?.done;
const items=p=>[...p.i.filter(i=>!(i[5]&&noEpi())).map(([id,who,t,d,s])=>({id,who,t,d,s})),...Object.entries(ex).filter(([,e])=>e.ph===p.id).sort((a,b)=>(a[1].at||0)-(b[1].at||0)).map(([id,e])=>({id,who:e.who,t:e.t,x:1}))];
const goods=()=>[...S.map(([id,t,n,k,why,see,when,at])=>({id,t,n,k,why,see,when,at,s:sh[id]?.s||(k==='con'?'buy':'')})),...Object.entries(sh).filter(([,v])=>v.t).map(([id,v])=>({id,t:v.t,n:'',k:'x',why:'',see:[],when:0,at:'',s:v.s}))];

const add=id=>`<form class="add" data-p="${id}"><input id="t-${id}" aria-label="追加する項目" placeholder="項目を追加" maxlength="100"><select id="w-${id}" aria-label="担当"><option value="b">ふたり<option value="p">パパ<option value="m">ママ</select><button>追加</button></form>`;
function setup(c){
P=c.todo.P;BAG=c.bag||BAG;S=c.shop?.S||[];Q=c.ask?.Q||[];WK=c.fun?.WK||[];JOY=c.fun?.joy||[];SPECIAL=c.fun?.special;
INF.push(...Q.map(x=>[x[0],x[0]]));
const t0=new Date(),td0=`${t0.getFullYear()}-${String(t0.getMonth()+1).padStart(2,'0')}-${String(t0.getDate()).padStart(2,'0')}`,now=(P.find(p=>!p.open&&p.to>=td0)||P[0]).id;
$('phases').innerHTML=P.map(p=>`<details class="ph" ${p.id===now||p.open&&p.to>=td0?'open':''}><summary>${p.h}<span class="s" id="c-${p.id}"></span></summary><ul class="ls" id="l-${p.id}"></ul>${add(p.id)}</details>`).join('');
$('bagBox').innerHTML=`<ul class="ls" id="l-bag"></ul>${add('bag')}`;
$('funBox').innerHTML=`<ul class="ls" id="l-fun"></ul>${add('fun')}`;$('baby').innerHTML=BABY();
$('qs').innerHTML=Q.map(([id,t,d])=>`<div class="qa" id="r-${id}"><label for="${id}">${t}</label>${d?`<p class="s">${d}</p>`:''}<textarea id="${id}" rows="1" placeholder="答えをメモ"></textarea></div>`).join('');
const H=c.hosp||{},lis=x=>(x||[]).map(t=>`<li>${esc(t)}</li>`).join(''),mx=Math.max(...(H.fee||[[0,1]]).map(x=>+x[1]));
$('fee').innerHTML=(H.fee||[]).map(([n,v])=>{v=+v;const s=+H.sub||0;return`<div><span>${esc(n)}　約${v}万円</span><b>自己負担 約${v-s}万円</b><i style="width:${v/mx*100}%"><u style="width:${(v-s)/v*100}%"></u></i></div>`}).join('');
$('call').href='tel:'+String(H.tel||'').replace(/[^0-9+]/g,'');$('call').innerHTML=`${esc(H.name)}<span>${esc(H.tel)}</span>`;
$('callL').innerHTML=lis(H.call);$('good').innerHTML=lis(H.good);$('know').innerHTML=lis(H.know);
for(const[i,t]of[['epiT',H.epi],['feeN',H.feeNote],['bagN',H.bagNote],['askN',c.ask?.note],['shopIntro',c.shop?.intro],['srcN',c.src?.note]])$(i).textContent=t||'';
$('rules').innerHTML=(H.rules||[]).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
$('src').innerHTML=(c.src?.L||[]).filter(x=>/^https:\/\//.test(x[1])).map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('');


for(const[i,k]of INF)$(i).addEventListener('change',()=>{save('info',k,{v:$(i).value.trim()});dates()});
$('gate').hidden=true;document.querySelector('main').hidden=$('tabs').hidden=false;tab();
}
const note=d=>d.replace('{M}',()=>{const u=dueD();return u?`<b>${fd(u,-84)}〜${fd(u,-35)}ごろが目安。</b>`:''}).replace('{N}',()=>{const u=dueD();return u?`<b>予定日どおりなら${fd(u,6)}〜${fd(u,20)}ごろ。</b>`:''});
const dueD=()=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(inf.due?.v||'');return m&&new Date(+m[1],m[2]-1,+m[3])},fd=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);return`${x.getMonth()+1}月${x.getDate()}日`};
// コメント（買い物と入院バッグ）
const memoBox=id=>openM.has(id)?`<div class="memo"><textarea id="m_${esc(id)}" data-mt="${esc(id)}" aria-label="コメント" rows="2" maxlength="500" placeholder="色・メーカー・置き場所・誰にもらう、など">${esc(memo[id]?.v)}</textarea><button data-mc="${esc(id)}">保存</button></div>`:memo[id]?.v?`<button class="mt" data-m="${esc(id)}" aria-label="コメントを直す">${esc(memo[id].v)}</button>`:`<button class="mb" data-m="${esc(id)}">コメントを書く</button>`;
const typing=box=>{const e=document.activeElement;return!!e?.dataset?.mt&&$(box).contains(e)};
function rows(p){if(p.id==='bag'&&typing('l-bag'))return;const a=p.id!=='bag'&&p.id!=='fun',V=items(p).filter(i=>!a||(!f||i.who===f)&&!(left&&done(i.id)));
  $('l-'+p.id).innerHTML=V.map(i=>`<li class="${done(i.id)?'done':''}"><label><input type="checkbox" id="k_${esc(i.id)}" data-id="${esc(i.id)}" aria-label="${esc(i.t)}" ${done(i.id)?'checked':''}></label><div class="t">${i.d?`<details data-d="${i.id}" ${open.has(i.id)?'open':''}><summary><span class="n">${esc(i.t)}</span></summary><p>${note(i.d)}</p></details>`:`<span class="n">${esc(i.t)}</span>`}${p.id==='bag'?memoBox(i.id):''}</div><div>${i.x?`<button class="del" data-x="${esc(i.id)}">消す</button>`:`<div class="who">${WHO[i.who]}</div>`}</div></li>`).join('')||'<li class="s" style="display:block;padding:12px 0">ここに出す項目はありません</li>'}
const REC={use:['use','家のを使う'],check:['','よく見て決める'],buy:['buy','買う'],no:['skip','いらない'],rent:['rent','借りる']};
const CANRENT=['crib','bouncer','stroller','bath','pump','carseat'];
function shop(){
  const G=goods(),U=G.filter(g=>!g.s),B=G.filter(g=>g.s==='buy'||g.s==='rent'),K=G.filter(g=>['use','got','rented','skip'].includes(g.s));
  for(const[k,t]of[['sort','仕分け '+U.length],['buy','買う・借りる '+B.length],['ok','そろった '+K.length]]){const b=document.querySelector(`[data-g=${k}]`);b.textContent=t;b.setAttribute('aria-pressed',seg===k)}
  $('n-buy').textContent=U.length?`仕分け${U.length}`:B.length?`買う${B.length}`:'そろった';
  if(typing('shop')||document.activeElement?.id==='newbuy'&&seg==='buy')return;
  const v=$('newbuy')?.value||'';
  const back=g=>`<button class="del" data-s="${esc(g.id)}" data-v="">戻す</button>`;
  $('shop').innerHTML=seg==='sort'?(U.length?U.map(g=>`<div class="card"><div class="hd"><span class="pic big">${ICON(g.id)}</span><div><h3>${g.t}</h3><p class="q">${g.n}</p></div></div><p class="rec"><b>おすすめ：${REC[g.k][1]}</b>　${g.why}</p>${g.see.length?`<ul>${g.see.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${memoBox(g.id)}<div class="three ${CANRENT.includes(g.id)?'four':''}">${[['use','家のを使う'],['buy','買う'],...(CANRENT.includes(g.id)?[['rent','借りる']]:[]),['skip','いらない']].map(([s,t])=>`<button data-s="${g.id}" data-v="${s}" class="${REC[g.k][0]===s?'r':''}">${t}</button>`).join('')}</div></div>`).join(''):'<p style="padding:20px 0">仕分けはすべて終わりました。次は「買う」へ。</p>')
  :seg==='buy'?`<div class="row2"><button id="copy">リストをコピー</button></div>`+[['レンタルを予約する',9],['2月中に買う',0],['産院に聞いてから買う',1],['産後でも間に合う',2]].map(([t,w])=>{const L=B.filter(g=>g.s==='rent'?w===9:g.when===w).sort((a,b)=>a.at<b.at?-1:1);return L.length?`<h3 class="grp">${t}</h3><ul class="ls">${L.map(g=>`<li class="im"><label><input type="checkbox" id="g_${esc(g.id)}" data-got="${esc(g.id)}" aria-label="${esc(g.t)}${g.s==='rent'?'を予約した':'を買った'}"></label><span class="pic sm">${ICON(g.id)}</span><div class="t"><span class="n">${esc(g.t)}</span>${g.n||g.at?`<div class="s">${g.n}${g.at&&g.s!=='rent'?'・'+g.at:''}</div>`:''}${g.why&&g.k==='con'?`<div class="s">${g.why}</div>`:''}${memoBox(g.id)}</div><div>${g.k==='x'?`<button class="del" data-rm="${esc(g.id)}">消す</button>`:g.k==='con'?`<button class="del" data-s="${g.id}" data-v="skip">いらない</button>`:back(g)}</div></li>`).join('')}</ul>`:''}).join('')+`<form class="add" id="addbuy" style="grid-template-columns:minmax(0,1fr) auto"><input id="newbuy" aria-label="買う物を追加" placeholder="買う物を追加" maxlength="80"><button>追加</button></form>`
  :K.length?[['use','家のを使う'],['got','買った'],['rented','レンタルを予約した'],['skip','いらない']].map(([s,t])=>{const L=K.filter(g=>g.s===s);return L.length?`<h3 class="grp">${t}（${L.length}）</h3><ul class="ls">${L.map(g=>`<li class="io"><span class="pic sm">${ICON(g.id)}</span><div class="t">${esc(g.t)}${memoBox(g.id)}</div><div><button class="del" data-s="${esc(g.id)}" data-v="${s==='rented'?'rent':s==='got'||g.k==='con'||g.k==='x'?'buy':''}">戻す</button></div></li>`).join('')}</ul>`:''}).join(''):'<p style="padding:20px 0">仕分けや買い物が終わった物が、ここに入ります。</p>';
  if($('newbuy'))$('newbuy').value=v;
}
const INF=[['due','due'],['born','born'],['i-night','night'],['i-taxi','taxi'],['i-yuzu','yuzu']];
function draw(){
  const a=document.activeElement?.id;let n=0,m=0;const nx=[];
  for(const p of P){const I=items(p),d=I.filter(i=>done(i.id)).length;n+=d;m+=I.length;$('c-'+p.id).textContent=d+'/'+I.length;I.forEach(i=>i.s&&!done(i.id)&&nx.push(i));rows(p)}
  rows(BAG);rows(FUN);shop();
  $('n-todo').textContent=`あと${m-n}`;const bi=items(BAG);$('n-hosp').textContent=`バッグ${bi.filter(i=>done(i.id)).length}/${bi.length}`;
  $('nx').innerHTML=nx.slice(0,3).map(i=>`<li><b>${WHO[i.who]}</b>　${esc(i.t)}</li>`).join('')||'<li>急ぎの項目はすべて終わりました</li>';
  document.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f));$('left').setAttribute('aria-pressed',left);
  const e=inf.epi?.v||'';document.querySelectorAll('[data-e]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.e===e));
  $('epiBox').hidden=e==='no';$('epiMsg').textContent=e==='yes'?'「やること」に、入院日を伝える準備も入っています。':'下の「健診で聞くこと」の答えがそろってから決めれば大丈夫です。';
  Q.forEach(x=>$('r-'+x[0]).hidden=!!x[3]&&noEpi());
  if(/^[kg]_/.test(a||''))$(a)?.focus({preventScroll:true});
  for(const[i,k]of INF)if(document.activeElement!==$(i))$(i).value=inf[k]?.v||'';
  dates();
}
function dates(){
  const pd=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');return m&&new Date(+m[1],m[2]-1,+m[3])},due=pd(inf.due?.v),born=pd(inf.born?.v),t=new Date(),td=new Date(t.getFullYear(),t.getMonth(),t.getDate());
  const gap=(x,y)=>Math.round((x-y)/864e5),plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),F=d=>`${d.getMonth()+1}月${d.getDate()}日`,S=d=>`${d.getMonth()+1}/${d.getDate()}`;
  const n=due?gap(due,td):0;
  if(born){$('cd').innerHTML=`生まれて<b>${Math.max(1,gap(td,born)+1)}</b>日目`;$('cd2').textContent='はじめまして！'}
  else if(!due){$('cd').textContent='予定日を入れてください';$('cd2').textContent=''}
  else{$('cd').innerHTML=n>0?`会えるまで あと<b>${n}</b>日`:n===0?'<b>今日</b>が予定日':`予定日から<b>${-n}</b>日`;$('cd2').textContent=due?`予定日 ${F(due)}（${'日月火水木金土'[due.getDay()]}）`:'予定日を入れると、正確な日数が出ます'}
  $('dates').innerHTML=due?[['RSワクチンの対象',F(plus(due,-84))+'〜'+F(plus(due,-22))],['妊婦のための支援給付（2回目）',F(plus(due,-56))+'から'],['いつ生まれてもおかしくない37週',F(plus(due,-21))+'から'],['パパの法律上の育休',F(due)+'から']].map(r=>`<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join(''):'';
  // 楽しみ
  let sc=.72;const W=Math.ceil(n/7);
  $('n-fun').textContent=born?'おめでとう':due&&n>0?`あと${W}週`:'';
  if(born)$('now').innerHTML='<b>ようこそ、わが家へ</b>';
  else if(!due)$('now').innerHTML='上の「予定日と、時期の目安」に予定日を入れると、週数と大きさの目安が出ます。';
  else{const g=280-n,w=Math.floor(g/7),x=Math.min(40,Math.max(24,g/7)),k=Math.min(G0.length-2,Math.floor((x-24)/2)),kg=G0[k][1]+(G0[k+1][1]-G0[k][1])*(x-G0[k][0])/2,q=Math.round(kg/50)*50;
    sc=.6+.4*kg/3125;
    $('now').innerHTML=`<b>${w}週${g%7}日</b><p>平均で約${q.toLocaleString()}g。${q<1400?'1Lの牛乳パック':q<1900?'1.5Lのペットボトル':q<2400?'2Lのペットボトル':q<2900?'2Lと500mlのペットボトルを合わせた':'3kgのお米'}くらいの重さです。</p><i><u style="width:${Math.min(100,g/2.8)}%"></u></i><p>${w<32?'外の音や声が聞こえている頃。みんなで話しかけるチャンスです。':w<37?'ふっくらしてきて、会ったときの顔に近づいています。':'いつ会えてもおかしくない頃です。'}</p>${SPECIAL&&inf.due.v===SPECIAL.date?`<p>${esc(SPECIAL.t)}</p>`:''}<p class="s">大きさには個人差があります。健診の結果を優先してください。</p>`}
  $('bb').style.transform=`scale(${born?1:sc})`;
  $('wk').innerHTML=WK.map((s,i)=>[i+1,s]).reverse().map(([k,s])=>{const id='fun'+k,cur=!born&&due&&W===k;return`<li class="${cur?'now':''} ${done(id)?'done':''}"><label><input type="checkbox" id="k_${id}" data-id="${id}" aria-label="${s}" ${done(id)?'checked':''}></label><label for="k_${id}"><span class="s">${cur?'今週':due?S(plus(due,-7*k))+'の週':`あと${k}週`}</span><br><span class="n">${s}</span></label></li>`}).join('');
  const b=born||due;
  $('joy').innerHTML=JOY.map(([o,l,t])=>[b&&o!==''?F(plus(b,+o))+(+o>6?'ごろ':''):l,t]).map(r=>`<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('');
}
const T=['todo','buy','hosp','fun'];
function tab(){const h=location.hash.slice(1),t=T.includes(h)?h:'todo';T.forEach(x=>{$(x).hidden=x!==t;$('tab-'+x).setAttribute('aria-selected',x===t)})}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){location.hash=b.dataset.tab;tab();scrollTo(0,0)}};
addEventListener('hashchange',tab);
const M=document.querySelector('main');
M.addEventListener('change',e=>{const d=e.target.dataset;
  if(d.mt){const v=e.target.value.trim();if(v!==(memo[d.mt]?.v||''))save('memo',d.mt,v?{v}:null)}
  else if(d.id){save('checks',d.id,{done:e.target.checked});draw()}
  else if(d.got){saveU('shop',d.got,{...sh[d.got],s:sh[d.got]?.s==='rent'?'rented':'got'},'「そろった」に移しました');draw()}});
M.addEventListener('toggle',e=>{const i=e.target.dataset?.d;if(i)e.target.open?open.add(i):open.delete(i)},true);
M.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='addbuy'){const t=$('newbuy').value.trim();if(!t)return;save('shop',uid(),{s:'buy',t});$('newbuy').value='';$('newbuy').blur();draw();return}
  const p=e.target.dataset.p,t=$('t-'+p).value.trim();if(!t)return;save('extra',uid(),{t,who:$('w-'+p).value,ph:p,at:Date.now()});$('t-'+p).value='';draw()});
M.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,ac=document.activeElement;if(ac?.dataset?.mt)ac.blur();
  if(d.m){openM.add(d.m);draw();$('m_'+d.m)?.focus();return}
  if(d.mc){openM.delete(d.mc);draw();return}
  if(d.g){seg=d.g;shop()}
  else if(d.s){const c=sh[d.s];saveU('shop',d.s,d.v?{...c,s:d.v}:null,{use:'「家のを使う」にしました',buy:'「買う」に入れました',skip:'「いらない」にしました',rent:'「買う・借りる」に入れました'}[d.v]||'仕分けに戻しました');draw()}
  else if(d.rm){saveU('shop',d.rm,null,'消しました');draw()}
  else if(d.x){saveU('extra',d.x,null,'消しました');draw()}
  else if('e'in d){save('info','epi',{v:d.e});draw()}
  else if(b.id==='left'){left=!left;draw()}else if('f'in d){f=d.f;draw()}
  else if(b.id==='copy'){const t=goods().filter(g=>g.s==='buy'||g.s==='rent').map(g=>'・'+(g.s==='rent'?'【レンタル】':'')+g.t+(g.n?`（${g.n}）`:'')+(memo[g.id]?.v?' … '+memo[g.id].v:'')).join('\n');(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>b.textContent='コピーしました',()=>b.textContent='コピーできませんでした')}
});
$('undo').onclick=()=>{if(last)save(...last);last=null;$('un').hidden=true;draw()};

if(!token)gate('家族だけのページです。先にこよみでログインしてください。');
else{
  try{const c=JSON.parse(LG(CK)||'null');if(c)show(c)}catch{}
  const go=()=>refresh().catch(e=>e.status===401?gate('ログインが切れました。こよみを開いて、もう一度ログインしてください。'):loaded?say('電波が弱いので、前に開いたときの内容を出しています。'):gate('読み込めませんでした。電波のよいところで開き直してください。'));
  window.__babyRefresh=refresh;
  go();setInterval(()=>document.visibilityState==='visible'&&go(),30000);
  document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'&&go());
}
}
