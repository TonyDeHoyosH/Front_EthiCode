import type { Metadata } from 'next';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import './globals.css';
import './integration.css';
import './landing.css';
import './accessibility.css';
export const metadata: Metadata = { title: 'ETHI-CODE · Aula de ética', description: 'Aprende ética y privacidad con ejercicios aplicados al desarrollo de software.' };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="es"><body>{children}</body></html>; }
