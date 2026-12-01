"use strict";
(() => {
 const data = window.CATALOG_BETA;
 const app = document.getElementById("app");
 if (!data || !Array.isArray(data.models) || !Array.isArray(data.parts)) { app.textContent="Дані каталогу відсутні."; return; }
 const models = new Map(data.models.map(m=>[m.id,m]));
 const parts = new Map(data.parts.map(p=>[p.id,p]));
 const state={q:"",image:"all",price:false,originModel:null};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const clean=v=>String(v??"").toLocaleLowerCase("uk").normalize("NFKD").replace(/[\u0300-\u036f]/g,"");
 const imagePath=p=>typeof p.image==="string" && /^images\/[a-f0-9]{64}\.(png|jpg)$/.test(p.image) ? p.image : null;
 const image=(p,large=false)=>imagePath(p)?`<div class="image"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async"></div>`:`<div class="image empty-image">Зображення відсутнє</div>`;
 const badge=p=>p.imageBadge?`<span class="badge">${esc(p.imageBadge)}</span>`:"";
 const match=p=>!state.q || clean(`${p.name} ${p.nsn||""}`).includes(clean(state.q)) || (/^\d[\d\s-]*$/.test(state.q) && String(p.nsn||"").replace(/\D/g,"").includes(state.q.replace(/\D/g,"")));
 const price=p=>p.hasPrice?esc(p.priceDisplay):"Ціну не встановлено";
 function partRows(items) { return items.length?`<div class="parts">${items.map(p=>`<a class="part" href="#/part/${esc(p.id)}">${image(p)}<div><div class="name">${esc(p.name)}</div><div class="nsn muted">NSN: ${esc(p.nsn||"Не зазначено")}</div>${badge(p)}</div><div class="price">${price(p)}${p.hasPrice?"<br><span class='muted'>довідковий орієнтир</span>":""}</div></a>`).join("")}</div>`:"<div class='empty'>Позицій за цим запитом не знайдено.</div>"; }
 function controls(total) { return `<div class="controls"><select id="images" aria-label="Наявність зображення"><option value="all" ${state.image==="all"?"selected":""}>Усі позиції</option><option value="yes" ${state.image==="yes"?"selected":""}>Із зображенням</option><option value="no" ${state.image==="no"?"selected":""}>Без зображення</option></select><label><input id="prices" type="checkbox" ${state.price?"checked":""}> Є довідкова ціна</label><span class="muted">Позицій: ${total}</span></div>`; }
 const filtered=items=>items.filter(match).filter(p=>state.image==="all" || (state.image==="yes")==!!imagePath(p)).filter(p=>!state.price||p.hasPrice);
 function overview() {
  state.originModel=null;
  if (state.q) { const ms=data.models.filter(match), ps=filtered(data.parts); app.innerHTML=`<h1>Результати пошуку</h1><p class="muted">За назвою або NSN. Пошук охоплює всі моделі.</p><h2>Моделі · ${ms.length}</h2>${modelCards(ms)}<h2>Запчастини</h2>${controls(ps.length)}${partRows(ps)}`; return; }
  app.innerHTML=`<h1>Моделі</h1><p class="muted">${data.models.length} моделей · ${data.parts.length} позицій деталей · знімок ${esc(data.snapshotDate)}</p>${modelCards(data.models)}`;
 }
 function modelCards(items) { return items.length?`<div class="grid">${items.map(m=>`<a class="card" data-reset href="#/model/${esc(m.id)}">${image(m)}<h2>${esc(m.name)}</h2>${badge(m)}</a>`).join("")}</div>`:"<p class='muted'>Моделей за запитом немає.</p>"; }
 function modelPage(id) { const m=models.get(id); if(!m){notFound();return;} state.originModel=id; const all=data.parts.filter(p=>p.models.includes(id)), ps=filtered(all); app.innerHTML=`<a class="btn" href="#/" data-reset>← Моделі</a><h1>${esc(m.name)}</h1><p class="muted">Запчастини вибраної моделі</p>${controls(ps.length)}${partRows(ps)}`; }
 function detail(id) { const p=parts.get(id); if(!p){notFound();return;} const ms=p.models.map(k=>models.get(k)).filter(Boolean); const backModel=state.originModel && p.models.includes(state.originModel) ? state.originModel : (ms[0]?.id||null); app.innerHTML=`<a class="btn" href="${backModel?`#/model/${esc(backModel)}`:"#/"}">← До запчастин</a><h1>${esc(p.name)}</h1><div class="detail"><section class="panel">${image(p,true)}${badge(p)}${p.imageNote?`<p class="warning">${esc(p.imageNote)}</p>`:""}</section><section class="panel"><dl class="facts"><div><dt>NSN</dt><dd class="nsn">${esc(p.nsn||"Не зазначено")}</dd></div><div><dt>Застосовність</dt><dd class="chips">${ms.map(m=>`<a data-reset href="#/model/${esc(m.id)}">${esc(m.name)}</a>`).join("")}</dd></div></dl><h2>Довідкова ціна · USD</h2><p class="price-big">${price(p)}</p>${p.hasPrice?`<p>${esc(p.priceType)}</p><p class="muted">Дата / період: ${esc(p.priceDate||"Не встановлено")}</p><p class="warning">Не поточна пропозиція продажу. Дата знімка каталогу не є датою ціни.</p>${p.priceNote?`<p>${esc(p.priceNote)}</p>`:""}${p.priceSources.length?`<p class="muted">Джерела: ${esc(p.priceSources.join(", "))}</p>`:""}`:"<p class='muted'>Невідома ціна — не нульова вартість.</p>"}</section></div>`; }
 function notFound(){app.innerHTML="<div class='empty'>Запис не знайдено. <a href='#/' data-reset>До моделей</a></div>";}
 function render(){const route=location.hash.replace(/^#\/?/,"").split("/"); if(route[0]==="model")modelPage(route[1]); else if(route[0]==="part")detail(route[1]); else overview();}
 let timer; document.getElementById("search").addEventListener("input",e=>{clearTimeout(timer);timer=setTimeout(()=>{state.q=e.target.value.trim();if(location.hash.startsWith("#/part/")){location.hash="#/";}else render();},150);});
 document.addEventListener("click",e=>{const a=e.target.closest("a[data-reset]");if(a){state.q="";state.image="all";state.price=false;document.getElementById("search").value="";}});
 app.addEventListener("change",e=>{if(e.target.id==="images"){state.image=e.target.value;render();}if(e.target.id==="prices"){state.price=e.target.checked;render();}});
 window.addEventListener("hashchange",()=>{render();window.scrollTo({top:0,behavior:"auto"});});
 document.getElementById("release-note").textContent=data.releaseAuthorized?"Бета-версія · довідковий каталог":"Кандидат бети для перевірки · публікація даних і медіа ще не погоджена";
 document.getElementById("footer").innerHTML=`Знімок: ${esc(data.snapshotDate)}. Дані довідкові. Зображення можуть бути ілюстраціями або контекстами вузлів, а не фото точної деталі. <a href="credits.json">Відомості про джерела зображень</a>. Сайт не підключається до Foundry та не містить службових дій.`;
 render();
})();