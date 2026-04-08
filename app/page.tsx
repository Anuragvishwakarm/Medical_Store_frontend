'use client'
import { useEffect, useState, useRef } from 'react'
import { medicinesApi, ordersApi, invoiceUrl } from '@/lib/api'
import {
  Search, ShoppingCart, Plus, Minus, Trash2,
  Printer, CheckCircle, X, Package, Zap,
  User, Phone, Stethoscope, Tag,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Medicine {
  id: number; name: string; generic_name: string; category: string
  total_available_units: number; units_per_strip: number
  unit_label: string; gst_rate: number; nearest_expiry_date: string | null
}
interface CartItem {
  medicine: Medicine; sellMode: 'units' | 'strips'
  inputQty: number; discType: 'pct' | 'rs'; discValue: number
}

const toUnits = (item: CartItem) =>
  item.sellMode === 'strips' ? item.inputQty * item.medicine.units_per_strip : item.inputQty

const maxInput = (item: CartItem) =>
  item.sellMode === 'strips'
    ? Math.floor(item.medicine.total_available_units / item.medicine.units_per_strip)
    : item.medicine.total_available_units

function openPickingSlip(items: CartItem[], customer: string, orderNo: string) {
  const rows = items.map((item, i) => {
    const units = toUnits(item)
    const strips = Math.ceil(units / (item.medicine.units_per_strip || 1))
    return `<tr><td>${i+1}</td><td><strong>${item.medicine.name}</strong><br><small>${item.medicine.generic_name||''}</small></td><td style="text-align:center">${units}</td><td style="text-align:center">${item.medicine.unit_label}</td><td style="text-align:center">${strips}</td><td style="text-align:center"><span style="display:inline-block;width:16px;height:16px;border:2px solid #333;border-radius:3px"></span></td></tr>`
  }).join('')
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;padding:16px;font-size:13px}.header{border-bottom:3px solid #111;padding-bottom:10px;margin-bottom:12px;display:flex;justify-content:space-between}.title{font-size:20px;font-weight:900;text-transform:uppercase}.meta{text-align:right;font-size:11px;line-height:1.8}table{width:100%;border-collapse:collapse}th{background:#111;color:#fff;padding:7px 10px;font-size:10px;text-transform:uppercase;text-align:left}td{padding:8px 10px;border-bottom:1px solid #e5e7eb}tr:nth-child(even) td{background:#f9f9f9}.footer{margin-top:16px;padding-top:10px;border-top:1px dashed #ccc;font-size:10px;color:#999;display:flex;justify-content:space-between}@media print{@page{size:A5;margin:6mm}body{padding:0}}</style></head><body>
  <div class="header"><div><div class="title">📦 Picking Slip</div><div style="font-size:11px;color:#555">Collect medicines from shelves</div></div><div class="meta"><div>Order: <strong>${orderNo}</strong></div><div>Customer: <strong>${customer||'Walk-in'}</strong></div><div>Time: <strong>${new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</strong></div></div></div>
  <table><thead><tr><th>#</th><th>Medicine</th><th>Units</th><th>Unit</th><th>Strips</th><th>✓</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="footer"><span>Total: <strong>${items.length} medicines · ${items.reduce((s,i)=>s+toUnits(i),0)} units</strong></span><span>⚠️ Check expiry</span></div>
  <script>window.onload=()=>window.print()</script></body></html>`
  const w = window.open('','_blank','width=600,height=700')
  if(w){w.document.write(html);w.document.close()}
}

const CAT_COLOR: Record<string,string> = {
  Tablet:'bg-blue-100 text-blue-700',Capsule:'bg-purple-100 text-purple-700',
  Syrup:'bg-amber-100 text-amber-700',Injection:'bg-red-100 text-red-700',
  Ointment:'bg-green-100 text-green-700',Drops:'bg-cyan-100 text-cyan-700',Powder:'bg-orange-100 text-orange-700',
}

function calcDisc(item: CartItem, unitPrice: number) {
  const gross = toUnits(item) * unitPrice
  return item.discType === 'pct' ? Math.min(gross, gross * (item.discValue/100)) : Math.min(gross, item.discValue)
}

export default function POSPage() {
  const [medicines,setMedicines] = useState<Medicine[]>([])
  const [filtered,setFiltered]   = useState<Medicine[]>([])
  const [search,setSearch]       = useState('')
  const [cart,setCart]           = useState<CartItem[]>([])
  const [customer,setCustomer]   = useState('')
  const [phone,setPhone]         = useState('')
  const [doctor,setDoctor]       = useState('')
  const [orderDisc,setOrderDisc] = useState(0)
  const [loading,setLoading]     = useState(true)
  const [placing,setPlacing]     = useState(false)
  const [step,setStep]           = useState<'pos'|'success'>('pos')
  const [lastOrder,setLastOrder] = useState<any>(null)
  const [pickingDone,setPickingDone] = useState(false)
  const [showCart,setShowCart]   = useState(false)  // mobile cart toggle
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    medicinesApi.list({limit:1000}).then(r=>{setMedicines(r.data);setFiltered(r.data)}).catch(()=>{}).finally(()=>setLoading(false))
    searchRef.current?.focus()
  },[])

  useEffect(()=>{
    const q=search.trim().toLowerCase()
    setFiltered(!q?medicines:medicines.filter(m=>m.name.toLowerCase().includes(q)||(m.generic_name||'').toLowerCase().includes(q)||(m.category||'').toLowerCase().includes(q)))
  },[search,medicines])

  const addToCart=(med:Medicine)=>{
    if(med.total_available_units<=0){toast.error('Out of stock');return}
    setCart(prev=>{
      const ex=prev.find(i=>i.medicine.id===med.id)
      if(ex){
        if(ex.inputQty>=med.total_available_units){toast.error('Max stock');return prev}
        return prev.map(i=>i.medicine.id===med.id?{...i,inputQty:i.inputQty+1}:i)
      }
      toast.success(`${med.name} added`,{duration:800,icon:'✅'})
      return [...prev,{medicine:med,sellMode:'units',inputQty:1,discType:'pct',discValue:0}]
    })
  }

  const setInputQty=(id:number,qty:number)=>{
    if(qty<1){setCart(p=>p.filter(i=>i.medicine.id!==id));return}
    setCart(prev=>prev.map(i=>{
      if(i.medicine.id!==id)return i
      const units=i.sellMode==='strips'?qty*i.medicine.units_per_strip:qty
      if(units>i.medicine.total_available_units){toast.error('Not enough stock');return i}
      return{...i,inputQty:qty}
    }))
  }

  const setSellMode=(id:number,mode:'units'|'strips')=>{
    setCart(prev=>prev.map(i=>{
      if(i.medicine.id!==id)return i
      const currentUnits=toUnits(i)
      const newQty=mode==='strips'?Math.max(1,Math.floor(currentUnits/i.medicine.units_per_strip)):currentUnits
      return{...i,sellMode:mode,inputQty:newQty}
    }))
  }

  const setItemDisc=(id:number,type:'pct'|'rs',value:number)=>
    setCart(prev=>prev.map(i=>i.medicine.id===id?{...i,discType:type,discValue:Math.max(0,value)}:i))

  const clearAll=()=>{setCart([]);setCustomer('');setPhone('');setDoctor('');setOrderDisc(0)}
  const unitPrice=(med:Medicine)=>med.units_per_strip>0?10/med.units_per_strip:1

  const subtotal    = cart.reduce((s,i)=>s+toUnits(i)*unitPrice(i.medicine),0)
  const itemDiscAmt = cart.reduce((s,i)=>s+calcDisc(i,unitPrice(i.medicine)),0)
  const orderDiscAmt= (subtotal-itemDiscAmt)*(orderDisc/100)
  const totalDisc   = itemDiscAmt+orderDiscAmt
  const gstAmt      = (subtotal-totalDisc)*0.12
  const grandTotal  = subtotal-totalDisc+gstAmt

  const placeOrder=async()=>{
    if(cart.length===0){toast.error('Cart is empty');return}
    setPlacing(true)
    try{
      const draft=await ordersApi.create({
        walk_in_name:customer.trim()||'Walk-in Customer',
        walk_in_phone:phone.trim()||null,
        doctor_name:doctor.trim()||null,
        discount_percent:orderDisc,
        items:cart.map(i=>{
          const up=unitPrice(i.medicine);const units=toUnits(i)
          const gross=units*up;const disc=calcDisc(i,up)
          const pct=gross>0?(disc/gross)*100:0
          return{medicine_id:i.medicine.id,quantity_units:units,discount_percent:parseFloat(pct.toFixed(2))}
        }),
      })
      const confirmed=await ordersApi.confirm(draft.data.id,{initial_payment:0,payment_mode:'cash'})
      setLastOrder(confirmed.data);setStep('success');setPickingDone(false);setShowCart(false)
    }catch(e:any){
      const d=e?.response?.data?.detail
      toast.error(typeof d==='string'?d:Array.isArray(d)?d.map((x:any)=>x.msg).join(', '):'Order failed',{duration:4000})
    }finally{setPlacing(false)}
  }

  const handleNewCustomer=()=>{clearAll();setStep('pos');setLastOrder(null);setTimeout(()=>searchRef.current?.focus(),100)}

  /* ══ SUCCESS ══════════════════════════════════════════════ */
  if(step==='success'&&lastOrder) return(
    <div className="min-h-full flex items-start justify-center sm:pt-8 bg-slate-50">
      <div className="w-full max-w-lg space-y-3 p-2 sm:p-0">
        <div className="card p-5 text-center">
          <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle size={24} className="text-emerald-600"/>
          </div>
          <h2 className="text-base font-bold text-slate-800">Order Confirmed!</h2>
          <p className="text-xs text-slate-400 mt-1 font-mono text-ellipsis overflow-hidden">{lastOrder.order_number}</p>
          <div className="mt-3 bg-slate-50 rounded-xl p-3 grid grid-cols-3 gap-2 text-sm">
            <div><p className="text-xs text-slate-400">Customer</p><p className="font-semibold truncate">{customer||'Walk-in'}</p></div>
            <div><p className="text-xs text-slate-400">Items</p><p className="font-semibold">{cart.length}</p></div>
            <div><p className="text-xs text-slate-400">Total</p><p className="font-semibold text-primary-600">₹{Number(lastOrder.total_amount).toLocaleString('en-IN')}</p></div>
          </div>
        </div>

        <div className={`card p-4 border-2 transition-all ${pickingDone?'border-emerald-400 bg-emerald-50':'border-amber-300 bg-amber-50'}`}>
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs ${pickingDone?'bg-emerald-500':'bg-amber-500'}`}>{pickingDone?'✓':'1'}</div>
            <div><p className="font-semibold text-sm">Picking List — Staff</p><p className="text-xs text-slate-500">Collect from shelves</p></div>
          </div>
          <div className="bg-white rounded-lg border border-amber-200 divide-y mb-3 max-h-36 overflow-y-auto">
            {cart.map(item=>{const units=toUnits(item);const strips=Math.ceil(units/(item.medicine.units_per_strip||1));return(
              <div key={item.medicine.id} className="flex items-center justify-between px-3 py-2">
                <div><p className="text-xs font-semibold">{item.medicine.name}</p><p className="text-[10px] text-slate-400">{item.medicine.generic_name}</p></div>
                <div className="text-right"><p className="text-sm font-bold">{item.sellMode==='strips'?`${item.inputQty} Strips`:`${units} ${item.medicine.unit_label}`}</p><p className="text-[10px] text-slate-400">{units} units · {strips} strips</p></div>
              </div>
            )})}
          </div>
          <div className="flex gap-2">
            <button onClick={()=>openPickingSlip(cart,customer||'Walk-in',lastOrder?.order_number)} className="flex-1 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg py-2.5 font-semibold text-sm transition">
              <Printer size={14}/> Print Picking List
            </button>
            <button onClick={()=>setPickingDone(true)} className={`px-3 rounded-lg text-sm font-semibold transition ${pickingDone?'bg-emerald-500 text-white':'bg-white border-2 border-emerald-400 text-emerald-600'}`}>
              {pickingDone?'✓ Done':'Mark Done'}
            </button>
          </div>
        </div>

        <div className={`card p-4 border-2 transition-all ${!pickingDone?'opacity-50 pointer-events-none border-slate-200':'border-primary-400 bg-primary-50'}`}>
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs ${pickingDone?'bg-primary-500':'bg-slate-400'}`}>2</div>
            <div><p className="font-semibold text-sm">Invoice — Customer</p><p className="text-xs text-slate-500">Print after collecting medicines</p></div>
          </div>
          <button onClick={()=>lastOrder&&window.open(invoiceUrl(lastOrder.id),'_blank')} className="w-full flex items-center justify-center gap-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg py-2.5 font-semibold text-sm transition shadow-md">
            <Printer size={14}/> Print Invoice (A4)
          </button>
        </div>

        <button onClick={handleNewCustomer} className="w-full bg-slate-800 hover:bg-slate-700 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2 transition">
          <Zap size={14}/> Next Customer →
        </button>
      </div>
    </div>
  )

  /* ══ POS SCREEN ════════════════════════════════════════════ */
  return(
    <div className="flex flex-col lg:flex-row h-full gap-3 overflow-hidden -m-3 sm:-m-4 md:-m-6 p-3 sm:p-4">

      {/* ── Medicine Catalog ─────────────────────────── */}
      <div className={`flex flex-col min-w-0 overflow-hidden ${showCart?'hidden lg:flex':'flex'} flex-1`}>
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
          <input ref={searchRef} value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search medicine… e.g. Ciplox 500"
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100 focus:outline-none shadow-sm transition"
            autoComplete="off"/>
          {search&&<button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={14}/></button>}
        </div>

        <div className="flex items-center justify-between mb-2 px-1">
          <p className="text-xs text-slate-400">
            {loading?'Loading…':<><span className="text-slate-700 font-semibold">{filtered.length}</span> medicines</>}
            {search&&<span className="text-primary-500 ml-1">for "{search}"</span>}
          </p>
          {/* Mobile cart button */}
          {cart.length>0&&(
            <button onClick={()=>setShowCart(true)} className="lg:hidden flex items-center gap-1.5 bg-primary-500 text-white rounded-lg px-3 py-1.5 text-xs font-bold">
              <ShoppingCart size={12}/> Cart ({cart.length}) · ₹{grandTotal.toFixed(0)}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {loading?(
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
              {Array.from({length:8}).map((_,i)=><div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse"/>)}
            </div>
          ):filtered.length===0?(
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <Package size={32} className="mb-2 opacity-40"/><p className="text-sm">No medicine found</p>
            </div>
          ):(
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
              {filtered.map(med=>{
                const inCart=cart.find(i=>i.medicine.id===med.id)
                const noStock=med.total_available_units<=0
                const catStyle=CAT_COLOR[med.category]||'bg-slate-100 text-slate-600'
                return(
                  <button key={med.id} onClick={()=>!noStock&&addToCart(med)} disabled={noStock}
                    className={`relative text-left p-2.5 rounded-xl border-2 transition-all duration-150 active:scale-95
                      ${noStock?'bg-slate-50 border-slate-100 opacity-40 cursor-not-allowed':inCart?'bg-primary-50 border-primary-400 shadow-md':'bg-white border-slate-200 hover:border-primary-300 hover:shadow-md'}`}>
                    {inCart&&(
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary-500 text-white text-xs rounded-full flex items-center justify-center font-bold shadow-sm z-10">
                        {inCart.sellMode==='strips'?`${inCart.inputQty}S`:inCart.inputQty}
                      </div>
                    )}
                    <span className={`text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md ${catStyle}`}>{med.category||'Med'}</span>
                    <p className="font-semibold text-slate-800 text-xs sm:text-sm mt-1 leading-tight line-clamp-2">{med.name}</p>
                    {med.generic_name&&<p className="text-[10px] text-slate-400 mt-0.5 truncate hidden sm:block">{med.generic_name}</p>}
                    <p className={`text-xs font-semibold mt-1.5 ${noStock?'text-red-500':med.total_available_units<=10?'text-amber-500':'text-emerald-600'}`}>
                      {noStock?'✗ Out of stock':`${med.total_available_units} ${med.unit_label}s`}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Cart ─────────────────────────────────────── */}
      <div className={`
        flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden
        ${showCart?'flex':'hidden lg:flex'}
        w-full lg:w-80 lg:flex-shrink-0
        fixed lg:relative inset-0 lg:inset-auto z-20 lg:z-auto
      `}>
        <div className="bg-slate-800 px-4 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart size={15} className="text-white"/>
            <span className="text-white font-semibold text-sm">Order Cart</span>
            {cart.length>0&&<span className="bg-primary-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">{cart.length}</span>}
          </div>
          <div className="flex items-center gap-2">
            {cart.length>0&&<button onClick={clearAll} className="text-slate-400 hover:text-red-400 transition"><Trash2 size={13}/></button>}
            {/* Mobile back button */}
            <button onClick={()=>setShowCart(false)} className="lg:hidden text-slate-400 hover:text-white transition"><X size={16}/></button>
          </div>
        </div>

        {/* Customer */}
        <div className="bg-slate-50 border-b border-slate-100 px-3 py-2 space-y-1.5 flex-shrink-0">
          {[{icon:User,ph:'Customer name (optional)',val:customer,set:setCustomer},
            {icon:Phone,ph:'Phone number',val:phone,set:setPhone},
            {icon:Stethoscope,ph:'Doctor name',val:doctor,set:setDoctor}
          ].map(({icon:Icon,ph,val,set})=>(
            <div key={ph} className="flex items-center gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-slate-200">
              <Icon size={12} className="text-slate-400 flex-shrink-0"/>
              <input value={val} onChange={e=>set(e.target.value)} placeholder={ph}
                className="flex-1 text-xs bg-transparent outline-none placeholder-slate-400 text-slate-700"/>
            </div>
          ))}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {cart.length===0?(
            <div className="h-full flex flex-col items-center justify-center text-slate-300 py-10">
              <ShoppingCart size={32} className="mb-3 opacity-40"/><p className="text-sm">Cart is empty</p>
            </div>
          ):(
            <div className="divide-y divide-slate-100">
              {cart.map(item=>{
                const units=toUnits(item);const strips=Math.ceil(units/(item.medicine.units_per_strip||1))
                const discAmt=calcDisc(item,unitPrice(item.medicine));const mQ=maxInput(item)
                return(
                  <div key={item.medicine.id} className="px-3 py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div><p className="text-xs font-semibold text-slate-800 leading-snug">{item.medicine.name}</p><p className="text-[10px] text-slate-400">{item.medicine.category}</p></div>
                      <button onClick={()=>setCart(p=>p.filter(i=>i.medicine.id!==item.medicine.id))} className="text-slate-200 hover:text-red-400 transition"><X size={13}/></button>
                    </div>

                    {/* Sell mode */}
                    <div className="flex rounded-lg overflow-hidden border-2 border-slate-200">
                      <button onClick={()=>setSellMode(item.medicine.id,'units')} className={`flex-1 py-1.5 text-xs font-bold transition ${item.sellMode==='units'?'bg-blue-500 text-white':'text-slate-400 hover:bg-slate-50'}`}>
                        Units ({item.medicine.unit_label})
                      </button>
                      <button onClick={()=>setSellMode(item.medicine.id,'strips')} className={`flex-1 py-1.5 text-xs font-bold transition ${item.sellMode==='strips'?'bg-purple-500 text-white':'text-slate-400 hover:bg-slate-50'}`}>
                        Strips ({item.medicine.units_per_strip}/s)
                      </button>
                    </div>

                    {/* Qty */}
                    <div className="flex items-center gap-1.5">
                      <button onClick={()=>setInputQty(item.medicine.id,item.inputQty-1)} className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-red-100 hover:text-red-600 flex items-center justify-center"><Minus size={11}/></button>
                      <input type="number" min={1} max={mQ} value={item.inputQty} onChange={e=>setInputQty(item.medicine.id,Math.max(1,parseInt(e.target.value)||1))}
                        className="flex-1 text-center text-sm font-bold border border-slate-200 rounded-lg py-1 focus:outline-none focus:border-primary-400"/>
                      <button onClick={()=>setInputQty(item.medicine.id,item.inputQty+1)} className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.sellMode==='strips'?'bg-purple-100 text-purple-600':'bg-blue-100 text-blue-600'}`}><Plus size={11}/></button>
                    </div>

                    {/* Conversion */}
                    <p className={`text-center text-[10px] py-1 rounded-lg font-medium ${item.sellMode==='strips'?'bg-purple-50 text-purple-600':'bg-blue-50 text-blue-600'}`}>
                      {item.sellMode==='strips'?`${item.inputQty} strips = ${units} ${item.medicine.unit_label}s`:`${units} ${item.medicine.unit_label}s = ${strips} strips`}
                      <span className="text-slate-400 ml-1">(max {mQ})</span>
                    </p>

                    {/* Discount */}
                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1"><Tag size={10} className="text-orange-500"/><span className="text-[10px] font-semibold text-orange-600 uppercase">Discount</span></div>
                        {discAmt>0&&<span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded-full">−₹{discAmt.toFixed(2)}</span>}
                      </div>
                      <div className="flex rounded-lg overflow-hidden border border-orange-300 bg-white">
                        <button onClick={()=>setItemDisc(item.medicine.id,'pct',item.discValue)} className={`flex-1 py-1.5 text-xs font-bold transition ${item.discType==='pct'?'bg-primary-500 text-white':'text-slate-500'}`}>% Percent</button>
                        <button onClick={()=>setItemDisc(item.medicine.id,'rs',item.discValue)} className={`flex-1 py-1.5 text-xs font-bold transition ${item.discType==='rs'?'bg-primary-500 text-white':'text-slate-500'}`}>₹ Rupees</button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500 w-5 text-center">{item.discType==='pct'?'%':'₹'}</span>
                        <input type="number" min={0} max={item.discType==='pct'?100:undefined} value={item.discValue||''} placeholder={item.discType==='pct'?'0–100':'Amount'}
                          onChange={e=>setItemDisc(item.medicine.id,item.discType,parseFloat(e.target.value)||0)}
                          className="flex-1 text-sm font-semibold text-center border border-slate-200 rounded-lg py-1 focus:outline-none focus:border-primary-400 bg-white"/>
                        {item.discValue>0&&<button onClick={()=>setItemDisc(item.medicine.id,item.discType,0)} className="text-[10px] text-slate-400 hover:text-red-500">Clear</button>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Summary + CTA */}
        {cart.length>0&&(
          <div className="border-t border-slate-100 p-3 space-y-2 flex-shrink-0">
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
              <Tag size={11} className="text-slate-400"/>
              <span className="text-xs text-slate-500">Order Discount</span>
              <div className="flex items-center gap-1 ml-auto">
                <input type="number" min={0} max={100} value={orderDisc} onChange={e=>setOrderDisc(Math.min(100,Math.max(0,Number(e.target.value))))}
                  className="w-12 text-center text-xs border border-slate-200 rounded-lg py-1 focus:outline-none"/>
                <span className="text-xs text-slate-400">%</span>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-2.5 space-y-1 text-xs">
              <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>~₹{subtotal.toFixed(2)}</span></div>
              {totalDisc>0&&<div className="flex justify-between text-emerald-600 font-semibold"><span>Total savings</span><span>−₹{totalDisc.toFixed(2)}</span></div>}
              <div className="flex justify-between text-amber-600"><span>GST</span><span>+₹{gstAmt.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-1.5 border-t border-slate-200">
                <span>Est. Total</span><span className="text-primary-600">~₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
            <button onClick={placeOrder} disabled={placing}
              className="w-full bg-primary-500 hover:bg-primary-600 active:scale-95 disabled:opacity-60 text-white rounded-xl py-3 font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary-200">
              {placing?<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Placing…</>:<><Zap size={15}/>Place Order</>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}