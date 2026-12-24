/**
 * PS COLLECTIONS — Base de données Google Sheets (v3)
 * Produits, messages, commandes, visites, likes, commentaires : tout est stocké.
 * Commentaires publiés automatiquement, supprimables depuis l'admin.
 */
const SHEET_ID_FALLBACK = '1mJWYEzdSj4eNrYvPHTeXgemA1znYOAK-YkW-sM_CZjo';
const SHEETS = {
  Visits: ['timestamp','session_id','page','referrer','utm_source','utm_medium','utm_campaign','device','browser','os','language','screen','timezone'],
  Leads: ['timestamp','product','size','price','channel','session_id','page','device','browser','os'],
  Likes: ['timestamp','product','session_id','device','browser'],
  Comments: ['timestamp','id','name','product','rating','comment','status','session_id'],
  Sales: ['date','order_id','product','size','quantity','amount_eur','channel','status','city','notes'],
  Orders: ['timestamp','order_id','name','phone','city','message','amount_eur','status','channel','page','session_id','updated_at','paid_eur'],
  Products: ['id','name','cat','group','label','badge','price','img','sizes','desc','view','stock','status','sort'],
  Messages: ['timestamp','id','text','status']
};
const SEED_PRODUCTS = [["p1", "White Los Angeles Hoodie", "hoodies", "nouveau", "Nouvelle collection · Hoodie", "NEW ARRIVAL", 13.9, "images/white-los-angeles-hoodie.jpg", "S,M,L,XL", "Hoodie blanc, petit logo Los Angeles devant, inscription sur la capuche au dos.", "AVANT / ARRIÈRE", 20, "published", 1], ["p2", "Black Hoodie", "hoodies", "nouveau", "Nouvelle collection · Hoodie", "BEST SELLER", 13.9, "images/black-hoodie.jpg", "S,M,L,XL", "Hoodie noir au style affirmé, vue avant et arrière.", "AVANT / ARRIÈRE", 20, "published", 2], ["p3", "Puffer Varsity Jacket", "vestes", "nouveau", "Nouvelle collection · Veste", "LIMITED DROP", 24.9, "images/puffer-varsity-jacket.jpg", "S,M,L,XL", "Veste puffer varsity noire BLACK, chaude et imposante.", "AVANT / ARRIÈRE", 20, "published", 3], ["p4", "Jogging Set Noir & Blanc", "ensembles", "nouveau", "Nouvelle collection · Ensemble", "2-PIECE SET", 24.9, "images/jogging-set-black-white.jpg", "S,M,L,XL", "Ensemble bicolore noir et blanc, veste zippée et pantalon assorti.", "AVANT / ARRIÈRE", 20, "published", 4], ["p5", "Grey Jogging Set", "ensembles", "nouveau", "Nouvelle collection · Ensemble", "TECH FLEECE", 24.9, "images/grey-jogging-set.jpg", "S,M,L,XL", "Ensemble jogging gris tech fleece.", "AVANT / ARRIÈRE", 20, "published", 5], ["p6", "Black Jogging Set", "ensembles", "nouveau", "Nouvelle collection · Ensemble", "TECH FLEECE", 24.9, "images/black-jogging-set.jpg", "S,M,L,XL", "Ensemble jogging noir tech fleece.", "AVANT / ARRIÈRE", 20, "published", 6], ["p7", "Veste Teddy 2-en-1 Réversible", "vestes", "classique", "Classique · Veste", "2-EN-1", 29.9, "asset/teddy.webp", "S,M,L,XL", "Teddy fleece ultra doux d'un côté, finition lisse de l'autre.", "CÔTÉ TEDDY / CÔTÉ LISSE", 20, "published", 7], ["p8", "Hoodie Double Face", "hoodies", "classique", "Classique · Hoodie", "2 LOOKS · 1 HOODIE", 25.0, "asset/double-sided.webp", "S,M,L,XL,XXL", "Léger, durable et réversible.", "AVANT / ARRIÈRE", 20, "published", 8], ["p9", "Hoodie Vintage Couture — Noir", "hoodies", "classique", "Classique · Hoodie", "VINTAGE COUTURE", 11.9, "asset/hoodie-noir.webp", "S,M,L,XL,XXL", "Coupe oversize effet délavé, molleton doux.", "VUE AVANT", 20, "published", 9], ["p10", "Hoodie Vintage Couture — Écru", "hoodies", "classique", "Classique · Hoodie", "VINTAGE COUTURE", 11.9, "asset/hoodie-ecru.webp", "S,M,L,XL,XXL", "Coupe oversize effet délavé, molleton doux.", "VUE AVANT", 20, "published", 10], ["p11", "Hoodie Vintage Couture — Gris", "hoodies", "classique", "Classique · Hoodie", "VINTAGE COUTURE", 11.9, "asset/hoodie-gris.webp", "S,M,L,XL,XXL", "Coupe oversize effet délavé, molleton doux.", "VUE AVANT", 20, "published", 11], ["p12", "T-Shirt Crewneck Everyday", "tshirts", "classique", "Classique · T-shirt", "ESSENTIEL", 8.0, "asset/tshirt.webp", "S,M,L,XL,XXL", "Basique coton texturé, col rond renforcé.", "AVANT / ARRIÈRE", 20, "published", 12]];

