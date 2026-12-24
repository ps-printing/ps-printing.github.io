/**
 * PS PRINTING — Base de données Google Sheets
 * 1) Créez un Google Sheet privé.
 * 2) Extensions > Apps Script, collez ce code.
 * 3) Exécutez setup() une fois.
 * 4) Déployez en application Web : exécuter en tant que vous, accès "Tout le monde".
 * 5) Copiez l'URL /exec dans index.html et admin.html (CONFIG.apiUrl).
 * La clé admin est définie dans setup() via Script Properties : changez-la avant déploiement.
 */
const SHEETS = {
  Visits: ['timestamp','session_id','page','referrer','utm_source','utm_medium','utm_campaign','device','browser','os','language','screen','timezone'],
  Leads: ['timestamp','product','size','price','channel','session_id','page','device','browser','os'],
  Likes: ['timestamp','product','session_id','device','browser'],
  Comments: ['timestamp','id','name','product','rating','comment','status','session_id'],
  Sales: ['date','order_id','product','size','quantity','amount_eur','channel','status','city','notes'],
  Orders: ['timestamp','order_id','name','phone','city','message','amount_eur','status','channel','page','session_id','updated_at']
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(SHEETS[name]);
    sh.setFrozenRows(1);
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_KEY')) props.setProperty('ADMIN_KEY', 'CHANGEZ-CETTE-CLE-ADMIN');
  props.setProperty('SHEET_ID', ss.getId());
}

function sheet_(name) {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(v, max) { return String(v == null ? '' : v).slice(0, max || 500); }
function rows_(name) {
  const sh = sheet_(name); const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const head = values[0];
  return values.slice(1).map(r => Object.fromEntries(head.map((h,i)=>[h,r[i]])));
}
function isAdmin_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return expected && key && key === expected;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const now = new Date();
    if (data.action === 'visit') {
      sheet_('Visits').appendRow([now,clean_(data.session_id,80),clean_(data.page,300),clean_(data.referrer,300),clean_(data.utm_source,100),clean_(data.utm_medium,100),clean_(data.utm_campaign,100),clean_(data.device,50),clean_(data.browser,80),clean_(data.os,80),clean_(data.language,30),clean_(data.screen,30),clean_(data.timezone,60)]);
    } else if (data.action === 'lead') {
      sheet_('Leads').appendRow([now,clean_(data.product,150),clean_(data.size,10),clean_(data.price,30),clean_(data.channel,50),clean_(data.session_id,80),clean_(data.page,300),clean_(data.device,50),clean_(data.browser,80),clean_(data.os,80)]);
    } else if (data.action === 'like') {
      sheet_('Likes').appendRow([now,clean_(data.product,150),clean_(data.session_id,80),clean_(data.device,50),clean_(data.browser,80)]);
    } else if (data.action === 'comment') {
      const id = Utilities.getUuid();
      sheet_('Comments').appendRow([now,id,clean_(data.name,80),clean_(data.product,150),Math.max(1,Math.min(5,Number(data.rating)||5)),clean_(data.comment,1000),'pending',clean_(data.session_id,80)]);
      return json_({ok:true,id:id,status:'pending'});
    } else if (data.action === 'order') {
      if (!clean_(data.name,100) || clean_(data.phone,40).replace(/\D/g,'').length < 8 || !clean_(data.city,100)) return json_({ok:false,error:'missing_customer_details'});
      const orderId = clean_(data.order_id,60) || Utilities.getUuid();
      sheet_('Orders').appendRow([now,orderId,clean_(data.name,100),clean_(data.phone,40),clean_(data.city,100),clean_(data.message,2000),clean_(data.amount_eur,30),'En attente',clean_(data.channel,50)||'WhatsApp',clean_(data.page,300),clean_(data.session_id,80),now]);
      return json_({ok:true,order_id:orderId,status:'En attente'});
    } else if (data.action === 'update_order_status') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const allowed = ['En attente','Payé','Non payé','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
      if (!allowed.includes(data.status)) return json_({ok:false,error:'bad_status'});
      const sh = sheet_('Orders'); const values = sh.getDataRange().getValues();
      for (let i=1;i<values.length;i++) if (values[i][1] === data.order_id) { sh.getRange(i+1,8).setValue(data.status); sh.getRange(i+1,12).setValue(now); return json_({ok:true}); }
      return json_({ok:false,error:'not_found'});
    } else if (data.action === 'approve_comment') {
      if (!isAdmin_(data.key)) return json_({ok:false,error:'unauthorized'});
      const sh = sheet_('Comments'); const values = sh.getDataRange().getValues();
      for (let i=1;i<values.length;i++) if (values[i][1] === data.id) { sh.getRange(i+1,7).setValue(data.status === 'rejected' ? 'rejected' : 'approved'); return json_({ok:true}); }
      return json_({ok:false,error:'not_found'});
    } else {
      return json_({ok:false,error:'unknown_action'});
    }
    return json_({ok:true});
  } catch (err) { return json_({ok:false,error:String(err)}); }
}

function doGet(e) {
  const action = (e.parameter.action || '');
  if (action === 'public') {
    const comments = rows_('Comments').filter(r=>r.status==='approved').slice(-50).reverse()
      .map(r=>({timestamp:r.timestamp,name:r.name,product:r.product,rating:r.rating,comment:r.comment}));
    const likes = {};
    rows_('Likes').forEach(r=>{ likes[r.product]=(likes[r.product]||0)+1; });
    return json_({ok:true,comments:comments,likes:likes});
  }
  if (action === 'admin') {
    if (!isAdmin_(e.parameter.key)) return json_({ok:false,error:'unauthorized'});
    return json_({ok:true,
      visits: rows_('Visits').slice(-2000),
      leads: rows_('Leads').slice(-1000),
      likes: rows_('Likes').slice(-2000),
      comments: rows_('Comments').slice(-500).reverse(),
      sales: rows_('Sales').slice(-1000),
      orders: rows_('Orders').slice(-1000).reverse()
    });
  }
  return json_({ok:true,service:'PS Printing data API'});
}
