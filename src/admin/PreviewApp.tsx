import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '../lab/theme';
import { AmountVisibilityProvider } from '../lab/ui/Data';
import { AdminWorkspace } from './AdminWorkspace';
import { demoSource } from './demo';

export function PreviewApp() {
  return <ThemeProvider><MotionConfig reducedMotion="user"><AmountVisibilityProvider><AdminWorkspace source={demoSource} /></AmountVisibilityProvider></MotionConfig></ThemeProvider>;
}
