import type {Metadata} from 'next';
import './globals.css';
import './experience.css';
import {StoreProvider} from './components/StoreProvider';
import {MotionEffects} from './components/MotionEffects';
import {ExperienceEnhancements} from './components/ExperienceEnhancements';
export const metadata:Metadata={title:'Vanelle | Indonesian Vanilla',description:'Explore vanilla ingredients and their Indonesian origins with Vanelle.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><StoreProvider><MotionEffects/><ExperienceEnhancements/>{children}</StoreProvider></body></html>}
