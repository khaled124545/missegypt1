/* ============================================================
   supply-upgrade.js — ترقية الموردين والتوريدات
   V21.1 — إصلاح await cardSetup + تفاصيل كاملة في واتساب
   ============================================================ */
(function(){
'use strict';

/* ---------- إحصائيات توريد مورد معين ---------- */
function supDeliveryStats(sid){
  const his=S.models.filter(m=>m.sid===sid);
  let d=0,r=0;
  his.forEach(m=>{ d+=delivered(m); r+=atSup(m); });
  return {delivered:d, remaining:r, total:d+r, count:his.length};
}

/* ============================================================
   1) قائمة الموردين — أخضر/أحمر + شريط تقدم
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
   2) واتساب المورد — كل التفاصيل (مالي + توريد + موديلات + دفعات)
   ============================================================ */
window.sendSupReport=function(sid){
  const s=supOf(sid); if(!s) return;
  const num=(s.phone||'').replace(/\D/g,'');
  const st=supDeliveryStats(sid);
  const pct=st.total?Math.round(st.delivered/st.total*100):0;
  const supModels=modelsOfSupAny(sid).filter(m=>!m.deletedAt);

  const moneyLines=supModels.flatMap(m=>
    KS.filter(k=>bSid(m,k)===sid).map(k=>`• ${m.name} — ${BLK[k].label}: ${money(blkTot(m,k))}`)
  );

  const hisModels=S.models.filter(m=>m.sid===sid);
  const modelLines=hisModels.map((m,i)=>{
    const d=delivered(m), r=atSup(m), tot=modelTotal(m);
    const flag=r>0?'🔴 متبقي':'✅ مكتمل';
    return `${i+1}) ${m.name}  (${flag})
    الإجمالي: ${tot} | ✅ تم توريده: ${d} | 🔴 المتبقي عندك: ${r}`;
  }).join('\n');

  const wallets=S.wallet.filter(w=>w.sid===sid).sort(byDate).slice(0,5);
  const payLines=wallets.map(w=>`• ${w.date} — ${w.type==='deposit'?'دفعة له':'استرداد'}: ${money(w.amount)}${w.note?' ('+w.note+')':''}`).join('\n');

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
• 📊 نسبة الإنجاز: ${pct}%
━━━━━━━━━━━━━━
👗 *تفاصيل الموديلات:*
${modelLines||'— لا موديلات مسندة لهذا المورد —'}
${moneyLines.length?'\n━━━━━━━━━━━━━━\n💵 *البنود:*\n'+moneyLines.slice(0,15).join('\n'):''}
${payLines?'\n━━━━━━━━━━━━━━\n💰 *آخر الدفعات:*\n'+payLines:''}

🌸 برجاء سرعة التوريد — شكراً لتعاونكم`;

  waSend({ phone:num, text:txt, cardType:'supplier', cardData:sid });
};

/* ============================================================
   3) كارت واتساب المورد — كل التفاصيل (مع إصلاح await)
   ============================================================ */
window.generateSupplierCardImage=async function(sid){
  const s=supOf(sid);
  if(!s) throw new Error('المورد غير موجود');
  const st=supDeliveryStats(sid);
  const pct=st.total?Math.round(st.delivered/st.total*100):0;
  const models=S.models.filter(m=>m.sid===sid);
  const wallets=S.wallet.filter(w=>w.sid===sid).sort(byDate).slice(0,5);
  const maxRows=Math.min(models.length,6);
  const H=780+maxRows*115+(wallets.length?70+wallets.length*38:0);

  const {c,ctx}=await cardSetup(900,H);   /* ⬅️ الإصلاح: await */
  const W=900;
  drawCardHeader(ctx,W,S.settings.storeName||'Miss Egypt','كشف حساب + حالة توريد');

  let y=140;
  ctx.fillStyle='#7a1f3d'; ctx.font='bold 32px Cairo, Arial'; ctx.textAlign='right';
  ctx.fillText(s.name,W-70,y+30); y+=48;
  ctx.fillStyle='#6b7280'; ctx.font='20px Cairo, Arial';
  ctx.fillText(`${TYPES[sType(s)]} · 📱 ${s.phone||'—'} · 📅 ${today()}`,W-70,y+20); y+=55;

  const kpiW=(W-180)/3;
  const drawKpi=(labels,vals,colors)=>{
    const kpiY=y;
    for(let i=0;i<vals.length;i++){
      const x=70+i*(kpiW+20);
      ctx.fillStyle='#f9fafb'; ctx.fillRect(x,kpiY,kpiW,110);
      ctx.strokeStyle='#e5e7eb'; ctx.strokeRect(x,kpiY,kpiW,110);
      ctx.fillStyle='#6b7280'; ctx.font='18px Cairo, Arial'; ctx.textAlign='center';
      ctx.fillText(labels[i],x+kpiW/2,kpiY+35);
      ctx.fillStyle=colors[i]; ctx.font='bold 23px Cairo, Arial';
      ctx.fillText(vals[i],x+kpiW/2,kpiY+80);
    }
    y+=130;
  };
  drawKpi(['المستحق','المدفوع','المتبقي'],[money(earned(sid)),money(paidTo(sid)),money(owed(sid))],['#7a1f3d','#15803d','#dc2626']);
  drawKpi(['✅ تم توريده','🔴 متبقي توريد','نسبة الإنجاز'],[st.delivered+' قطعة',st.remaining+' قطعة',pct+'%'],['#15803d','#dc2626','#15803d']);

  ctx.fillStyle='#7a1f3d'; ctx.font='bold 24px Cairo, Arial'; ctx.textAlign='right';
  ctx.fillText(`👗 الموديلات وحالة التوريد (${models.length})`,W-70,y); y+=25;
  ctx.strokeStyle='#e5e7eb'; ctx.beginPath(); ctx.moveTo(70,y); ctx.lineTo(W-70,y); ctx.stroke(); y+=18;

  const rowH=112;
  const shown=models.slice(0,maxRows);
  for(let i=0;i<shown.length;i++){
    const m=shown[i], rowY=y+i*rowH;
    if(i%2===0){ ctx.fillStyle='#f9fafb'; ctx.fillRect(70,rowY,W-140,rowH-6); }
    await drawThumb(ctx,m.img,W-70-78,rowY+16,74);
    ctx.fillStyle='#111827'; ctx.font='bold 22px Cairo, Arial'; ctx.textAlign='right';
    const nm=m.name.length>26?m.name.slice(0,24)+'…':m.name;
    ctx.fillText(nm,W-70-95,rowY+38);
    const d=delivered(m), r=atSup(m);
    ctx.fillStyle='#15803d'; ctx.font='bold 20px Cairo, Arial';
    ctx.fillText(`✅ موصّل: ${d} / ${modelTotal(m)}`,W-70-95,rowY+70);
    ctx.fillStyle=r>0?'#dc2626':'#15803d';
    ctx.fillText(r>0?`🔴 متبقي: ${r} قطعة`:'✅ تم التوريد بالكامل',W-70-95,rowY+100);
  }
  y+=shown.length*rowH+15;
  if(models.length>maxRows){
    ctx.fillStyle='#6b7280'; ctx.font='italic 20px Cairo, Arial'; ctx.textAlign='right';
    ctx.fillText(`و ${models.length-maxRows} موديل آخر...`,W-70,y); y+=35;
  }

  if(wallets.length){
    ctx.fillStyle='#7a1f3d'; ctx.font='bold 24px Cairo, Arial'; ctx.textAlign='right';
    ctx.fillText('💰 آخر الدفعات',W-70,y); y+=25;
    ctx.strokeStyle='#e5e7eb'; ctx.beginPath(); ctx.moveTo(70,y); ctx.lineTo(W-70,y); ctx.stroke(); y+=12;
    for(const w of wallets){
      ctx.fillStyle='#374151'; ctx.font='20px Cairo, Arial'; ctx.textAlign='right';
      ctx.fillText(`${w.date} — ${w.type==='deposit'?'دفعة له':'استرداد'}${w.note?' · '+w.note:''}`,W-70,y+20);
      ctx.textAlign='left'; ctx.fillStyle=w.type==='deposit'?'#15803d':'#dc2626'; ctx.font='bold 20px Cairo, Arial';
      ctx.fillText(money(w.amount),W-70,y+20);
      y+=36;
    }
  }

  drawCardFooter(ctx,W,H,'للتواصل 🌸');
  return c.toDataURL('image/png');
};

/* ============================================================
   4) سجل التوريد — صورة + اسم المورد + الأعداد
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
   5) جدول حالة الموديلات — ✅/🔴 + صور + مورد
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

const _origRefresh=refresh;
window.refresh=function(){ _origRefresh(); renderStockUpgraded(); };
if($('stockTbl')) renderStockUpgraded();

})();
