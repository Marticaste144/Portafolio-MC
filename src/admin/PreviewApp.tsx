import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '../lab/theme';
import { AmountVisibilityProvider } from '../lab/ui/Data';
import { ExchangeProvider } from './exchange';
import { AdminWorkspace } from './AdminWorkspace';
export function PreviewApp() { return <ThemeProvider><MotionConfig reducedMotion="user"><AmountVisibilityProvider><ExchangeProvider><AdminWorkspace /></ExchangeProvider></AmountVisibilityProvider></MotionConfig></ThemeProvider>; }
