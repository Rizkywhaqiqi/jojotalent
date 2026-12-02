import type {Metadata} from 'next';
import './globals.css';
export const metadata: Metadata={title:'JOJO Talent | Recruitment',description:'JOJO Group career and recruitment portal',robots:{index:false,follow:false},icons:{icon:[{url:'/images/brands/jojo.png',type:'image/png'}]}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
