'use client';
import { useEffect, useRef, useState } from 'react';
import { Eye, X } from 'lucide-react';

const defaults = { size: 100, contrast: false, spacing: false, motion: false, links: false };
const key = 'ethicode-display-v1';
export function DisplayOptions() {
  const [settings, setSettings] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{}');
      setSettings({ size: [100,125,150,175,200].includes(data.size) ? data.size : 100,
        contrast: data.contrast === true, spacing: data.spacing === true,
        motion: data.motion === true, links: data.links === true });
    } catch { /* Defaults remain usable when browser storage is unavailable. */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const root = document.documentElement;
    root.style.fontSize = `${settings.size}%`;
    root.dataset.contrast = String(settings.contrast);
    root.dataset.spacing = String(settings.spacing);
    root.dataset.motion = String(settings.motion);
    root.dataset.links = String(settings.links);
    root.dataset.largeText = String(settings.size >= 150);
    try { localStorage.setItem(key, JSON.stringify(settings)); setSaved(true); }
    catch { setSaved(false); }
  }, [settings, loaded]);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  return <>
    <button type="button" className="display-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Eye size={20} aria-hidden="true" /> Opciones de visualización
    </button>
    <dialog ref={dialog} className="display-dialog" aria-labelledby="display-title" onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
      <div className="section-heading"><h2 id="display-title">Opciones de visualización</h2><button type="button" aria-label="Cerrar opciones de visualización" onClick={() => setOpen(false)}><X aria-hidden="true" /></button></div>
      <p>Ajusta la lectura a tu comodidad. Tus respuestas se conservan al cambiar estas opciones.</p>
      <fieldset className="display-size"><legend>Tamaño del texto</legend><div className="actions">{[100,125,150,175,200].map(size => <button type="button" key={size} aria-pressed={settings.size === size} onClick={() => setSettings(s => ({...s, size}))}>{size}%</button>)}</div></fieldset>
      <div className="display-toggles">{([
        ['contrast','Contraste reforzado','Texto oscuro y bordes más definidos.'],
        ['spacing','Lectura espaciada','Más espacio entre letras y líneas.'],
        ['motion','Reducir movimiento','Desactiva animaciones y transiciones.'],
        ['links','Subrayar enlaces','Reconoce los enlaces sin depender del color.']
      ] as const).map(([name,title,description]) => <label className="display-toggle" key={name}><input type="checkbox" checked={settings[name]} onChange={e => setSettings(s => ({...s,[name]:e.target.checked}))}/><span><strong>{title}</strong><span className="meta">{description}</span></span></label>)}</div>
      <p className="meta" role="status">{saved ? 'Preferencias guardadas solo en este navegador; no se envían al servidor.' : 'Los ajustes están activos, pero el navegador no permite guardarlos.'}</p>
      <details><summary>Cómo navegar con teclado</summary><p>Usa Tab y Mayús + Tab para recorrer los controles, Enter o Espacio para activarlos y las flechas para elegir una respuesta. Escape cierra este panel. Puedes revisar tus respuestas con Atrás antes de finalizar.</p></details>
      <div className="actions"><button type="button" onClick={() => setSettings(defaults)}>Restablecer ajustes</button><button type="button" className="primary" onClick={() => setOpen(false)}>Listo</button></div>
    </dialog>
  </>;
}
