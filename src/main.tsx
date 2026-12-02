import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

if (new URLSearchParams(location.search).has('selftest')) {
  void import('./selftest').then((m) => m.selfTest());
} else {
  createRoot(document.getElementById('root')!).render(<App />);
}
