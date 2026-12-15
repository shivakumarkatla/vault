import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header, TabBar } from './components/Shell';
import { SheetHost } from './components/SheetHost';
import { useResources, useSettings } from './data/repo';
import { Home } from './pages/Home';
import { Insights } from './pages/Insights';
import { Library } from './pages/Library';
import { More } from './pages/More';
import { startSync } from './sync/engine';
import { UIProvider } from './ui/UIContext';

function Screens() {
  const list = useResources();
  const { cur } = useSettings();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!list) return <p className="mut">Loading…</p>;
  return (
    <Routes>
      <Route path="/" element={<Home list={list} cur={cur} />} />
      <Route path="/library" element={<Library list={list} cur={cur} />} />
      <Route path="/insights" element={<Insights list={list} cur={cur} />} />
      <Route path="/more" element={<More list={list} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  useEffect(() => {
    startSync();
  }, []);
  return (
    <UIProvider>
      <Header />
      <main>
        <Screens />
      </main>
      <TabBar />
      <SheetHost />
    </UIProvider>
  );
}
