import { About } from './components/About';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import './App.css';

export function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header />

      <main id="main-content">
        <div className="hero-spacer">
          <HeroBanner />
        </div>

        <About />

      </main>
    </>
  );
}

export default App;