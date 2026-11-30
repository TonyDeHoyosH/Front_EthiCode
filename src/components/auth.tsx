'use client';
import {useEffect,useState} from 'react';
import {api} from '../lib/api';
import type {LegalDocument,User} from '../lib/types';
import {Field,SubmitForm,Resource,useResource,text} from './api-ui';

export function LegalText({documents}:{documents:LegalDocument[]}) {return <div>{documents.map(d=><details key={d.id} className="legal-document"><summary>{d.title} · {d.version}</summary><div className="plain-text">{d.body}</div></details>)}</div>;}
export function Auth({onLogin,onNorms,mode:initial='login'}:{onLogin:(user:User)=>void;onNorms:()=>void;mode?:string}) {
  const [mode,setMode]=useState(initial),[email,setEmail]=useState(''),[message,setMessage]=useState(''),[token,setToken]=useState('');
  const legal=useResource<{items:LegalDocument[]}>(mode==='register'?'/legal-documents':null);
  useEffect(()=>{const value=new URLSearchParams(location.hash.slice(1)).get('token');if(value){setToken(value);history.replaceState(null,'',location.pathname);}},[]);
  const titles:Record<string,string>={login:'Bienvenido a tu aula',register:'Crea tu cuenta',recover:'Recupera tu acceso',resend:'Reenviar verificación',verify:'Verifica tu correo',reset:'Elige una nueva contraseña'};
  return <div className="access-layout"><section><img className="access-logo" src="/brand/logo.png" alt="ETHI-CODE"/><h1>Ética que llevas<br/>a tu código.</h1><p>Aprende, cuestiona y toma decisiones responsables al desarrollar software.</p><img className="access-ethi" src="/brand/ethi.png" alt="ETHI"/></section><div><SubmitForm key={mode} className="auth-form" onSave={async f=>{
    setMessage('');
    if(mode==='login'){const s=await api.login(email,String(f.get('password')));onLogin(s.user);return;}
    if(mode==='register'){
      if(!legal.data)throw new Error('Espera a que se carguen los documentos legales.');
      const number=text(f,'studentNumber');
      await api.post('/auth/register',{name:text(f,'name'),email,password:String(f.get('password')), ...(number&&email.toLowerCase().endsWith('@ids.upchiapas.edu.mx')?{studentNumber:number}:{}),acceptedDocumentIds:legal.data.items.map(d=>d.id),ageDeclaration:true,preferences:{notifications:f.has('notifications'),anonymousStatistics:f.has('anonymousStatistics')}});
      setMessage('Si los datos son válidos, recibirás un enlace para verificar tu cuenta. Revisa tu correo.');setMode('login');return;
    }
    if(mode==='verify'||mode==='reset'){
      if(!token)throw new Error('Falta el enlace de tu correo. Solicita uno nuevo desde Acceso.');
      await api.post(mode==='verify'?'/auth/verify-email':'/auth/reset-password',mode==='verify'?{token}:{token,newPassword:String(f.get('password'))});setToken('');setMode('login');setMessage(mode==='verify'?'Correo verificado. Ya puedes iniciar sesión.':'Contraseña actualizada. Inicia sesión nuevamente.');return;
    }
    await api.post(mode==='recover'?'/auth/forgot-password':'/auth/resend-verification',{email});setMessage('Si la cuenta corresponde, recibirás un enlace. Revisa tu correo.');
  }}><h2>{titles[mode]}</h2>{message&&<p role="status" className="info">{message}</p>}
    {mode==='register'&&<Field label="Nombre completo" name="name" autoComplete="name" maxLength={200} required/>}
    {!['verify','reset'].includes(mode)&&<Field label="Correo electrónico" name="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/>}
    {['login','register','reset'].includes(mode)&&<Field label={mode==='reset'?'Nueva contraseña':'Contraseña'} name="password" type="password" required minLength={mode==='login'?undefined:12} maxLength={128} autoComplete={mode==='login'?'current-password':'new-password'}/>}
    {mode==='register'&&<>{email.toLowerCase().endsWith('@ids.upchiapas.edu.mx')&&<Field label="Matrícula institucional (opcional)" name="studentNumber" pattern="[0-9]{6,20}" inputMode="numeric"/>}<Resource state={legal}>{data=><><LegalText documents={data.items}/>{!data.items.length&&<p>No hay documentos legales publicados actualmente.</p>}</>}</Resource><label className="checkline"><input type="checkbox" required/>He leído y acepto el aviso de privacidad y los términos vigentes.</label><label className="checkline"><input type="checkbox" required/>Soy mayor de 18 años o tengo autorización de mi tutor.</label><label className="checkline"><input type="checkbox" name="notifications"/>Quiero recibir notificaciones opcionales.</label><label className="checkline"><input type="checkbox" name="anonymousStatistics"/>Acepto estadísticas anónimas opcionales.</label></>}
    {['verify','reset'].includes(mode)&&!token&&<p className="info">Abre el enlace que recibiste por correo. Si venció, solicita otro.</p>}
    <button className="primary" disabled={(mode==='register'&&!legal.data)||(['verify','reset'].includes(mode)&&!token)}>{mode==='login'?'Iniciar sesión':mode==='register'?'Registrarme':mode==='verify'?'Verificar correo':mode==='reset'?'Actualizar contraseña':'Enviar enlace'}</button>
    <div className="actions">{mode!=='login'&&<button type="button" onClick={()=>setMode('login')}>Volver a iniciar sesión</button>}{mode==='login'&&<><button type="button" onClick={()=>setMode('register')}>Crear cuenta</button><button type="button" onClick={()=>setMode('recover')}>Olvidé mi contraseña</button></>}<button type="button" onClick={()=>setMode('resend')}>Reenviar verificación</button><button type="button" onClick={onNorms}>Normativas públicas</button></div>
  </SubmitForm></div></div>;
}

export function ConsentNotice({onDone}:{onDone:()=>void}) {
  const [missing,setMissing]=useState<LegalDocument[]>([]),[error,setError]=useState<unknown>(),[revision,setRevision]=useState(0);
  useEffect(()=>{const c=new AbortController();Promise.all([api.get<{items:LegalDocument[]}>('/legal-documents',c.signal),api.all<{document:{id:string}}>('/me/consents',c.signal)]).then(([legal,consents])=>{if(!c.signal.aborted)setMissing(legal.items.filter(d=>!consents.some(x=>x.document.id===d.id)));}).catch(e=>{if(!c.signal.aborted)setError(e);});return()=>c.abort();},[revision]);
  if(error)return <div className="info">No se pudo consultar la actualización de documentos legales. <button onClick={()=>{setError(undefined);setRevision(x=>x+1);}}>Reintentar</button></div>;
  if(!missing.length)return null;
  return <section className="consent-notice" aria-label="Documentos legales actualizados"><SubmitForm onSave={async()=>{for(const d of missing)await api.post('/me/consents',{documentId:d.id});setMissing([]);onDone();}}><h2>Actualizamos nuestros documentos legales</h2><LegalText documents={missing}/><label className="checkline"><input type="checkbox" required/>He leído y acepto estas versiones.</label><button className="primary">Guardar aceptación</button></SubmitForm></section>;
}
