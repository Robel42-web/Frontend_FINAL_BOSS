import { useEffect, useState } from 'react';
import api from '../services/api';
const nuevo = () => ({ concepto: '', tipo: 'mano_obra', cantidad: '1', precio_unitario: '0' });
const dinero = n => Number(n).toLocaleString('es-MX', {style:'currency',currency:'MXN'});
export default function CotizacionPanel({ base, estado, taller = false, soloLectura = false, onCambio }) {
  const [cot, setCot] = useState(null);
  const [items, setItems] = useState([nuevo()]);
  const [impuestos, setImpuestos] = useState('0');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    setCargando(true); setError('');
    api.get(`${base}/cotizacion`, {signal:c.signal}).then(({data}) => setCot(data.cotizacion)).catch(e => {if (!c.signal.aborted) setError(e.response?.data?.message || 'No se pudo consultar la cotización.');}).finally(() => {if (!c.signal.aborted) setCargando(false);});
    return () => c.abort();
  }, [base, estado]);
  const enviar = async (e) => {
    e.preventDefault(); setOcupado(true); setError('');
    try { const {data} = await api.post(`${base}/cotizacion`, {detalles:items, impuestos, observaciones}); setCot(data.cotizacion); setItems([nuevo()]); setObservaciones(''); onCambio?.(); }
    catch(e) {setError(e.response?.data?.message || 'No se pudo enviar.');} finally {setOcupado(false);}
  };
  const decidir = async decision => {
    if (!window.confirm(decision === 'aprobada' ? '¿Autorizar esta reparación por el total indicado?' : '¿Rechazar esta cotización?')) return;
    setOcupado(true); setError('');
    try {const {data} = await api.post(`${base}/cotizaciones/${cot.id}/decision`, {decision}); setCot(data.cotizacion); onCambio?.();}
    catch(e) {setError(e.response?.data?.message || 'No se pudo registrar la decisión.');} finally {setOcupado(false);}
  };
  const editar = (i,k,v) => setItems(prev => prev.map((x,j) => i===j ? {...x,[k]:v}:x));
  return <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
    <h2 className="font-bold text-lg">Cotización y autorización</h2>
    {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
    {cargando ? <p>Consultando cotización...</p> : <>
    {cot ? <div className="space-y-2"><p className="font-semibold">Versión {cot.version} · {cot.estado}</p><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr><th>Concepto</th><th>Cantidad</th><th>Precio</th><th>Importe</th></tr></thead><tbody>{cot.detalles.map(d => <tr key={d.id}><td>{d.concepto}</td><td>{d.cantidad}</td><td>{dinero(d.precio_unitario)}</td><td>{dinero(d.importe)}</td></tr>)}</tbody></table></div><p>Subtotal: {dinero(cot.subtotal)}</p><p>Impuestos: {dinero(cot.impuestos)}</p><p className="font-bold">Total: {dinero(cot.total)}</p><p>{cot.observaciones}</p></div> : <p className="text-sm text-slate-500">Todavía no hay cotización.</p>}
    {!taller && !soloLectura && estado === 'esperando_autorizacion' && cot?.estado === 'enviada' && <div className="flex flex-wrap gap-3"><button disabled={ocupado} onClick={() => decidir('aprobada')} className="bg-emerald-700 text-white rounded-xl px-4 py-2">Autorizar reparación</button><button disabled={ocupado} onClick={() => decidir('rechazada')} className="border border-red-600 text-red-700 rounded-xl px-4 py-2">Rechazar cotización</button></div>}
    {taller && !soloLectura && ['en_diagnostico','esperando_autorizacion'].includes(estado) && !(estado === 'esperando_autorizacion' && cot?.estado === 'aprobada') && <form onSubmit={enviar} className="space-y-3 border-t pt-4"><h3 className="font-semibold">{cot ? 'Enviar nueva versión' : 'Crear y enviar cotización'}</h3>{items.map((d,i) => <div key={i} className="grid sm:grid-cols-2 gap-2 border rounded-xl p-3"><input aria-label="Concepto" required maxLength={150} placeholder="Concepto" value={d.concepto} onChange={e=>editar(i,'concepto',e.target.value)} className="border rounded p-2"/><select aria-label="Tipo" value={d.tipo} onChange={e=>editar(i,'tipo',e.target.value)} className="border rounded p-2"><option value="mano_obra">Mano de obra</option><option value="refaccion">Refacción</option><option value="otro">Otro</option></select><label>Cantidad<input required type="number" min="0.01" max="100" step="0.01" value={d.cantidad} onChange={e=>editar(i,'cantidad',e.target.value)} className="block w-full border rounded p-2"/></label><label>Precio unitario<input required type="number" min="0" max="100000" step="0.01" value={d.precio_unitario} onChange={e=>editar(i,'precio_unitario',e.target.value)} className="block w-full border rounded p-2"/></label>{items.length>1 && <button type="button" onClick={()=>setItems(prev=>prev.filter((_,j)=>j!==i))}>Eliminar concepto</button>}</div>)}<button type="button" disabled={items.length>=30} onClick={()=>setItems(prev=>[...prev,nuevo()])} className="border rounded p-2">Agregar concepto</button><label className="block">Impuestos (importe MXN)<input required type="number" min="0" max="100000" step="0.01" value={impuestos} onChange={e=>setImpuestos(e.target.value)} className="block border rounded p-2"/></label><textarea placeholder="Observaciones" maxLength={2000} value={observaciones} onChange={e=>setObservaciones(e.target.value)} className="w-full border rounded p-2"/><button disabled={ocupado} className="bg-brand-600 text-white rounded-xl px-4 py-2">Enviar al cliente</button></form>}
    </>}
  </section>;
}
