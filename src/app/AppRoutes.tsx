import { Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { APP_ROUTES } from '@/lib/routes';
import { ContactsPage } from '@/pages/ContactsPage';
import { HomeHubPage } from '@/pages/HomeHubPage';
import { LandingPage } from '@/pages/LandingPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PassportPage } from '@/pages/PassportPage';
import { SimulatorPage } from '@/pages/SimulatorPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path={APP_ROUTES.landing} element={<LandingPage />} />
        <Route path={APP_ROUTES.hub} element={<HomeHubPage />} />
        <Route path={APP_ROUTES.passport} element={<PassportPage />} />
        <Route path={APP_ROUTES.contacts} element={<ContactsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path={APP_ROUTES.simulator} element={<SimulatorPage />} />
    </Routes>
  );
}
