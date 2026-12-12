import React, { createContext, useContext, useState } from 'react';

// Minimal stack navigation: tabs at the root, screens pushed on top.
export type Route =
  | { name: 'Today' } | { name: 'Players' } | { name: 'Recipes' } | { name: 'Receipts' }
  | { name: 'Visit'; id: string } | { name: 'Player'; id: string } | { name: 'AddDish'; visitId: string; recipeId?: string }
  | { name: 'Recipe'; id: string; pickFor?: string }
  | { name: 'NutriPlayers' } | { name: 'NutriReview' } | { name: 'NutriPlayer'; id: string } | { name: 'NutriNotes' }
  | { name: 'ClientHome' } | { name: 'ClientMeals' } | { name: 'ClientPayments' } | { name: 'ClientProfile' }
  | { name: 'Request' } | { name: 'Pay'; id: string };

type Nav = { route: Route; push: (r: Route) => void; back: () => void; tab: (r: Route) => void; canGoBack: boolean };
const Ctx = createContext<Nav | null>(null);

export function NavProvider({ children, start }: { children: React.ReactNode; start: Route }) {
  const [stack, setStack] = useState<Route[]>([start]);
  const nav: Nav = {
    route: stack[stack.length - 1],
    push: (r) => setStack((s) => [...s, r]),
    back: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
    tab: (r) => setStack([r]),
    canGoBack: stack.length > 1,
  };
  return <Ctx.Provider value={nav}>{children}</Ctx.Provider>;
}
export const useNav = () => useContext(Ctx)!;
