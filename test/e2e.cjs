const {chromium,devices}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 5'],serviceWorkers:'block'});const p=await c.newPage();p.setDefaultTimeout(6000);
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
const shot=n=>p.screenshot({path:`${S}/${n}.png`});const txt=async s=>(await p.innerText(s)).replace(/\s+/g,' ');
const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);
await p.goto('http://localhost:8787/');await p.fill('[name=pin]','000000');await p.click('text=Log in');await p.waitForSelector('.err:not(:empty)');ok('bad pin',(await txt('.err')).includes('Wrong'));
await p.fill('[name=pin]','123456');await p.click('text=Log in');await p.waitForSelector('nav.tabs');await shot('1empty');
const add=async(n,boy)=>{if(boy)await p.click('.seg button:has-text("Car wash")');await p.click('text=+ Add person');await p.fill('dialog [name=name]',n);await p.click('dialog .go');await p.waitForSelector(`main b:has-text("${n}")`)};
await add('Paul');await add('Ana <b>x');await add('Mark',1);
await p.click('.seg button:has-text("Lot for")');await p.click('main b:has-text("Paul")');await p.click('main >> text=+ Add debt');
const tile=async(n,pr)=>{await p.click(`#prods .tile:has-text("${n}")`);if(pr){await p.fill('dialog [name=price]',pr);await p.click('dialog .go');await p.waitForSelector('dialog',{state:'hidden'})}};
await tile('Marlboro');await tile('Rice');await tile('Rice');await p.click('#cats >> text=Drinks');ok('category filter',(await p.locator('#prods .tile:has-text("Coke Mismo")').count())==1&&(await p.locator('#prods .tile:has-text("Piattos")').count())==0);await shot('10cat');
await p.click('#cats >> text=All');await tile('Humba');await p.click('.cp:has-text("Humba")');await p.fill('dialog [name=price]','60.50');await p.click('dialog .go');await p.waitForSelector('dialog',{state:'hidden'});await shot('2encode');
await p.reload();await p.waitForSelector('.cartbox');ok('cart survives reload',(await txt('.cartbox')).includes('100.50'));
await p.click('[data-a=saveutang]');await p.waitForSelector('text=Owes now');await shot('3paul');ok('paul total',(await txt('main')).includes('Owes now ₱100.50'));
await p.click('text=Record payment');await p.fill('dialog [name=price]','200');await p.click('dialog .go');await p.waitForSelector('dialog .err:not(:empty)');ok('overpay blocked',1);
await p.fill('dialog [name=price]','50');await p.click('dialog .go');await p.waitForSelector('text=Owes now ₱50.50').catch(()=>{});ok('after pay',(await txt('main')).includes('Owes now ₱50.50'));
// boy utang 80
await p.goto('http://localhost:8787/#/utang');await p.click('.seg button:has-text("Car wash")');await p.click('main b:has-text("Mark")');await p.click('main >> text=+ Add debt');await tile('Humba');await p.click('[data-a=saveutang]');await p.waitForSelector('text=Owes now');
await p.click('nav >> text=Car Wash');await p.waitForSelector('[data-a=newwash]');
const wash=async(q,pr,arm)=>{await p.click('[data-a=newwash]');await p.click('.chips >> text=Mark');await p.fill('[data-i=veh]',q);await p.click('#vehs .tile >> nth=0');if(pr)await p.fill('[data-i=wprice]',pr);if(arm){await p.click('.chips >> text=Armor');await p.fill('[data-i=waddp]',arm)}};
await wash('hilux',null,'50');ok('hilux share 40% of 210',(await txt('#wshare'))=='₱84');await shot('4wash');await p.click('[data-a=savewash]');await p.waitForSelector('text=Pay now');
await wash('navara','170');await p.click('[data-a=savewash]');await p.waitForSelector('b:has-text("Navara")');await shot('5day');ok('due 152',(await txt('main')).includes('Pay ₱152'));
await p.click('text=Pay now');await p.waitForSelector('#net');ok('net 91.50',(await txt('#net'))=='₱91.50');await shot('6pay');await p.click('dialog .go');await p.waitForSelector('text=Paid ₱91.50');await shot('7paid');
await p.click('text=Undo');await p.click('dialog .del');await p.waitForSelector('text=Pay now');ok('undo restores',(await txt('main')).includes('Store debt: ₱60.50'));
await p.click('text=Pay now');await p.click('text=Do not deduct');ok('no deduct',(await txt('#net'))=='₱152');await p.click('dialog .go');await p.waitForSelector('text=Paid ₱152');
await wash('vios');await p.click('.chips >> text=Premium Care Medium');await p.click('.chips >> text=Back to Zero');ok('package 799+250 at 40%',(await txt('#wshare'))=='₱419.60'&&(await txt('#rem'))=='');await shot('11pack');await p.click('[data-a=savewash]');await p.waitForSelector('b:has-text("Premium Care Medium")');
ok('vios price untouched',(await p.evaluate(()=>fetch('/api/boot').then(r=>r.json()))).vehicles.find(v=>v.model=='Vios').price===null);
await p.click('nav >> text=Reports');await p.waitForSelector('text=Per boy');await shot('8kwenta');
await p.click('nav >> text=Setup');for(const v of ['vehicles','types','pct','pin','packages','products']){await p.selectOption('select',v);await p.waitForTimeout(80);if(v=='vehicles')await shot('9veh')}
await shot('12items');
// walk-in sale with invoice
await p.click('nav >> text=Sales');await p.click('text=+ New sale');await p.click('#cats >> text=Drinks');await tile('Coke Mismo');await tile('Coke Mismo');await p.click('#cats >> text=Junk food');await tile('Piattos');await shot('13sale');
await p.click('[data-a=paysale]');await p.fill('dialog [name=price]','50');await p.click('dialog .go');await p.waitForSelector('dialog .err:not(:empty)');await p.click('dialog >> text=₱100');ok('change',(await txt('#chg'))=='₱40'&&!(await p.isVisible('dialog .err')));await p.fill('[name=cust]','Aling Nena');await shot('14cash');await p.click('dialog .go');await p.waitForSelector('.inv');
ok('invoice',/No\. 00001.*Aling Nena.*TOTAL ₱60 Cash ₱100 Change ₱40/.test(await txt('.inv')));await p.waitForTimeout(2600);await shot('15inv');await p.emulateMedia({media:'print'});await shot('16print');ok('print hides app',!(await p.isVisible('header.top'))&&!(await p.isVisible('nav.tabs'))&&!(await p.isVisible('[data-a=voidsale]')));await p.emulateMedia({media:'screen'});
await p.click('nav >> text=Sales');await p.waitForSelector('#sales');ok('day total',(await txt('#sales')).includes('Total sales ₱60'));await shot('17sales');
await p.click('nav >> text=Reports');await p.waitForSelector('text=Cash sales');ok('report sales',(await txt('main')).includes('Cash sales (1) ₱60'));
await p.click('nav >> text=Sales');await p.click('#sales .item');await p.click('[data-a=voidsale]');await p.click('dialog .del');await p.waitForSelector('text=(CANCELLED)');
await p.click('nav >> text=Setup');await p.selectOption('select','shop');await p.fill('[name=shop]',"Lola's \"Mart\"");await p.click('#set .go');await p.waitForTimeout(400);ok('shop name',(await p.evaluate(()=>fetch('/api/boot').then(r=>r.json()))).settings.shop_name=="Lola's \"Mart\"");
// API guards
const post=(u,d)=>p.evaluate(async([u,d])=>{const r=await fetch('/api/'+u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)});return r.status+' '+await r.text()},[u,d]);
const bt=await p.evaluate(()=>fetch('/api/boot').then(r=>r.json()));const mk=bt.people.find(x=>x.name=='Mark').id,t=bt.today;
await post('wash',{id:'wtest-1',person_id:mk,date:t,vehicle:'X',price:10000,addons:[]});await post('wash',{id:'wtest-1',person_id:mk,date:t,vehicle:'X',price:10000,addons:[]});
const pay=i=>post('payout',{id:i,person_id:mk,date:t,gross:4000,deduct:0,washes:['wtest-1']});const rr=await Promise.all([pay('pay-aaaa'),pay('pay-bbbb')]);ok('double payout: one wins '+rr.map(x=>x.slice(0,3)),rr.filter(x=>x.startsWith('200')).length==1);
const sale=i=>post('sale',{id:i,date:t,cash:5000,items:[{id:'aaaa1',name:'=x',qty:1,price:1000}]});const sr=await Promise.all(['sale-a','sale-b','sale-c','sale-a'].map(sale));const sl=await p.evaluate(t=>fetch('/api/sales?date='+t).then(r=>r.json()),t);ok('invoice numbers unique, void counted',sr.every(x=>x.startsWith('200'))&&sl.sales.map(x=>x.no).join()=='4,3,2,1'&&sl.sales[3].voided==1);
ok('export sales',(await p.evaluate(()=>fetch('/api/export?kind=sales').then(r=>r.text()))).includes('Coke Mismo'));
ok('future date',(await post('pay',{id:'xxxx1',person_id:mk,date:'2099-01-01',amount:5})).startsWith('400'));
ok('export',(await p.evaluate(()=>fetch('/api/export?kind=washes').then(r=>r.text()))).includes('Toyota Hilux'));
ok('export utang',(await p.evaluate(()=>fetch('/api/export?kind=utang').then(r=>r.text()))).includes('Marlboro'));
ok('hscroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('pin change',(await post('pin',{old:'123456',pin:'654321'})).startsWith('200')&&(await post('login',{pin:'123456'})).startsWith('403')&&(await post('login',{pin:'654321'})).startsWith('200'));
for(let i=0;i<7;i++)var last=await post('login',{pin:'111111'});ok('lockout',last.startsWith('429'));
console.log(errs);await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
