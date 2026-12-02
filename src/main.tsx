import { createRoot } from 'react-dom/client';
import App from './App';
import DialogHost from './dialog';
import '@fontsource/noto-sans-thai/400.css';
import '@fontsource/noto-sans-thai/600.css';
import '@fontsource/noto-sans-thai/700.css';
import './styles.css';

if (new URLSearchParams(location.search).has('selftest')) {
  void import('./selftest').then((m) => m.selfTest());
} else {
  createRoot(document.getElementById('root')!).render(<><App /><DialogHost /></>);
}
