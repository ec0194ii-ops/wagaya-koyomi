/* 下に引っぱって更新。引っぱるほど輪が伸び、離すと回って、終わると消える。
   使う側は window.__pull = { move:"動かす要素のセレクタ", run:()=>Promise, off:()=>bool(いまは引っぱれない) } を用意する。 */
(function(){
  "use strict";
  const C=window.__pull; if(!C||!("ontouchstart" in window||navigator.maxTouchPoints)) return;
  const GO=52, MAX=96;
  const st=document.createElement("style");
  st.textContent=`html{overscroll-behavior-y:contain}
.ptr{position:fixed;left:0;right:0;top:0;z-index:30;height:0;display:grid;justify-items:center;pointer-events:none;opacity:0;color:inherit}
.ptr svg{width:26px;height:26px;display:block;opacity:.6}.ptr.go svg{animation:ptrR .8s linear infinite}
.ptr p{margin:4px 0 0;font:500 13px/1.4 -apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;white-space:nowrap}
@keyframes ptrR{to{transform:rotate(360deg)}}`;
  document.head.append(st);
  const box=document.createElement("div"); box.className="ptr"; box.setAttribute("role","status");
  box.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 12 12)"/></svg><p></p>`;
  document.body.append(box);
  const ring=box.querySelector("circle"), arc=n=>ring.setAttribute("stroke-dasharray",n+" 100"), tx=box.querySelector("p"), nodes=()=>document.querySelectorAll(C.move);
  let y0=0,x0=0,d=0,on=false,dir=0,busy=false;
  const inScroller=t=>{ for(let e=t;e&&e!==document.body;e=e.parentElement){ const o=getComputedStyle(e).overflowY; if((o==="auto"||o==="scroll")&&e.scrollHeight>e.clientHeight+1) return true; } return false; };
  function put(v,ease){ const t=ease?"transform .28s cubic-bezier(.3,1.300,.5,1)":""; 
    nodes().forEach(n=>{ n.style.transition=t; n.style.transform=v?`translateY(${v}px)`:""; });
    box.style.transition=ease?"transform .28s ease,opacity .2s":""; box.style.opacity=Math.min(1,v/40); box.style.transform=`translateY(calc(env(safe-area-inset-top) + ${v-40}px))`; }
  function clear(){ put(0,true); setTimeout(()=>{ if(!on&&!busy){ box.className="ptr"; tx.textContent=""; nodes().forEach(n=>{ n.style.transition=""; }); } },300); }
  document.addEventListener("touchstart",e=>{ on=false; if(busy||e.touches.length!==1||window.scrollY>0||(C.off&&C.off())) return;
    if(e.target.closest("input,textarea,select,[contenteditable],.sgrab")||inScroller(e.target)) return;
    on=true; dir=0; d=0; y0=e.touches[0].clientY; x0=e.touches[0].clientX; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(!on) return; const dy=e.touches[0].clientY-y0, dx=e.touches[0].clientX-x0;
    if(!dir){ if(Math.abs(dx)<6&&Math.abs(dy)<6) return; dir=dy>0&&dy>Math.abs(dx)*1.2&&window.scrollY<=0?1:2; if(dir===1) y0+=6; }
    if(dir!==1||e.touches.length!==1){ if(d){ d=0; clear(); } on=false; return; }
    if(e.cancelable) e.preventDefault();
    d=Math.max(0,MAX*(1-Math.exp(-(e.touches[0].clientY-y0)/130))); arc(Math.min(100,d/GO*100)); put(d); },{passive:false});
  async function end(e){ if(!on) return; on=false; if(!d) return; if(d<GO||e.type==="touchcancel"){ d=0; clear(); return; }
    d=0; busy=true; box.className="ptr go"; arc(70); put(56,true);
    let ok=true; const t=Date.now(); try{ await Promise.race([C.run(),new Promise((_,n)=>setTimeout(n,12000,new Error("slow")))]); }catch(err){ ok=false; }
    await new Promise(r=>setTimeout(r,Math.max(0,450-(Date.now()-t))));
    if(ok){ busy=false; clear(); return; }
    box.className="ptr"; arc(0); tx.textContent="つながりませんでした"; setTimeout(()=>{ busy=false; clear(); },1600); }
  document.addEventListener("touchend",end,{passive:true}); document.addEventListener("touchcancel",end,{passive:true});
})();
