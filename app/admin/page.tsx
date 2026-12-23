import type {Metadata} from 'next';
import Organizer from './organizer';
export const metadata:Metadata={title:'Organisation des matchs | Maths Challenge',robots:{index:false,follow:false}};
export default function AdminPage(){return <Organizer/>}
