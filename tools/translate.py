import sys,re
M=''''kategorya'|'category'
Kulang ang kwarta.|Not enough cash.
s.date petsa,s.time oras,|s.date date,s.time time,
item,j.value->>'qty' gidaghanon,(j.value->>'price')/100.0 presyo,(j.value->>'qty')*(j.value->>'price')/100.0 kantidad|item,j.value->>'qty' qty,(j.value->>'price')/100.0 price,(j.value->>'qty')*(j.value->>'price')/100.0 amount
['sales', 'Halin']|['sales', 'Sales']
data-v="sales">Halin<|data-v="sales">Sales<
Halin sa tindahan|Store sales
Halin nga cash (|Cash sales (
+ Bag-ong halin|+ New sale
Bag-ong halin|New sale
Tanang halin|Total sales
Wala pay halin niining adlawa.|No sales recorded for this day.
>Gikansela<|>Cancelled<
(GIKANSELA)|(CANCELLED)
Kanselahon kini nga halin?|Cancel this sale?
Kanselahon kini nga halin|Cancel this sale
'Kanselahon'|'Cancel sale'
Magpabilin ang numero sa invoice, pero dili na siya iapil sa total.|The invoice number stays on record, but the sale is no longer counted in the total.
Sukli|Change
Salamat!|Thank you!
Dili kini opisyal nga BIR invoice.|This is not an official BIR invoice.
>Ipadala<|>Send<
? 'Bayad' : 'I-save ang'}|? 'Take payment' : 'Save'}
ask('Bayad ' +|ask('Payment ' +
Kwarta nga gihatag|Cash received
'Sakto'|'Exact'
'Kulang'|'Not enough'
Ngalan sa customer (pwede blanko)|Customer name (optional)
I-save ug ipakita ang invoice|Save and show invoice
Ngalan sa tindahan (sa invoice)|Store name (on invoices)
Ngalan sa tindahan|Store name
Address o numero (pwede blanko)|Address or phone (optional)
Mogawas kini sa taas sa matag invoice.|This is printed at the top of every invoice.
'Tanan'|'All'
Usba ang presyo sa |Change price of 
 ang usa ✎| each ✎
Unsang serbisyo?|Which service?
Regular nga hugas|Regular wash
Mga package (Premium Care)|Packages (Premium Care)
'Uban pa'|'Other'
>Kategorya<|>Category<
Usba pud sa listahan sa paninda|Also change it in the item list
<label>Presyo<|<label>Price<
Butangi og sakto nga ${label}.|Enter a valid ${label}.
Butangi og sakto nga ${l}.|Enter a valid ${l}.
Dili sakto ang ID.|Invalid ID.
Dili sakto ang petsa.|Invalid date.
Dili sakto ang klase.|Invalid type.
Dili sakto ang ${label}.|Invalid ${label}.
Dili sakto.|Invalid request.
Wala pa moabot kana nga petsa.|That date is in the future.
Daghan kaayong sayop. Sulayi balik human sa 15 minutos.|Too many wrong tries. Try again in 15 minutes.
Sayop ang PIN.|Wrong PIN.
Ang porsyento kay 0 hangtod 100.|The percentage must be 0 to 100.
Walay item.|No items.
Nabayran na kini. I-undo una ang sweldo.|This is already paid. Undo the pay first.
Walay bayran.|Nothing to pay.
Mas dako ang bawas kaysa sweldo.|The deduction is more than the pay.
Naay nausab sa listahan. Tan-awa balik ang total.|The list has changed. Check the total again.
Ang bag-ong PIN kay 6 ka numero.|The new PIN must be 6 digits.
Dako ra kaayo.|Too large.
Kinahanglan og PIN.|PIN required.
Wala makit-i|Not found
Naay problema sa server. Sulayi balik.|Server problem. Try again.
'wala pa' ELSE 'bayad na' END sweldo|'unpaid' ELSE 'paid' END pay_status
w.date petsa,w.time oras,p.name ngalan,w.vehicle sakyanan,w.note plaka,w.price/100.0 presyo,w.addon_total/100.0 dugang,w.pct porsyento,w.share/100.0 sa_boy|w.date date,w.time time,p.name name,w.vehicle vehicle,w.note plate,w.price/100.0 price,w.addon_total/100.0 extras,w.pct percent,w.share/100.0 boy_share
u.date petsa,p.name ngalan,'utang' klase,u.name item,u.qty gidaghanon,u.price/100.0 presyo,u.qty*u.price/100.0 kantidad|u.date date,p.name name,'debt' type,u.name item,u.qty qty,u.price/100.0 price,u.qty*u.price/100.0 amount
'bayad' ELSE 'bawas sa sweldo' END|'payment' ELSE 'deducted from pay' END
ORDER BY petsa,ngalan|ORDER BY date,name
'walay sulod'|'empty'
'ngalan'|'name'
'grupo'|'group'
'presyo'|'price'
'klase'|'type'
'sweldo'|'pay'
'bawas'|'deduction'
'bayad'|'payment'
'gidaghanon'|'quantity'
'oras'|'time'
'dugang'|'extra'
'plaka'|'plate'
'sakyanan'|'vehicle'
'kantidad'|'amount'
'presyo sa '|'price for '
}-${today()}.csv|}-${today()}.csv
wash ? 'carwash' : 'utang'}|wash ? 'carwash' : 'debts'}
Listahan ni Lola|Lola's Ledger
Kinahanglan og JavaScript.|JavaScript is required.
Nag-load…|Loading…
lang="ceb"|lang="en"
['Enero', 'Pebrero', 'Marso', 'Abril', 'Mayo', 'Hunyo', 'Hulyo', 'Agosto', 'Septiyembre', 'Oktubre', 'Nobyembre', 'Disyembre']|['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
['Dom', 'Lun', 'Mar', 'Miy', 'Huw', 'Biy', 'Sab']|['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
Walay signal. Wala pa na-save. Sulayi balik.|No signal. Not saved yet. Try again.
Naay problema.|Something went wrong.
['utang', 'Utang']|['utang', 'Debts']
['kwenta', 'Kwenta']|['kwenta', 'Reports']
['setup', 'Listahan']|['setup', 'Setup']
Ibutang ang 6 ka numero nga PIN|Enter your 6-digit PIN
>Sulod<|>Log in<
text=Sulod|text=Log in
Sulayi balik|Try again
Utang sa tindahan'|Store debts'
Utang sa tindahan|Store debt
Wala pay ngalan dinhi. Idugang ang una nga tawo.|No names here yet. Add the first person.
+ Dugang og tawo|+ Add person
Utang karon|Owes now
Mibayad si |Payment from 
Mibayad|Record payment
Utang sa una pa|Previous balance
Papasa ang bayad|Delete payment
Papasa ang |Delete 
'Papasa'|'Delete'
Papason?|Delete this?
bayad nga ${|payment of ${
Walay utang niining kinsenas.|No debts in this period.
Bawas sa sweldo|Deducted from pay
'Bayad'|'Payment'
Utang niining kinsenas|Added this period
Kinatibuk-an|Total owed
KINATIBUK-AN|TOTAL OWED
`UTANG: |`DEBT: 
Ipadala ang listahan|Send this list
I-print|Print
+ Utang|+ Add debt
Petsa sa papel|Date on the paper
Pangita og paninda|Search items
Pangita og sakyanan|Search vehicles
Pangita: |Search: 
"Pangita"|"Search"
Walay presyo|No price
+ Lain nga paninda|+ Other item
Lain nga paninda|Other item
Kuhaan ang |One less 
Dugangan ang |One more 
I-save ang bayad|Save payment
I-save ang |Save 
I-save|Save
Karong adlawa|Today
+ Nahugasan nga sakyanan|+ Add washed vehicle
ka sakyanan|vehicle(s)
Wala pa nabayran sa una|Unpaid from earlier days
'presyo ' +|'price ' +
Nahatag na|Paid
Nahatag |Paid 
Sweldo ${|Pay ${
Sweldo ₱|Pay ₱
, bawas sa utang |, debt deducted 
I-undo ang sweldo?|Undo this pay?
Mabalik ang sweldo sa wala pa nabayran, ug mabalik ang utang nga gibawas.|The washes go back to unpaid, and the deducted debt is added back.
I-undo|Undo
<span>Sweldo</span>|<span>Pay</span>
Walay utang|No debt
Swelduhan si |Pay 
Swelduhan|Pay now
Wala pay nahugasan niining adlawa.|No washes recorded for this day.
Kita sa car wash|Car wash income
Para sa boys|Boys' share
Mabilin kang Lola|Lola keeps
'Nahugasan'|'Washed vehicle'
Kinsa ang naghugas?|Who washed it?
+ Bag-o|+ New
Unsang sakyanan?|Which vehicle?
Ilisi|Change
>Dugang<|>Extras<
Presyo sa ${|Price for ${
>Oras<|>Time<
Plaka (kung gusto)|Plate (optional)
Para sa boy (|Boy's share (
+ Wala sa listahan|+ Not in the list
Hinumdomi kini nga presyo para sa |Remember this price for 
['karon', 'Karon'], ['kinsenas', 'Kinsenas'], ['bulan', 'Bulan']|['karon', 'Today'], ['kinsenas', 'Half-month'], ['bulan', 'Month']
<span>Kita (|<span>Income (
Matag boy|Per boy
>Tindahan<|>Store<
Bag-ong utang, |New debt, 
Nabayad nga cash|Paid in cash
Nabawas sa sweldo|Deducted from pay
Tanang utang karon|All debts now
Tanang utang|All debts
Car wash matag adlaw|Car wash per day
page('Listahan'|page('Setup'
page('Kwenta'|page('Reports'
Unsay usbon?|What do you want to change?
Mga tawo|People
Paninda ug presyo|Store items and prices
Sakyanan ug presyo|Vehicles and prices
Presyo kada klase sa sakyanan|Prices by vehicle type
Armor ug uban pang dugang sa hatian|Armor and other extras in the split
Armor ug uban pang dugang|Armor and other extras
Hatian sa boys|Boys' percentage
PIN ug backup|PIN and backup
Gamiton kini kung ang sakyanan walay kaugalingong presyo.|Used when a vehicle has no price of its own.
Pila ka porsyento sa boy?|What percent goes to the boy?
>Apil ang |>Include 
Ang mga nalista na dili mausab. Para ra sa sunod nga mga hugas.|Washes already recorded do not change. This applies to new ones only.
Karaan nga PIN|Current PIN
Bag-ong PIN (6 ka numero)|New PIN (6 digits)
Usba ang PIN|Change PIN
Backup (maablihan sa Excel o Sheets)|Backup (opens in Excel or Sheets)
data-v="utang">Utang<|data-v="utang">Debts<
Gawas sa app|Log out
+ Dugang|+ Add
(klase)|(by type)
Walay nakit-an.|Nothing found.
Balik|Back
aria-label="Una"|aria-label="Previous"
aria-label="Sunod"|aria-label="Next"
'Presyo (pwede blanko)'|'Price (can be blank)'
'Presyo'|'Price'
>Klase<|>Type<
>Ngalan<|>Name<
Asa siya?|Which group?
Tangtanga sa listahan|Remove from list
x ? 'Usba' : 'Dugang'|x ? 'Edit' : 'Add'
Na-save ang bayad|Payment saved
Na-save ang sweldo|Pay saved
Na-save ang ${|Saved ${
 para ni ${| for ${
Na-save|Saved
Tagpila ang usa?|Price each
'Ibutang'|'Add'
Pila ang gibayad?|How much was paid?
>Petsa<|>Date<
Mas dako kini kaysa utang.|That is more than the debt.
Naa pa siyay utang. Bayri una.|This person still owes money. Settle it first.
Sigurado? Pislita balik|Sure? Tap again
Natangtang|Removed
Nakopya. I-paste sa Messenger.|Copied. Paste it in Messenger.
Kopyaha|Copy this
'Sige'|'OK'
Pilia kinsa ang naghugas.|Choose who washed it.
Pila ang ibawas?|How much to deduct?
Ayaw ibawas|Do not deduct
Ihatag kaniya|Cash to hand over
Hangtod ra sa ${P(max)} ang pwede ibawas.|You can deduct up to ${P(max)} only.
Nausab na ang PIN|PIN changed
v.brand === 'Uban'|v.brand === 'Other'
>> text=Kwenta|>> text=Reports
>> text=Listahan|>> text=Setup
includes('Sayop')|includes('Wrong')'''
L=[l.split('|',1) for l in M.split('\n')]
L.sort(key=lambda x:-len(x[0]))
used=set()
for f in sys.argv[1:]:
    s=open(f).read()
    for a,b in L:
        if a in s: used.add(a)
        # apostrophes inside single-quoted JS strings
        s=s.replace("'"+a+"'","'"+b.replace("'","\\'")+"'") if "'" in b and "'" not in a else s
        s=s.replace(a,b)
    open(f,'w').write(s)
print('unused:',[a for a,_ in L if a not in used])