function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID') || SHEET_ID_FALLBACK;
  return SpreadsheetApp.openById(id);
}
function setup() {
  const ss = ss_();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1,1,1,SHEETS[name].length).setValues([SHEETS[name]]);
    sh.setFrozenRows(1);
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_KEY')) props.setProperty('ADMIN_KEY', 'CHANGEZ-CETTE-CLE');
  props.setProperty('SHEET_ID', ss.getId());
  const p = ss.getSheetByName('Products');
  if (p.getLastRow() < 2) SEED_PRODUCTS.forEach(r => p.appendRow(r));
}
function sheet_(name) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(SHEETS[name]); }
  return sh;
}
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) { return String(v == null ? '' : v).slice(0, max || 500); }
function rows_(name) {
  const sh = sheet_(name); const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const head = values[0];
  return values.slice(1).filter(r=>r.join('')!=='').map(r => Object.fromEntries(head.map((h,i)=>[h,r[i]])));
}
function isAdmin_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || 'CHANGEZ-CETTE-CLE';
  return key && String(key) === String(expected);
}
function deleteRowBy_(sheetName, colIndex, value) {
  const sh = sheet_(sheetName); const values = sh.getDataRange().getValues();
  for (let i=1;i<values.length;i++) if (String(values[i][colIndex]) === String(value)) { sh.deleteRow(i+1); return true; }
  return false;
}

function doPost(e) { try { return handle_(JSON.parse(e.postData.contents || '{}')); } catch (err) { return json_({ok:false,error:String(err)}); } }
function handle_(data) {
  try {
    const now = new Date();
    if (data.action === 'visit') {
      sheet_('Visits').appendRow([now,clean_(data.session_id,80),clean_(data.page,300),clean_(data.referrer,300),clean_(data.utm_source,100),clean_(data.utm_medium,100),clean_(data.utm_campaign,100),clean_(data.device,50),clean_(data.browser,80),clean_(data.os,80),clean_(data.language,30),clean_(data.screen,30),clean_(data.timezone,60)]);
    } else if (data.action === 'lead') {
      sheet_('Leads').appendRow([now,clean_(data.product,150),clean_(data.size,10),clean_(data.price,30),clean_(data.channel,50),clean_(data.session_id,80),clean_(data.page,300),clean_(data.device,50),clean_(data.browser,80),clean_(data.os,80)]);
    } else if (data.action === 'like') {
      sheet_('Likes').appendRow([now,clean_(data.product,200),clean_(data.session_id,80),clean_(data.device,50),clean_(data.browser,80)]);
    } else if (data.action === 'comment') {
      const id = Utilities.getUuid();
      sheet_('Comments').appendRow([now,id,clean_(data.name,80),clean_(data.product,150),Math.max(1,Math.min(5,Number(data.rating)||5)),clean_(data.comment,1000),'approved',clean_(data.session_id,80)]);
      return json_({ok:true,id:id,status:'approved'});
    } else if (data.action === 'order') {
      if (!clean_(data.name,100) || clean_(data.phone,40).replace(/\D/g,'').length < 8 || !clean_(data.city,100)) return json_({ok:false,error:'missing_customer_details'});
      const orderId = clean_(data.order_id,60) || Utilities.getUuid();
      sheet_('Orders').appendRow([now,orderId,clean_(data.name,100),clean_(data.phone,40),clean_(data.city,100),clean_(data.message,2000),clean_(data.amount_eur,30),'En attente',clean_(data.channel,50)||'WhatsApp',clean_(data.page,300),clean_(data.session_id,80),now]);
      return json_({ok:true,order_id:orderId,status:'En attente'});
    } else if (data.action === 'update_order') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const allowed2 = ['En attente','Payé','Non payé','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
      const sh2 = sheet_('Orders'); const values2 = sh2.getDataRange().getValues();
      for (let i=1;i<values2.length;i++) if (String(values2[i][1]) === String(data.order_id)) {
        if (allowed2.includes(data.status)) sh2.getRange(i+1,8).setValue(data.status);
        if (data.amount_eur !== undefined && data.amount_eur !== '') sh2.getRange(i+1,7).setValue(Number(String(data.amount_eur).replace(',','.'))||0);
        if (data.paid_eur !== undefined && data.paid_eur !== '') sh2.getRange(i+1,13).setValue(Number(String(data.paid_eur).replace(',','.'))||0);
        sh2.getRange(i+1,12).setValue(now); return json_({ok:true});
      }
      return json_({ok:false,error:'not_found'});
    } else if (data.action === 'update_order_status') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const allowed = ['En attente','Payé','Non payé','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
      if (!allowed.includes(data.status)) return json_({ok:false,error:'bad_status'});
      const sh = sheet_('Orders'); const values = sh.getDataRange().getValues();
      for (let i=1;i<values.length;i++) if (values[i][1] === data.order_id) { sh.getRange(i+1,8).setValue(data.status); sh.getRange(i+1,12).setValue(now); return json_({ok:true}); }
      return json_({ok:false,error:'not_found'});
    } else if (data.action === 'delete_comment') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      return json_({ok:deleteRowBy_('Comments',1,data.id)});
    } else if (data.action === 'approve_comment') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const sh = sheet_('Comments'); const values = sh.getDataRange().getValues();
      for (let i=1;i<values.length;i++) if (values[i][1] === data.id) { sh.getRange(i+1,7).setValue(data.status === 'rejected' ? 'rejected' : 'approved'); return json_({ok:true}); }
      return json_({ok:false,error:'not_found'});
    } else if (data.action === 'upsert_product') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const p = data.product || {};
      const id = clean_(p.id,60) || ('p'+Date.now());
      const row = [id,clean_(p.name,150),clean_(p.cat,40)||'hoodies',clean_(p.group,40)||'nouveau',clean_(p.label,100),clean_(p.badge,60),Number(p.price)||0,clean_(p.img,500),clean_(p.sizes,80)||'S,M,L,XL',clean_(p.desc,600),clean_(p.view,60)||'VUE AVANT',Number(p.stock)||0,['published','draft'].includes(p.status)?p.status:'draft',Number(p.sort)||99];
      const sh = sheet_('Products'); const values = sh.getDataRange().getValues();
      for (let i=1;i<values.length;i++) if (String(values[i][0]) === id) { sh.getRange(i+1,1,1,row.length).setValues([row]); return json_({ok:true,id:id}); }
      sh.appendRow(row); return json_({ok:true,id:id});
    } else if (data.action === 'delete_product') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      return json_({ok:deleteRowBy_('Products',0,data.id)});
    } else if (data.action === 'publish_message') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const id = Utilities.getUuid();
      sheet_('Messages').appendRow([now,id,clean_(data.text,300),'published']);
      return json_({ok:true,id:id});
    } else if (data.action === 'delete_message') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      return json_({ok:deleteRowBy_('Messages',1,data.id)});
    } else if (data.action === 'seed_products') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const sh = sheet_('Products');
      if (sh.getLastRow() < 2) SEED_PRODUCTS.forEach(r => sh.appendRow(r));
      return json_({ok:true,count:rows_('Products').length});
    } else {
      return json_({ok:false,error:'unknown_action'});
    }
    return json_({ok:true});
  } catch (err) { return json_({ok:false,error:String(err)}); }
}

