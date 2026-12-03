import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';

export function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header />

      <main id="main-content">
        <HeroBanner />
      </main>
    </>
  );
}

export default App;