
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Resume from './components/Resume';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { useNavScroll } from './hooks/useNavScroll';

function App() {
  useNavScroll();

  return (
    <div className="relative isolate min-h-screen text-white">
      <div aria-hidden="true" className="app-background" />
      <Navbar />
      <Hero />
      <About />
      <Projects />
      <Skills />
      <Resume />
      <Contact />
      <Footer />
    </div>
  );
}

export default App;