function doGet(e) {
  const action = (e.parameter.action || '');
  if (action === 'post') {
    try { return handle_(JSON.parse(e.parameter.payload || '{}')); }
    catch (err) { return json_({ok:false,error:String(err)}); }
  }
  if (action === 'public') {
    const comments = rows_('Comments').filter(r=>r.status==='approved').slice(-50).reverse()
      .map(r=>({timestamp:r.timestamp,id:r.id,name:r.name,product:r.product,rating:r.rating,comment:r.comment}));
    const likes = {};
    rows_('Likes').forEach(r=>{ likes[r.product]=(likes[r.product]||0)+1; });
    const products = rows_('Products').filter(r=>r.status==='published')
      .sort((a,b)=>(Number(a.sort)||99)-(Number(b.sort)||99))
      .map(r=>({id:r.id,name:r.name,cat:r.cat,group:r.group,label:r.label,badge:r.badge,price:Number(r.price)||0,img:r.img,sizes:String(r.sizes||'S,M,L,XL').split(',').map(s=>s.trim()).filter(Boolean),desc:r.desc,view:r.view,stock:Number(r.stock)||0,status:r.status}));
    const messages = rows_('Messages').filter(r=>r.status==='published').slice(-5).reverse()
      .map(r=>({timestamp:r.timestamp,id:r.id,text:r.text}));
    return json_({ok:true,comments:comments,likes:likes,products:products,messages:messages});
  }
  if (action === 'admin') {
    if (!isAdmin_(e.parameter.key)) return json_({ok:false,error:'unauthorized'});
    return json_({ok:true,
      visits: rows_('Visits').slice(-2000),
      leads: rows_('Leads').slice(-1000),
      likes: rows_('Likes').slice(-2000),
      comments: rows_('Comments').slice(-500).reverse(),
      sales: rows_('Sales').slice(-1000),
      orders: rows_('Orders').slice(-1000).reverse(),
      products: rows_('Products').sort((a,b)=>(Number(a.sort)||99)-(Number(b.sort)||99)),
      messages: rows_('Messages').slice(-100).reverse()
    });
  }
  return json_({ok:true,service:'PS Collections data API v3'});
}
