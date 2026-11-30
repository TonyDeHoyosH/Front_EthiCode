'use client';
import { useEffect, useRef, useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { ApiError, api } from '../lib/api';
import type { Page, Source } from '../lib/types';
export function useResource<T>(path: string | null, revision = 0) {
  const [state, setState] = useState<{data?: T; error?: unknown; loading: boolean}>({ loading: !!path });
  useEffect(() => { if (!path) { setState({ loading: false }); return; } const controller = new AbortController(); setState({ loading: true }); api.get<T>(path, controller.signal).then(data => { if (!controller.signal.aborted) setState({ data, loading: false }); }).catch(error => { if (!controller.signal.aborted) setState({ error, loading: false }); }); return () => controller.abort(); }, [path, revision]);
  return state;
}
export function Failure({error}: {error: unknown}) {
  if (!error) return null;
  return <div className="api-error" role="alert"><strong>{error instanceof Error ? error.message : 'No se pudo completar la operación.'}</strong>{error instanceof ApiError && <>{error.details.map((d,i) => <p key={i}>{d.field ? `${d.field}: ` : ''}{d.issue}</p>)}{error.retryAfter !== undefined && <p>Intenta nuevamente en {error.retryAfter} segundos.</p>}{error.requestId && <small>Código de soporte: {error.requestId}</small>}</>}</div>;
}
export function Resource<T>({state, children}: {state: {data?: T; error?: unknown; loading: boolean}; children: (data:T)=>ReactNode}) {
  if (state.loading) return <p role="status" className="info">Cargando…</p>;
  if (state.error) return <Failure error={state.error}/>;
  return state.data === undefined ? null : <>{children(state.data)}</>;
}
export function Field({label,...props}: {label:string}&InputHTMLAttributes<HTMLInputElement>) { return <label>{label}<input {...props}/></label>; }
export function SubmitForm({onSave,children,className='inline-form'}: {onSave:(data:FormData)=>Promise<unknown>;children:ReactNode;className?:string}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState<unknown>(); const lock=useRef(false);
  return <form className={className} onSubmit={async e=>{e.preventDefault();if(lock.current)return;const data=new FormData(e.currentTarget);lock.current=true;setBusy(true);setError(undefined);try{await onSave(data);}catch(err){setError(err);}finally{lock.current=false;setBusy(false);}}}><fieldset disabled={busy} className="form-fields">{children}</fieldset><Failure error={error}/>{busy&&<p role="status">Guardando…</p>}</form>;
}
export function Action({run,children,className='',disabled=false}: {run:()=>Promise<unknown>;children:ReactNode;className?:string;disabled?:boolean}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState<unknown>();const lock=useRef(false);
  return <span className="action-control"><button type="button" disabled={disabled||busy} className={className} onClick={async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError(undefined);try{await run();}catch(e){setError(e);}finally{lock.current=false;setBusy(false);}}}>{busy?'Procesando…':children}</button><Failure error={error}/></span>;
}
export const text = (data:FormData,key:string)=>String(data.get(key)??'').trim();
export function date(value?:string|null) { return value?new Date(value).toLocaleString('es-MX',{timeZone:'America/Mexico_City',dateStyle:'medium',timeStyle:'short'}):'Sin fecha'; }
export function Sources({sources=[]}: {sources?:Source[]}) { return <div className="sources">{sources.map((s,i)=><a key={i} href={/^https:\/\//i.test(s.url)?s.url:undefined} target="_blank" rel="noopener noreferrer">{s.label}</a>)}</div>; }
export function Pager({page,setPage,data}: {page:number;setPage:(n:number)=>void;data?:Page<unknown>}) {return <div className="actions pagination"><button disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button><span>Página {page}{data?` de ${Math.max(1,Math.ceil(data.total/data.pageSize))}`:''}</span><button disabled={!data||page*data.pageSize>=data.total} onClick={()=>setPage(page+1)}>Siguiente</button></div>;}
export const labels:Record<string,string>={student:'Estudiante',teacher:'Profesor',admin:'Administrador',lesson:'Lectura',quiz:'Cuestionario',exercise:'Ejercicio',pending:'Pendiente',in_progress:'En curso',submitted:'Entregado',graded:'Calificado',accredited:'Acreditado',completed:'Completada',draft:'Borrador',published:'Publicado',archived:'Archivado',active:'Activo',suspended:'Suspendido',closed:'Cerrado',received:'Recibida',in_review:'En revisión',resolved:'Resuelta',rejected:'Rechazada',access:'Acceso',rectification:'Rectificación',cancellation:'Cancelación',opposition:'Oposición',revocation:'Revocación',portability:'Portabilidad'};
