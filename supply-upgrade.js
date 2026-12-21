/* ============================================================
   supply-upgrade.js — ترقية الموردين والتوريدات
   V21 — يُحمَّل بعد app.js ويعيد تعريف الدوال التالية:
   • renderSuppliers  : بطاقة مورد فيها (تم توريده ✅ أخضر / المتبقي 🔴 أحمر) + شريط تقدم
   • sendSupReport    : واتساب بكامل التفاصيل للمورد (مالي + توريد + موديلات)
   • generateSupplierCardImage : كارت واتساب يعرض حالة التوريد لكل موديل
   • renderSupRecs    : سجل التوريد بصور الموديلات + اسم المورد + الأعداد
   • stockTbl         : جدول حالة الموديلات بأيقونات ✅/🔴 وصور الموديل
   ============================================================ */
(function(){
'use strict';

/* ---------- حساب إحصائيات توريد مورد معين ---------- */
function supDeliveryStats(sid){
  const his=S.models.filter(m=>m.sid===sid);
  let d=0,r=0;
  his.forEach(m=>{ d+=delivered(m); r+=atSup(m); });
  return {delivered:d, remaining:r, total:d+r, count:his.length};
}

/* ============================================================
   1) قائمة الموردين — أخضر/أحمر + تحسين الشكل
   ============================================================ */
window.renderSuppliers=function(){
  const sl=$('supList'); if(!sl) return;
  if(!S.suppliers.length){ sl.innerHTML=empty('لا يوجد موردين'); applyFeatureVisibility(); return; }
  sl.innerHTML=S.suppliers.map(s=>{
    const ow=owed(s.id), t=sType(s), rating=s.rating||0;
    const stars=feat('supplierRating')?('⭐'.repeat(Math.round(rating))||'—'):'';
    const supModels=modelsOfSupAny(s.id).filter(m=>!m.deletedAt);
    const st=supDeliveryStats(s.id);
    const pct=st.total?Math.round(st.delivered/st.total*100):0;

    const maxThumbs=5, clickable=cap('mfgEdit');
    const thumbsHtml=supModels.slice(0,maxThumbs).map(m=>{
      const img=m.img?resolveImg(m.img):'';
      const onclickAttr=clickable?` onclick="editModel(${m.id})"`:'';
      return img?`<img class="st-thumb" src="${img}" loading="lazy"${onclickAttr} title="${esc(m.name)}">`
                :`<div class="st-thumb ph"${onclickAttr} title="${esc(m.name)}">👗</div>`;
    }).join('');
    const moreHtml=supModels.length>maxThumbs?`<span class="st-more">+${supModels.length-maxThumbs} أخرى</span>`:'';
    const thumbsSection=supModels.length?`<div class="supplier-thumbs">${thumbsHtml}${moreHtml}</div>`:'';

    const remCls=st.remaining>0?'sup-red':'sup-green';
    const remIcon=st.remaining>0?'🔴':'✅';
    const remVal =st.remaining>0?(st.remaining+' قطعة'):'تم ✔';

    const progHtml=st.total?`<div class="sup-prog"><i style="width:${pct}%"></i></div><div class="sup-prog-lbl">${pct}% تم توريده</div>`:'';

    return `<div class="item sup-card">
      <div class="ihead">
        <div class="avatar">${esc(s.name.charAt(0))}</div>
        <div class="grow">
          <b>${esc(s.name)}</b>
          <div class="muted sm">${TICON[t]} ${TYPES[t]} · 🇪🇬 ${esc(s.phone||'—')} · الموديلات: ${supModels.length}</div>
          ${stars?`<div class="muted sm">${stars}</div>`:''}
        </div>
        <span class="chip ${ow>=0?'warn':'ok'}">${ow>=0?'له '+money(ow):'دفعنا '+money(-ow)}</span>
      </div>
      ${thumbsSection}
      <div class="mstats">
        <div><small>المدفوع</small><b>${money(paidTo(s.id))}</b></div>
        <div><small>المستحق</small><b>${money(earned(s.id))}</b></div>
        <div class="sup-green"><small>تم توريده لنا ✅</small><b>${st.delivered}</b></div>
        <div class="${remCls}"><small>المتبقي للتوريد ${remIcon}</small><b>${remVal}</b></div>
      </div>
      ${progHtml}
      <div class="acts">
        ${cap('supEdit')?`<button class="btn sm gh" onclick="walletForm(null,${s.id})">💰 دفعة</button><button class="btn sm gh" onclick="showSupplierPayments(${s.id})">📋 الدفعات</button>`:''}
        <button class="btn sm gh" data-feat-btn="supplierStatement" onclick="supplierStatement(${s.id})">📄 كشف</button>
        <button class="btn sm wa" data-feat-btn="supplierWA" onclick="sendSupReport(${s.id})">واتساب</button>
        <button class="btn sm gh" data-feat-btn="supplierPO" onclick="purchaseOrder(${s.id})">🛒 أمر شراء</button>
        ${cap('supEdit')?`<button class="btn sm gh" onclick="supplierForm(${s.id})">✏️</button>`:''}
        ${cap('del')?`<button class="btn sm del" onclick="delSupplier(${s.id})">🗑️</button>`:''}
      </div>
    </div>`;
  }).join('');
  applyFeatureVisibility();
};

/* ============================================================
   2) واتساب المورد — كامل التفاصيل (مالي + توريد + موديلات)
   ============================================================ */
window.sendSupReport=function(sid){
  const s=supOf(sid); if(!s) return;
  const num=(s.phone||'').replace(/\D/g,'');
  const st=supDeliveryStats(sid);
  const supModels=modelsOfSupAny(sid).filter(m=>!m.deletedAt);

  const moneyLines=supModels.flatMap(m=>
    KS.filter(k=>bSid(m,k)===sid).map(k=>`• ${m.name}${m.deletedAt?' (محذوف)':''} — ${BLK[k].label}: ${money(blkTot(m,k))}`)
  );

  const hisModels=S.models.filter(m=>m.sid===sid);
  const modelLines=hisModels.map((m,i)=>{
    const d=delivered(m), r=atSup(m), tot=modelTotal(m);
    const flag=r>0?'🔴 متبقي':'✅ مكتمل';
    return `${i+1}) ${m.name}  (${flag})\n    الإجمالي: ${tot} | ✅ تم توريده: ${d} | 🔴 المتبقي عندك: ${r}`;
  }).join('\n');

  const txt=`*${S.settings.storeName}*
📋 *تقرير المورد:* ${s.name} (${TYPES[sType(s)]})
📅 التاريخ: ${today()}
━━━━━━━━━━━━━━
💰 *الحسابات:*
• المستحق: ${money(earned(sid))}
• المدفوع: ${money(paidTo(sid))}
• *المتبقي: ${money(owed(sid))}*
━━━━━━━━━━━━━━
📦 *حالة التوريد:*
• ✅ تم توريده لنا: ${st.delivered} قطعة
• 🔴 المتبقي عندك للتوريد: ${st.remaining} قطعة
━━━━━━━━━━━━━━
👗 *تفاصيل الموديلات:*
${modelLines||'— لا موديلات مسندة لهذا المورد —'}
${moneyLines.length?'\n━━━━━━━━━━━━━━\n💵 *البنود:*\n'+moneyLines.slice(0,15).join('\n'):''}

🌸 برجاء سرعة التوريد — شكراً لتعاونكم`;

  waSend({ phone:num, text:txt, cardType:'supplier', cardData:sid });
};

/* ============================================================
   3) كارت واتساب المورد — يعرض حالة التوريد لكل موديل
   ============================================================ */
window.generateSupplierCardImage=async function(sid){
  const s=supOf(sid);
  if(!s) throw new Error('المورد غير موجود');
  const {c,ctx}=cardSetup(900,1600);
  const W=900;
  drawCardHeader(ctx,W,S.settings.storeName||'Miss Egypt','كشف حساب وتوريد');

  let y=140;
  ctx.fillStyle='#7a1f3d'; ctx.font='bold 32px Cairo, Arial'; ctx.textAlign='right';
  ctx.fillText(s.name,W-70,y+30); y+=50;
  ctx.fillStyle='#6b7280'; ctx.font='20px Cairo, Arial';
  ctx.fillText(`${TYPES[sType(s)]} · ${s.phone||'—'}`,W-70,y+20); y+=60;

  const st=supDeliveryStats(sid);
  const kpiY=y, kpiW=(W-180)/3;
  const kpis=[
    {label:'المتبقي مالي', val:money(owed(sid)), color:'#dc2626'},
    {label:'✅ تم توريده', val:st.delivered+' قطعة', color:'#15803d'},
    {label:'🔴 متبقي توريد', val:st.remaining+' قطعة', color:'#dc2626'}
  ];
  kpis.forEach((k,i)=>{
    const x=70+i*(kpiW+20);
    ctx.fillStyle='#f9fafb'; ctx.fillRect(x,kpiY,kpiW,120);
    ctx.strokeStyle='#e5e7eb'; ctx.strokeRect(x,kpiY,kpiW,120);
    ctx.fillStyle='#6b7280'; ctx.font='18px Cairo, Arial'; ctx.textAlign='center';
    ctx.fillText(k.label,x+kpiW/2,kpiY+35);
    ctx.fillStyle=k.color; ctx.font='bold 24px Cairo, Arial';
    ctx.fillText(k.val,x+kpiW/2,kpiY+85);
  });
  y+=155;

  const models=S.models.filter(m=>m.sid===sid);
  ctx.fillStyle='#7a1f3d'; ctx.font='bold 24px Cairo, Arial'; ctx.textAlign='right';
  ctx.fillText(`👗 الموديلات وحالة التوريد (${models.length})`,W-70,y); y+=30;
  ctx.strokeStyle='#e5e7eb'; ctx.beginPath(); ctx.moveTo(70,y); ctx.lineTo(W-70,y); ctx.stroke(); y+=20;

  const maxRows=5, rowH=110, shown=models.slice(0,maxRows);
  for(let i=0;i<shown.length;i++){
    const m=shown[i], rowY=y+i*rowH;
    if(i%2===0){ ctx.fillStyle='#f9fafb'; ctx.fillRect(70,rowY,W-140,rowH-5); }
    await drawThumb(ctx,m.img,W-70-75,rowY+12,70);
    ctx.fillStyle='#111827'; ctx.font='bold 22px Cairo, Arial'; ctx.textAlign='right';
    const nm=m.name.length>26?m.name.slice(0,24)+'…':m.name;
    ctx.fillText(nm,W-70-90,rowY+32);
    const d=delivered(m), r=atSup(m);
    ctx.fillStyle='#15803d'; ctx.font='bold 20px Cairo, Arial';
    ctx.fillText(`✅ موصّل: ${d} / ${modelTotal(m)}`,W-70-90,rowY+62);
    ctx.fillStyle=r>0?'#dc2626':'#15803d'; ctx.font='bold 20px Cairo, Arial';
    ctx.fillText(r>0?`🔴 متبقي: ${r} قطعة`:'✅ تم التوريد بالكامل',W-70-90,rowY+92);
  }
  y+=shown.length*rowH+20;
  if(models.length>maxRows){
    ctx.fillStyle='#6b7280'; ctx.font='italic 20px Cairo, Arial'; ctx.textAlign='right';
    ctx.fillText(`و ${models.length-maxRows} موديل آخر...`,W-70,y); y+=40;
  }
  drawCardFooter(ctx,W,1600,'للتواصل والاستفسار 🌸');
  return c.toDataURL('image/png');
};

/* ============================================================
   4) سجل التوريد — صورة الموديل + اسم المورد + الأعداد
   ============================================================ */
window.renderSupRecs=function(){
  const sr=$('supRecs'); if(!sr) return;
  if(!S.rec.length){ sr.innerHTML=empty('لا يوجد'); return; }
  sr.innerHTML=[...S.rec].sort(byDate).slice(0,80).map(r=>{
    const m=modelAny(r.mid);
    const sizesTxt=Object.entries(r.sizes||{}).map(([s,q])=>`${s}:${q}`).join(' · ');
    const img=m&&m.img?resolveImg(m.img):'';
    const thumb=img?`<img class="sup-rec-thumb" src="${img}" loading="lazy">`:`<div class="sup-rec-thumb ph">📦</div>`;
    const sup=m&&m.sid?`<span class="chip xs ok">🤝 ${esc(sName(m.sid))}</span>`:`<span class="chip xs">🏠 ورشتي</span>`;
    return `<div class="sup-rec-item">${thumb}<div class="grow">
      <b>${esc(mName(r.mid))}</b> ${sup}
      ${sizesTxt?`<div class="muted sm">📐 ${sizesTxt}</div>`:''}
      <div class="muted sm">📅 ${esc(r.date)}</div>
    </div><span class="chip ok">${r.qty} قطعة</span>${cap('del')?`<button class="ib del" onclick="delRec(${r.id})">🗑️</button>`:''}</div>`;
  }).join('');
};

/* ============================================================
   5) جدول حالة الموديلات — أيقونات ✅/🔴 + صور + مورد
   ============================================================ */
function renderStockUpgraded(){
  const stb=$('stockTbl'); if(!stb) return;
  if(!S.models.length){ stb.innerHTML=empty('لا يوجد'); return; }
  const rows=S.models.map(m=>{
    const tot=modelTotal(m), d=delivered(m), r=atSup(m), w=inWh(m), sd=sold(m);
    const img=m.img?resolveImg(m.img):'';
    const thumb=img?`<img class="st-up-thumb" src="${img}" loading="lazy">`:`<div class="st-up-thumb ph">👗</div>`;
    const sup=m.sid?`<span class="st-up-sup">🤝 ${esc(sName(m.sid))}</span>`:`<span class="st-up-sup">🏠 ورشتي</span>`;
    let status;
    if(!m.sid) status=`<span class="st-badge done">🏠 بالورشة</span>`;
    else if(r<=0) status=`<span class="st-badge done">✅ مكتمل</span>`;
    else if(d>0) status=`<span class="st-badge part">⏳ جاري ${tot?Math.round(d/tot*100):0}%</span>`;
    else status=`<span class="st-badge wait">🔴 لم يبدأ</span>`;
    return `<tr>
      <td><div class="st-up-name">${thumb}<div class="grow"><b>${esc(m.name)}</b>${sup}</div></div></td>
      <td><b>${tot}</b></td>
      <td class="st-ok">${d} ✅</td>
      <td class="${r>0?'st-bad':'st-ok'}">${r>0?r+' 🔴':'— ✅'}</td>
      <td>${w}</td>
      <td>${sd}</td>
      <td>${status}</td>
    </tr>`;
  }).join('');
  stb.innerHTML=`<table class="stock-up"><thead><tr>
    <th>الموديل</th><th>الإجمالي</th><th>موصّل ✅</th><th>متبقي 🔴</th><th>بالمخزن</th><th>المباع</th><th>الحالة</th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}

/* تغليف refresh الأصلية حتى يظهر الجدول المطوّر بعد كل تحديث */
const _origRefresh=refresh;
window.refresh=function(){ _origRefresh(); renderStockUpgraded(); };
if($('stockTbl')) renderStockUpgraded();

})();