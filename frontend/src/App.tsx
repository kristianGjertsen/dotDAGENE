import { useEffect, type JSX } from 'react';
import {
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
} from 'react-router-dom';
import { FaqPage } from './pages/FaqPage/FaqPage';
import { HomePage } from './pages/HomePage/HomePage';
import { AboutUsPage } from './pages/AboutUsPage/AboutUsPage';
import { logoPage } from './pages/LogoPage/LogoPage';
import { ContactPage } from './pages/ContactPage/ContactPage';
import { PreviousDotdagenePage } from './pages/PreviousDotdagenePage/PreviousDotdagenePage';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage';
import routeManifest from './routes.json';
import { RouteSeo } from './components/RouteSeo';

type RouteDefinition = {
  path: string;
};

const routes: RouteDefinition[] = routeManifest;

const routeComponents: Record<string, JSX.Element> = {
  '/': <HomePage />,
  '/kontakt': <ContactPage />,
  '/forrige-dotdagene': <PreviousDotdagenePage />,
  '/faq': <FaqPage />,
  '/om': <AboutUsPage />,
  '/logo': <LogoPage />,
};

const ScrollManager = () => {
  const location = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    // location.key endres ved hvert klikk, også på lenken til siden man er på.
  }, [location.hash, location.key]);

  return null;
};

export function App() {
  return (
    <Router>
      <ScrollManager />
      <RouteSeo />
      <Routes>
        {routes.map(({ path }) => {
          const element = routeComponents[path];

          if (!element) {
            console.warn(`Missing component mapping for route "${path}"`);
            return null;
          }

          return <Route key={path} path={path} element={element} />;
        })}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
}
