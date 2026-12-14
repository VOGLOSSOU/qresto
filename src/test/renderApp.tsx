import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders, AppRoutes } from '@/App';
import { setMockLatencyMs } from '@/services/mock/services';
import { resetMockStorage } from '@/services/mock/storage';

export interface RenderAppOptions {
  initialRoute?: string;
  resetStorage?: boolean;
}

export function renderApp({
  initialRoute = '/',
  resetStorage = true,
}: RenderAppOptions = {}) {
  setMockLatencyMs(0);
  if (resetStorage) {
    resetMockStorage();
  }

  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AppProviders>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>,
  );
}
