'use client';
import {useEffect,useRef,useState} from 'react';
import {BookOpen,LayoutDashboard,Users,Library,Scale,ShieldCheck,Menu,X,Settings,GraduationCap,LogOut} from 'lucide-react';
import {api,ApiError} from '../lib/api';
import type {Dashboard,User} from '../lib/types';
import {Action,Failure,Resource,date,labels,useResource} from '../components/api-ui';
import {Auth,ConsentNotice} from '../components/auth';
import {Classes,Classroom} from '../components/classroom';
import {ActivityView} from '../components/activity';
import {Contents} from '../components/content-editor';
import {Admin,Norms,Profile} from '../components/account';
import EthiGuide from '../components/ethi-guide';

type View='home'|'classes'|'class'|'activity'|'content'|'norms'|'admin'|'access';
export function EthicodeApp({authMode='login'}:{authMode?:string}){
 const [user,setUser]=useState<User|null>(null),[ready,setReady]=useState(false),[error,setError]=useState<unknown>(),[retry,setRetry]=useState(0),[view,setView]=useState<View>('access'),[classId,setClassId]=useState(''),[activityId,setActivityId]=useState(''),[mobile,setMobile]=useState(false),[profile,setProfile]=useState(false),[hint,setHint]=useState<string>(),[notice,setNotice]=useState('');const dialog=useRef<HTMLDialogElement>(null);
 function clear(){setUser(null);setView('access');setProfile(false);setClassId('');setActivityId('');setHint(undefined);}
 useEffect(()=>{let alive=true;api.onUnauthorized=()=>{if(alive){clear();setNotice('Tu sesión terminó. Inicia sesión nuevamente.');}};setError(undefined);setReady(false);api.session().then(s=>{if(alive){setUser(s.user);if(authMode==='login')setView('home');}}).catch(e=>{if(alive&&!(e instanceof ApiError&&e.status===401))setError(e);}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;api.onUnauthorized=undefined;};},[retry,authMode]);
 useEffect(()=>{if(profile)dialog.current?.showModal();else dialog.current?.close();},[profile]);
 function go(next:View){setView(next);setMobile(false);setProfile(false);setHint(undefined);window.scrollTo({top:0});}
 function openClass(id:string){setClassId(id);go('class');}
 function openActivity(id:string){setActivityId(id);go('activity');}
 const manager=user&&user.role!=='student';
 const nav=user?[{id:'home',name:'Inicio',icon:LayoutDashboard},{id:'classes',name:'Mis clases',icon:Users},...(manager?[{id:'content',name:'Mi contenido',icon:Library}]:[]),{id:'norms',name:'Normativas',icon:Scale},...(user.role==='admin'?[{id:'admin',name:'Administración',icon:ShieldCheck}]:[])]:[{id:'access',name:'Acceso',icon:GraduationCap},{id:'norms',name:'Normativas',icon:Scale}];
 return <div className="live-app"><a className="skip" href="#main">Saltar al contenido</a><aside className={`sidebar ${mobile?'open':''}`}><div className="brand"><img src="/brand/logo.png" alt="ETHI-CODE"/><button className="mobile-only icon-button" aria-label="Cerrar menú" onClick={()=>setMobile(false)}><X/></button></div><div className="workspace-label"><GraduationCap size={18}/><span>Aula de ética</span></div><nav aria-label="Navegación principal">{nav.map(n=><button key={n.id} className={view===n.id||(['class','activity'].includes(view)&&n.id==='classes')?'active':''} aria-current={view===n.id?'page':undefined} onClick={()=>go(n.id as View)}><n.icon size={20}/>{n.name}</button>)}</nav><div className="sidebar-bottom"><div className="ethi-note"><img src="/brand/ethi.png" alt="ETHI"/><p>Una buena decisión empieza con una buena pregunta.</p></div>{user&&<button className="profile-button" onClick={()=>setProfile(true)}><span className="avatar">{user.name.slice(0,1)}</span><span className="grow"><strong>{user.name}</strong><span className="meta">{labels[user.role]}</span></span><Settings size={17}/></button>}</div></aside>
 {mobile&&<button className="scrim" aria-label="Cerrar navegación" onClick={()=>setMobile(false)}/>}
 <div className="shell"><header className="topbar"><button className="mobile-only icon-button" aria-label="Abrir menú" aria-expanded={mobile} onClick={()=>setMobile(true)}><Menu/></button><span>Universidad Politécnica de Chiapas / Ética profesional</span>{user?<Action run={async()=>{await api.logout();clear();}}><LogOut size={16}/>Cerrar sesión</Action>:<button onClick={()=>go('access')}>Acceso</button>}</header><main id="main" tabIndex={-1}>
 {!ready?<p role="status" className="info">Comprobando sesión…</p>:<>{error&&<><Failure error={error}/><button onClick={()=>setRetry(x=>x+1)}>Reintentar conexión</button></>}{notice&&<p role="status" className="info">{notice}<button onClick={()=>setNotice('')}>Cerrar aviso</button></p>}
 {user&&<ConsentNotice key={user.id} onDone={()=>setNotice('Aceptación de documentos guardada.')}/>}
 {view==='access'&&<Auth mode={authMode} onNorms={()=>go('norms')} onLogin={u=>{setUser(u);setError(undefined);setNotice('');go('home');}}/>}
 {view==='norms'&&<Norms/>}
 {user&&view==='home'&&<Home user={user} onClass={openClass} onActivity={openActivity} onClasses={()=>go('classes')}/>}
 {user&&view==='classes'&&<Classes user={user} onOpen={openClass}/>}
 {user&&view==='class'&&<Classroom key={classId} id={classId} user={user} onActivity={openActivity}/>}
 {user&&view==='activity'&&<ActivityView key={activityId} id={activityId} user={user} onClass={openClass} onHint={setHint}/>}
 {user&&manager&&view==='content'&&<Contents user={user}/>}
 {user?.role==='admin'&&view==='admin'&&<Admin user={user}/>}
 </>}
 <footer>ETHI-CODE · Aprendizaje ético en ingeniería de software</footer></main></div>
 {user&&<EthiGuide key={user.id} userId={user.id} role={user.role} enabled={ready&&view!=='access'&&!profile} activityKey={hint}/>}
 <dialog ref={dialog} className="account-dialog" onCancel={()=>setProfile(false)} onClose={()=>setProfile(false)}><button autoFocus className="close icon-button" aria-label="Cerrar perfil" onClick={()=>setProfile(false)}><X/></button>{user&&profile&&<Profile user={user} onUser={setUser} onLogout={clear}/>}</dialog>
 </div>;
}
function Home({user,onClass,onActivity,onClasses}:{user:User;onClass:(id:string)=>void;onActivity:(id:string)=>void;onClasses:()=>void}){
 const state=useResource<Dashboard>('/dashboard');return <><div className="page-heading"><div><h1>Tu espacio de aprendizaje</h1><p>Hola, {user.name.split(' ')[0]}. {user.role==='student'?'Continúa donde lo dejaste. Cada decisión cuenta.':'Organiza tus clases y acompaña cada avance.'}</p></div></div><Resource state={state}>{d=><><section className="continue-panel"><div className="continue-copy"><h2>{user.role==='student'?'Aprende a reconocer lo que el código no debería revelar.':'El aprendizaje también se acompaña.'}</h2><p>{d.activeClasses} {d.activeClasses===1?'clase activa':'clases activas'}. Revisa tus actividades y decisiones sobre privacidad.</p><button className="yellow" onClick={()=>d.upcoming[0]?onActivity(d.upcoming[0].assignmentId):onClasses()}>{d.upcoming.length?'Continuar actividad':'Ir a mis clases'}</button></div><BookOpen size={90} aria-hidden="true"/></section><h2 className="section-heading">Actividades próximas</h2><div className="activity-list">{d.upcoming.map(a=><div className="activity-row" key={a.assignmentId}><span className="grow"><strong>{a.title}</strong><span className="meta">{a.className} · Cierre: {date(a.dueAt)}</span></span><button onClick={()=>onActivity(a.assignmentId)}>Abrir actividad</button><button onClick={()=>onClass(a.classId)}>Ver clase</button></div>)}{!d.upcoming.length&&<p className="info">No hay actividades próximas. Consulta tus clases para ver el historial.</p>}</div>{user.role!=='student'&&<><h2 className="section-heading">Entregas por revisar</h2><div className="activity-list">{d.pendingReviews.map(r=><button className="activity-row" key={r.attemptId} onClick={()=>onActivity(r.assignmentId)}><span className="grow"><strong>{r.title}</strong><span className="meta">{r.studentName} · {date(r.submittedAt)}</span></span><span>{r.reviewRequested?'Revisión solicitada':'Por calificar'}</span></button>)}{!d.pendingReviews.length&&<p className="info">No hay entregas pendientes de revisión.</p>}</div></>}<h2 className="section-heading">Reconocimientos recientes</h2><div className="badges">{d.recentAwards.map(a=><article className="badge" key={a.awardId}><h3>{a.badgeName}</h3><p>{date(a.awardedAt)}</p><button onClick={()=>onClass(a.classId)}>Ver clase</button></article>)}{!d.recentAwards.length&&<p>Aquí aparecerán las insignias otorgadas.</p>}</div></>}</Resource></>;
}
