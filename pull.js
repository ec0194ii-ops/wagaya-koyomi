/* 下に引っぱって更新。柚子のキャラが顔を出し、離すとその場で転がって、終わるとにっこり跳ねる。
   使う側は window.__pull = { move:"動かす要素のセレクタ", run:()=>Promise, off:()=>bool(いまは引っぱれない) } を用意する。 */
(function(){
  "use strict";
  const C=window.__pull; if(!C||!("ontouchstart" in window||navigator.maxTouchPoints)) return;
  const GO=72, MAX=120, calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const st=document.createElement("style");
  st.textContent=`html{overscroll-behavior-y:contain}
.ptr{position:fixed;left:0;right:0;top:0;z-index:30;height:0;display:flex;flex-direction:column;align-items:center;pointer-events:none;opacity:0}
.ptr svg{width:54px;height:54px;overflow:visible;display:block}
.ptr p{margin:2px 0 0;font:600 13px/1.4 -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;color:inherit;white-space:nowrap}
.ptr .body{transform-origin:32px 36px}.ptr .ha{display:none}.ptr.ok .ha{display:block}.ptr.ok .ne{display:none}
.ptr.go .body{animation:ptrR .8s linear infinite}.ptr.go .sh{animation:ptrS .4s ease-in-out infinite alternate}.ptr.ok .body{animation:ptrJ .5s ease-out 1}
.ptr .hb{opacity:0}.ptr.ok .hb{animation:ptrH .8s ease-out 1}
@keyframes ptrR{to{transform:rotate(360deg)}}@keyframes ptrS{to{transform:scaleX(.8)}}.ptr .sh{transform-origin:32px 61px}
@keyframes ptrJ{0%{transform:scale(1.12,.85)}45%{transform:translateY(-9px) scale(.95,1.08)}100%{transform:none}}
@keyframes ptrH{0%{opacity:0;transform:translateY(6px)}35%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@media (prefers-reduced-motion:reduce){.ptr *{animation:none!important}}`;
  document.head.append(st);
  const box=document.createElement("div"); box.className="ptr"; box.setAttribute("role","status");
  box.innerHTML=`<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#4b3a1c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"><ellipse class="sh" cx="32" cy="61" rx="15" ry="2.500" fill="#000" opacity=".13" stroke="none"/><g class="body"><path d="M32 14q7-1 11 2 9 4 11 13 2 8-2 16-4 9-13 11-7 2-14 0-9-2-13-11-4-8-2-16 2-9 11-13 4-3 11-2z" fill="#f9cf3f"/><path d="M32 15q-1-5 1-9"/><path d="M33 9q7-7 14-2-5 8-14 2z" fill="#8fb573"/><path d="M17 25q2-4 6-6M45 49l.1 0M49 44l.1 0M20 49l.1 0"/><g class="ne"><path d="M22 36q2.500 2.500 5 0M37 36q2.500 2.500 5 0"/><path d="M30 42q2 1.500 4 0"/></g><g class="ha"><path d="M22 37q2.500-4 5 0M37 37q2.500-4 5 0"/><path d="M27 41q5 7 10 0z" fill="#e8786f"/></g><g stroke="none" fill="#f2a08f"><ellipse cx="20" cy="42" rx="3" ry="2"/><ellipse cx="44" cy="42" rx="3" ry="2"/></g></g><g class="hb" stroke="none" fill="#e8786f"><path d="M58 18q-5-4-3-6 2-1 3 1 1-2 3-1 2 2-3 6z"/><path d="M6 24q-4-3-2.500-5 1.500-1 2.500 1 1-2 2.500-1Q10 21 6 24z"/></g></svg><p></p>`;
  document.body.append(box);
  const body=box.querySelector(".body"), tx=box.querySelector("p"), nodes=()=>document.querySelectorAll(C.move);
  let y0=0,x0=0,d=0,on=false,dir=0,busy=false;
  const inScroller=t=>{ for(let e=t;e&&e!==document.body;e=e.parentElement){ const o=getComputedStyle(e).overflowY; if((o==="auto"||o==="scroll")&&e.scrollHeight>e.clientHeight+1) return true; } return false; };
  function put(v,ease){ const t=ease?"transform .28s cubic-bezier(.3,1.300,.5,1)":""; 
    nodes().forEach(n=>{ n.style.transition=t; n.style.transform=v?`translateY(${v}px)`:""; });
    box.style.transition=ease?"transform .28s ease,opacity .2s":""; box.style.opacity=Math.min(1,v/40); box.style.transform=`translateY(calc(env(safe-area-inset-top) + ${v-78}px))`; }
  function clear(){ put(0,true); setTimeout(()=>{ if(!on&&!busy){ box.className="ptr"; body.style.transform=""; nodes().forEach(n=>{ n.style.transition=""; }); } },300); }
  document.addEventListener("touchstart",e=>{ on=false; if(busy||e.touches.length!==1||window.scrollY>0||(C.off&&C.off())) return;
    if(e.target.closest("input,textarea,select,[contenteditable]")||inScroller(e.target)) return;
    on=true; dir=0; d=0; y0=e.touches[0].clientY; x0=e.touches[0].clientX; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(!on) return; const dy=e.touches[0].clientY-y0, dx=e.touches[0].clientX-x0;
    if(!dir){ if(Math.abs(dx)<6&&Math.abs(dy)<6) return; dir=dy>0&&dy>Math.abs(dx)*1.2&&window.scrollY<=0?1:2; if(dir===1) y0+=6; }
    if(dir!==1||e.touches.length!==1){ if(d){ d=0; clear(); } on=false; return; }
    if(e.cancelable) e.preventDefault();
    d=Math.max(0,MAX*(1-Math.exp(-(e.touches[0].clientY-y0)/130))); tx.textContent=d>=GO?"はなすと更新":"ひっぱって更新";
    if(!calm) body.style.transform=`rotate(${(d-GO)*2.2}deg)`; put(d); },{passive:false});
  async function end(e){ if(!on) return; on=false; if(!d) return; if(d<GO||e.type==="touchcancel"){ d=0; clear(); return; }
    d=0; busy=true; body.style.transform=""; box.className="ptr go"; tx.textContent="ころころ…"; put(84,true);
    let ok=true; const t=Date.now(); try{ await Promise.race([C.run(),new Promise((_,n)=>setTimeout(n,12000,new Error("slow")))]); }catch(err){ ok=false; }
    await new Promise(r=>setTimeout(r,Math.max(0,800-(Date.now()-t))));
    box.className=ok?"ptr ok":"ptr"; tx.textContent=ok?"さいしんになったよ":"つながらなかったよ。もう一度ためしてね"; setTimeout(()=>{ busy=false; clear(); },ok?850:1600); }
  document.addEventListener("touchend",end,{passive:true}); document.addEventListener("touchcancel",end,{passive:true});
})();
