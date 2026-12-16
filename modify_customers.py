import re

path = "/sessions/magical-nifty-euler626676/mnt/abdate 3/index (1).html"

with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

old = """function renderCustomers(){
  const byCust={};
  S.sales.forEach(s=>{const c=s.cust||'—';if(!byCust[c])byCust[c]={name:c,count:0,total:0,last:''};byCust[c].count++;byCust[c].total+=s.qty*s.price*(1-(s.disc||0)/100);if(!byCust[c].last||s.date>byCust[c].last)byCust[c].last=s.date;});
  const list=Object.values(byCust).sort((a,b)=>b.total-a.total);
  $('custList2').innerHTML=list.length?list.map(c=>`<div class="item">
    <div class="ihead"><div class="avatar">${esc(c.name.charAt(0))}</div><div class="grow"><b>${esc(c.name)}</b><div class="muted sm">آخر عملية: ${esc(c.last||'—')}</div></div></div>
    <div class="kpis"><div class="kpi">الفواتير<b>${c.count}</b></div><div class="kpi">الإجمالي<b>${money(c.total)}</b></div></div>
  </div>`).join(''):empty('لا عملاء بعد');
}"""

new = """function renderCustomers(){
  const byCust={};
  S.sales.forEach(s=>{const c=s.cust||'—';if(!byCust[c])byCust[c]={name:c,count:0,total:0,last:''};byCust[c].count++;byCust[c].total+=s.qty*s.price*(1-(s.disc||0)/100);if(!byCust[c].last||s.date>byCust[c].last)byCust[c].last=s.date;});
  const list=Object.values(byCust).sort((a,b)=>b.total-a.total);
  $('custList2').innerHTML=list.length?list.map(c=>`<div class="item">
    <div class="ihead"><div class="avatar">${esc(c.name.charAt(0))}</div><div class="grow"><b>${esc(c.name)}</b><div class="muted sm">آخر عملية: ${esc(c.last||'—')}</div></div></div>
    <div class="kpis"><div class="kpi">الفواتير<b>${c.count}</b></div><div class="kpi">الإجمالي<b>${money(c.total)}</b></div></div>
    <div class="acts">
      <button class="btn sm wa" onclick="custWA('${esc(c.name)}')">📱 واتساب</button>
      <button class="btn sm gh" onclick="custDetails('${esc(c.name)}')">📋 التفاصيل</button>
    </div>
  </div>`).join(''):empty('لا عملاء بعد');
}
function customerForm(id){
  openForm(id?'تعديل عميل':'إضافة عميل جديد',`<div class="g">
    ${fld('اسم العميل','👤',`<input id="custName" value="${esc(id?S.customers.find(x=>x.id===id)?.name||'':''})" placeholder="اسم العميل">`)}
    ${fld('الهاتف','📱',`<input id="custPhone" dir="ltr" value="${esc(id?S.customers.find(x=>x.id===id)?.phone||'':')}" placeholder="رقم واتساب">`)}
    ${fld('العنوان','📍',`<input id="custAddr" value="${esc(id?S.customers.find(x=>x.id===id)?.addr||'':')}" placeholder="العنوان">`)}
    ${fld('ملاحظات','📝',`<input id="custNote" value="${esc(id?S.customers.find(x=>x.id===id)?.note||'':')}" placeholder="ملاحظات عن العميل">`)}
  </div>`,async()=>{
    const name=$('custName').value.trim();if(!name){toast('أدخل الاسم','warn');return false;}
    const phone=$('custPhone').value.trim(),addr=$('custAddr').value.trim(),note=$('custNote').value.trim();
    const ok=await commit(T=>{if(id){const x=T.customers.find(z=>z.id===id);if(x)Object.assign(x,{name,phone,addr,note});}else T.customers.push({id:Date.now(),name,phone,addr,note});},'customer',id?'تعديل عميل':'إضافة عميل',name);
    if(ok)toast(id?'تم تعديل العميل ✔':'تمت إضافة العميل ✔');
    return ok;
  });
}
function custWA(name){
  const c=S.customers.find(x=>x.name===name);
  const num=(c&&c.phone?c.phone.replace(/\\D/g,''):'');
  const txt=`*${S.settings.storeName}*\\nعزيزي ${esc(name)}، شكراً لتعامل معانا 🌸`;
  window.open((num?`https://wa.me/${num}`:'https://wa.me/')+'?text='+encodeURIComponent(txt),'_blank');
}
function custDetails(name){
  const c=S.customers.find(x=>x.name===name);
  const sales=S.sales.filter(s=>s.cust===name);
  const total=sales.reduce((a,s)=>a+s.qty*s.price*(1-(s.disc||0)/100),0);
  const html=`
    <div style="font-family:inherit">
      <h3>${esc(name)}</h3>
      <p>الهاتف: ${esc(c&&c.phone?c.phone:'—')}</p>
      <p>العنوان: ${esc(c&&c.addr?c.addr:'—')}</p>
      <p>ملاحظات: ${esc(c&&c.note?c.note:'—')}</p>
      <h4 class="sub">المشتريات (${sales.length} فاتورة)</h4>
      <div class="kpis"><div class="kpi">الإجمالي<b>${money(total)}</b></div><div class="kpi">الفواتير<b>${sales.length}</b></div></div>
      ${sales.length?tbl(['التاريخ','الموديل','المقاس','الكمية','الإجمالي'],sales.sort(byDate).map(s=>[esc(s.date),esc(mName(s.mid)),esc(s.size||'—'),s.qty,money(s.qty*s.price*(1-(s.disc||0)/100))])):''}
    </div>
  `;
  openForm('تفاصيل العميل: '+name,html,null);
}"""

if old in content:
    content = content.replace(old, new, 1)
    print("تم استبدال renderCustomers بنجاح")
else:
    print("لم يتم العثور على renderCustomers القديمة")
    idx = content.find("function renderCustomers()")
    if idx >= 0:
        print("المكان:", idx)
        print(content[idx:idx+500])

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("تم حفظ الملف")