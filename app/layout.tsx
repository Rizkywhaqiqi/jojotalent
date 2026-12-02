import type {Metadata} from 'next';
import './globals.css';
export const metadata: Metadata={title:'JOJO Talent | Recruitment',description:'Recruitment pipeline demo',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
