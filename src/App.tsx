import { About } from './components/About';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import './App.css';
import { Projects } from './components/Projects';
import { Contacts } from './components/Contacts';

export function App() {
  return (
    <>
      <a href="/" className="skip-link">
        Skip to main content
      </a>

      <Header />

      <main>
        <div className="hero-spacer">
          <HeroBanner />
        </div>

        <div className="stage-wrapper" id="stage">
          <About />
          <Projects />
        </div>

        <Contacts />
      </main>
    </>
  );
}

export default App;