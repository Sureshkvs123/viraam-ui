import { createStore } from '@viraam/ui';
import type { Role, Scenario } from '@viraam/api';

export const session = createStore<{ token: string | null; role: Role | null; username: string | null }>('viraam.console.session', { token: null, role: null, username: null });
export const useRole = () => session.use().role;
export const SCENARIOS: Scenario[] = ['normal', 'digital_arrest', 'family_call', 'viraam_off', 'cooling'];
