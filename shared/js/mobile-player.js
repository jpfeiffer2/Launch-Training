/* Launch mobile player. Keep the course's own buttons, handlers and completion rules. */
(()=>{
'use strict';
const one=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>[...p.querySelectorAll(s)];
const stage=one('.stage'),deck=stage?.parentElement,next=one('button#nextButton,button#nextBtn,button#next');
if(!stage||!deck||!next||one('#lmDock'))return;
const path=location.pathname,party=path.includes('party-host/'),kit=path.includes('q1-2027'),cash=path.includes('cashier/');
const portrait=matchMedia('(max-width:700px) and (orientation:portrait)'),mobile=matchMedia('screen and (max-width:1100px),screen and (max-height:650px)');
const origTop=one('.topbar,.top',deck),origFoot=one('footer',deck)||next.closest('.controls');
const controls=[one('#prev,#backButton,#backBtn,button[onclick^="prevSlide"]'),one('#playButton,#playBtn,#speak,#playNarrationBtn'),one('#pauseButton,#pauseBtn,#pauseTrainingBtn'),next];
if(!origFoot||controls.includes(null))return;
const titles={'cashier':'Cashier','court-monitor':'Court Monitor','party-host':'Party Host','krave':'Krave','q1-2027':'Q1 Marketing Kit','memberships':'Memberships','prize-ticket-redemption':'Prize Tickets','holiday-gift-card':'Gift Cards'};
const title=Object.entries(titles).find(([key])=>path.includes(key))?.[1]||'Training';
const day=path.match(/day([123])/i)?.[1];
const top=document.createElement('header'),dock=document.createElement('footer'),menu=document.createElement('dialog'),view=document.createElement('div'),paper=document.createElement('div'),text=document.createElement('section');
top.id='lmHead';dock.id='lmDock';view.id='lmView';paper.id='lmPaper';menu.id='lmMenu';text.id='lmText';
top.innerHTML='<strong></strong><span id="lmCount"></span><button id="lmZoom" type="button" aria-pressed="false">Zoom +</button><button type="button" id="lmOpen" aria-haspopup="dialog">Menu</button>';
one('strong',top).textContent=title+(day?' · Day '+day:'');
dock.innerHTML='<div id="lmInfo"><span></span><i><b></b></i><small></small></div><div id="lmButtons"></div>';
menu.innerHTML='<div><strong>Training menu</strong><button id="lmClose" type="button">Close</button></div><nav></nav>';
menu.setAttribute('aria-label','Training menu');
const nav=one('nav',menu),bar=one('#lmButtons',dock),count=one('#lmCount',top),zoom=one('#lmZoom',top);
const anchors=new Set();
for(const a of all('a[href]',origFoot).concat(all('a[href]',origTop))){
 if(anchors.has(a.href))continue;
 anchors.add(a.href);const link=a.cloneNode(true);link.removeAttribute('id');link.className='';nav.append(link)
}
const more=all('button',origFoot).filter(x=>!controls.includes(x));
for(const btn of more){
 const copy=document.createElement('button');copy.type='button';copy.textContent=btn.textContent;copy.onclick=()=>{menu.close();btn.click()};nav.append(copy)
}
if(!anchors.size){const a=document.createElement('a');a.href='../index.html';a.textContent='Training portal';nav.append(a)}
const other=all('.speed-control,.autoplay',origFoot);
const moved=controls.concat(other),marks=moved.map(el=>{const m=document.createComment('control');el.before(m);return m});
const sheets=all('head style').map(el=>[el,el.textContent]).filter(([,s])=>/@media|[0-9](vw|vh)/.test(s));
const counter=one('#slideCounter,#counter,.slide-counter',origTop)||one('#slideCounter,#counter,.slide-counter',deck);
const status=one('#audioStatus,#time',origFoot);
const stageMark=document.createComment('stage');stage.before(stageMark);
const readout=one('#lmInfo span',dock),clock=one('#lmInfo small',dock),meter=one('#lmInfo b',dock);
let active=false,enlarged=false,original=null,prev=null,frame,timer;
const styles=document.createElement('style');styles.textContent="@media screen{\nhtml.lm,html.lm body{width:100%!important;height:var(--lmH,100dvh)!important;overflow:hidden!important;margin:0!important;min-width:0!important;min-height:0!important;padding:0!important;background:#0b1414!important}\nhtml.lm .lmRoot{display:flex!important;flex-direction:column!important;height:var(--lmH,100dvh)!important;width:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;gap:0!important;margin:0!important;overflow:hidden!important;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)!important;box-sizing:border-box!important}\n.lm body .lmRoot .lmHide{display:none!important}\n.lm #startOverlay{position:fixed!important;inset:0!important;height:var(--lmH,100dvh)!important;overflow:auto!important;align-items:safe center!important;justify-items:center!important;padding:12px!important;overscroll-behavior:contain;z-index:99999!important;box-sizing:border-box}\n.lm #startOverlay .start-card{max-width:min(580px,100%)!important;margin:auto!important;max-height:none!important;box-sizing:border-box!important;padding:clamp(16px,4vw,25px)!important;overflow:visible!important;min-width:0!important}\n.lm #startOverlay :is(h1,h2){font-size:clamp(25px,7vw,38px)!important;margin-block:9px!important;line-height:1.05!important}\n.lm #startOverlay p{font-size:clamp(14px,3.8vw,17px)!important;line-height:1.35!important;margin-block:10px!important}\n.lm #startOverlay :is(a,button){min-height:44px!important;white-space:normal!important;font-size:15px!important;padding:9px 12px!important}\n#lmHead,#lmDock,#lmMenu,#lmText{font:15px/1.3 Arial,sans-serif;color:#f7faf7;box-sizing:border-box;text-align:left;letter-spacing:normal;text-transform:none}\n#lmHead,#lmDock{flex:none;background:#101d1d;padding:5px 9px;z-index:45;position:relative}\n#lmHead{display:flex;align-items:center;gap:8px;border-bottom:1px solid #344441}\n#lmHead strong{font-size:15px;line-height:1.1;min-width:0;flex:1}\n#lmCount{font-size:13px;font-weight:bold;white-space:nowrap;color:#c6e4c4}\n#lmHead button,#lmMenu :is(a,button),#lmDock #lmButtons button{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;min-width:0!important;min-height:44px!important;height:44px!important;padding:0 9px!important;white-space:nowrap!important;margin:0!important;font:700 14px/1.1 Arial!important;letter-spacing:normal!important;color:#fff!important;background:#20302f!important;border:1px solid #455753!important;border-radius:10px!important;touch-action:manipulation;box-shadow:none!important;transform:none!important;text-transform:none!important;text-decoration:none!important}\n#lmHead button[hidden]{display:none!important}\n#lmDock{border-top:1px solid #3b4d45;padding:4px 8px 7px}\n#lmInfo{display:flex;align-items:center;gap:10px;min-height:22px;font-size:12px;color:#d3e5db;font-weight:600}\n#lmInfo small{font-size:12px;font-variant-numeric:tabular-nums}\n#lmInfo i{flex:1;height:4px;border-radius:4px;background:#334640;overflow:hidden}\n#lmInfo b{display:block;height:100%;background:#99e562}\n#lmButtons{display:grid;grid-template-columns:1fr 1.12fr 1.12fr 1.07fr;gap:5px}\n#lmDock #lmButtons button{font-size:0!important;width:100%!important;padding:0!important;opacity:1!important;overflow:hidden!important}\n#lmDock #lmButtons button::before{display:none!important}\n#lmDock #lmButtons button::after{content:attr(data-lm)!important;font:700 clamp(12px,3.5vw,16px)/1.1 Arial!important;position:static!important;color:inherit!important;background:transparent!important;display:block!important;opacity:1!important;transform:none!important;width:auto!important;height:auto!important}\n#lmDock #lmButtons button:disabled{background:#1d2928!important;color:#afbfbc!important}\n#lmDock #lmButtons button:last-child{background:#9be450!important;color:#101d12!important;border-color:#9be450!important}\n#lmDock #lmButtons button:last-child:disabled{background:#294333!important;color:#c7e9ca!important;border-color:#517d50!important}\n#lmMenu{background:#132322;color:#fff;border:1px solid #4a695f;border-radius:16px;width:min(380px,92vw);max-height:86dvh;padding:15px;margin:auto;overflow:auto;position:fixed;inset:0}\n#lmMenu::backdrop{background:#020a0bd4}\n#lmMenu>div,#lmMenu label{display:flex;align-items:center;justify-content:space-between;padding:4px;gap:12px}\n#lmMenu nav{display:grid;gap:8px;margin-top:10px}\n#lmMenu nav :is(a,button){width:100%;white-space:normal!important}\n#lmMenu select{font-size:16px;min-height:44px}\n#lmView{flex:1 1 0;min-height:0;min-width:0;position:relative;overflow:auto;overscroll-behavior:contain;width:100%;background:#091111;isolation:isolate}\n#lmView.lmCenter{display:grid;place-items:center}\n#lmPaper{margin:0 auto;position:relative;flex:none;overflow:hidden}\nhtml.lm:not(.lmNative) #lmPaper>.stage{width:var(--lmW)!important;height:var(--lmY)!important;max-height:none!important;max-width:none!important;min-height:0!important;display:block!important;position:absolute!important;inset:0 auto auto 0!important;transform:scale(var(--lmS))!important;transform-origin:0 0!important;padding:0!important;margin:0!important;overflow:hidden!important}\nhtml.lm:not(.lmNative) #lmPaper>.stage>:is(.slide,.slide-shell,.shell,.canvas){width:var(--lmW)!important;height:var(--lmY)!important;min-height:0!important;min-width:0!important;max-width:none!important;max-height:none!important;box-sizing:border-box!important;position:absolute!important;inset:0!important;margin:0!important;transform:none!important;border-radius:0!important}\n.lmNative #lmPaper,.lmNative #lmPaper>.stage{width:100%!important;height:auto!important;max-height:none!important;min-height:0!important;overflow:visible!important;display:block!important}\n.lmNative #lmPaper>.stage{padding:6px!important;box-sizing:border-box}\n.lmNative #lmPaper .canvas{min-height:450px!important;width:100%!important;max-width:100%!important}\n#lmText{margin:12px auto 20px;padding:4px 16px;max-width:580px;text-wrap:pretty}\n#lmText:empty,#lmText[hidden]{display:none}\n#lmText h2{font:bold 21px/1.18 Arial;color:#a6eb70;letter-spacing:normal;margin:6px 0 12px}\n#lmText p{font:16px/1.42 Arial;margin:10px 0;color:#eef6f4}\n@media(max-height:480px) and (min-width:510px){\n #lmHead{position:absolute;bottom:env(safe-area-inset-bottom,0);left:env(safe-area-inset-left,0);height:54px;padding:4px 6px;z-index:46;border:0;gap:4px}\n #lmHead strong,#lmInfo{display:none}\n #lmHead button{font-size:13px!important;padding:0 7px!important}\n #lmDock{padding:5px 6px 5px 195px;height:54px}\n #lmDock #lmButtons button::after{font-size:14px!important}\n #lmCount{max-width:52px;font-size:12px}\n .lm #startOverlay .start-card{padding:12px 16px!important}\n .lm #startOverlay .start-card p{font-size:14px!important;margin-block:6px!important}\n}\n}\n";document.head.append(styles);
function restore(){
 active=false;clearInterval(timer);if(menu.open)menu.close();
 moved.forEach((el,i)=>marks[i].after(el));top.remove();dock.remove();menu.remove();stageMark.after(stage);view.remove();
 document.documentElement.classList.remove('lm','lmNative');deck.classList.remove('lmRoot');origFoot.classList.remove('lmHide');origTop.classList.remove('lmHide');
 for(const [el,s] of sheets)if(el.textContent!==s)el.textContent=s;
 stage.style.removeProperty('--lmS');original=null;prev=null
}
function mount(){
 active=true;document.documentElement.classList.add('lm');deck.classList.add('lmRoot');origTop.classList.add('lmHide');origFoot.classList.add('lmHide');
 deck.prepend(top);deck.append(dock);document.body.append(menu);stageMark.after(view);view.append(paper,text);paper.append(stage);bar.append(...controls);nav.prepend(...other);
 timer=setInterval(sync,240);sync()
}
function sync(){
 if(!active)return;
 const current=one('.slide.active,.slide-page.active,.canvas .scene.active',stage);
 const num=counter?.textContent.trim().match(/(\d+)\s*(?:\/|of)\s*(\d+)/i);
 const pos=num?num[1]+' / '+num[2]:(counter?.innerText.trim().slice(-15)||'');
 if(count.textContent!==pos)count.textContent=pos;
 const captions=['Back','Replay','Pause','Next'];
 controls.forEach((el,i)=>{
  let label=el.textContent.trim();
  if(i===1&&/playing|listening/i.test(label))captions[i]='Playing';
  else if(i===1&&/^(▶\s*)?play\b/i.test(label))captions[i]='Play';
  if(i===2&&/resume|continue|^play/i.test(label))captions[i]='Resume';
  if(i===3&&!/next|lock/i.test(label))captions[i]=/exam/i.test(label)?'Exam':/menu|home|return/i.test(label)?'Menu':/finish|complete/i.test(label)?'Finish':label.slice(0,12);
  if(el.dataset.lm!==captions[i])el.dataset.lm=captions[i]
 });
 const timing=(status?.innerText||one('.slide.active .audio-status',stage)?.innerText||'').match(/\d+:\d+\s*\/\s*\d+:\d+/)?.[0]||'';
 const audio=all('audio').find(a=>!a.paused&&a.duration);
 let ratio=num?(+num[1]/+num[2]):0;
 if(audio)ratio=audio.currentTime/audio.duration;
 else if(timing){let [a,b,c,d]=timing.match(/\d+/g).map(Number);ratio=(60*a+b)/(60*c+d||1)}
 meter.style.width=Math.min(100,100*ratio)+'%';
 const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 clock.textContent=timing||(audio?fmt(audio.currentTime)+' / '+fmt(audio.duration):'');
 readout.textContent=one('#handoff')?.innerText.trim()||(next.disabled?(controls[2].dataset.lm==='Resume'?'Paused':'In progress'):'Ready to continue');
 if(current!==prev){prev=current;view.scrollTo(0,0);text.replaceChildren()}
 if(current&&!original&&portrait.matches&&!enlarged){
  const seen=new Set(),lines=[];
  for(const el of all('h1,h2,h3,h4,p,li,blockquote,figcaption,.headline,.subtitle,.subhead,.lead,.description,.tagline,.statement,.main-title,.big-title,.hero-title,.hero-subtitle',current)){
   const str=el.innerText?.trim().replace(/\s+/g,' ');
   if(!str||str.length<3||str.length>380||seen.has(str)||!el.offsetWidth||el.closest('[hidden],button,dialog,.speaker-notes-panel')||el.closest('svg'))continue;
   if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
   seen.add(str);lines.push(str)
  }
  const key=lines.join('|');
  if(text.dataset.lines!==key||(!text.childElementCount&&key)){
   text.dataset.lines=key;text.replaceChildren(...lines.map((line,i)=>{const el=document.createElement(i?'p':'h2');el.textContent=line;return el}))
  }
 }
}
function layout(){
 if(!mobile.matches){if(active)restore();return}
 if(!active)mount();
 const native=(party||kit)&&portrait.matches;
 if(native!==original){
  original=native;document.documentElement.classList.toggle('lmNative',native);
  for(const [el,s] of sheets){
   el.textContent=native?s:s.replace(/@media\s*([^{}]+)\{/gi,(m,q)=>/max-width|max-height|orientation:\s*portrait/i.test(q)?'@media not all {':m).replace(/(\d*\.?\d+)d?(vw|vh)\b/g,(_,n,u)=>Number(n)*(u==='vw'?13.4:8.6)+'px')
  }
 }
 const compact=innerHeight<420&&innerWidth>510;
 document.documentElement.style.setProperty('--lmH',(window.visualViewport?.scale===1?Math.min(innerHeight,visualViewport.height):innerHeight)+'px');
 const W=view.clientWidth,H=view.clientHeight;
 if(!W||!H)return;
 const w=1180,h=cash&&day==='3'?690:664;
 const scale=Math.min(W/w,H/h,1)*(enlarged?Math.max(1.65,Math.min(2.35,1/(W/w))):1);
 stage.style.setProperty('--lmS',scale);
 paper.style.cssText='--lmW:'+w+'px;--lmY:'+h+'px;width:'+Math.floor(w*scale)+'px;height:'+Math.floor(h*scale)+'px';
 zoom.hidden=native;text.hidden=native||enlarged||!portrait.matches;
 view.classList.toggle('lmZoomed',enlarged&&!native);view.classList.toggle('lmCenter',!native&&!enlarged&&!portrait.matches);
 sync()
}
function resize(){cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
zoom.onclick=()=>{enlarged=!enlarged;zoom.setAttribute('aria-pressed',String(enlarged));zoom.textContent=enlarged?'Fit':'Zoom +';layout();view.scrollTo(0,0)};
one('#lmOpen',top).onclick=()=>menu.showModal();one('#lmClose',menu).onclick=()=>menu.close();
menu.addEventListener('keydown',e=>e.stopPropagation());
for(const el of controls)el.addEventListener('click',()=>{if(active)setTimeout(sync,60)});
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);mobile.addEventListener('change',resize);document.fonts?.ready.then(resize);layout()
})();
