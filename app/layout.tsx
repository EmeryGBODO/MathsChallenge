import type {Metadata,Viewport} from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import 'katex/dist/katex.min.css';
import './globals.css';
export const metadata:Metadata={title:'Maths Challenge',description:'Révise les mathématiques et la culture générale, un défi à la fois.',manifest:'/manifest.webmanifest',icons:{icon:'/icons/icon-192.png',apple:'/icons/icon-192.png'},appleWebApp:{capable:true,title:'Maths Challenge',statusBarStyle:'default'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#f7f8fa'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr"><body>{children}</body></html>}
