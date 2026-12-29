import { Dish, Invoice, NutriNote, Player, Recipe, User, Visit } from './types';

// Sample data for the preview build. Replaced by the Priche server (Airtable) later.
export const img = {
  d1: require('../../assets/img/dish1.jpg'),
  d2: require('../../assets/img/dish2.jpg'),
  d3: require('../../assets/img/dish3.jpg'),
  d4: require('../../assets/img/dish4.jpg'),
};

export const demoChef: User = { id: 'u1', name: 'Sarah', email: 'chef@example.com', role: 'chef' };
export const demoNutri: User = { id: 'u2', name: 'Emma', email: 'nutrition@example.com', role: 'nutritionist' };
export const demoAdmin: User = { id: 'u0', name: 'Henock', email: 'henock@priche.be', role: 'chef', admin: true };
export const demoClient: User = { id: 'u3', name: 'Leo H.', email: 'leo@example.com', role: 'client', playerId: 'p1' };

export const players: Player[] = [
  {
    id: 'p1', name: 'Leo H.', club: 'KV Mechelen', address: 'Mechelen', city: 'Mechelen', nextMatches: [{ date: '2026-12-18', time: '20:45', title: 'KV Mechelen - Club Brugge', home: true }, { date: '2026-12-26', time: '18:15', title: 'Anderlecht - KV Mechelen', home: false }, { date: '2027-01-10', time: '18:30', title: 'Standard - KV Mechelen', home: false }, { date: '2027-01-17', time: '18:30', title: 'KV Mechelen - Gent', home: true }, { date: '2027-01-24', time: '16:00', title: 'KV Mechelen - Genk', home: true }], plan: { start: '2027-01-01', end: '2027-01-31', visitsPerWeek: 4, peopleIncluded: 2, extraPerPerson: 15 }, 
    allergies: ['Lactose'], neverOnThePlate: ['Mushrooms', 'Shellfish'],
    loves: ['Salmon', 'Chicken', 'Rice'], doesntLike: ['Celery'],
    favouriteDishes: 'Teriyaki salmon, chicken curry',
    matchDayFood: 'Pasta with chicken the night before, rice bowl after the match.',
    juicesAndSnacks: 'Loves beetroot, ginger, mango. No celery. Savoury snacks.',
    spiceLevel: 'Medium', kitchen: 'Gas hob, oven, blender',
    nutritionistGuidelines: 'Match Saturday: carbs up on Thursday and Friday. Light dinner after the match, lots of hydration.',
    chefNotes: 'Prefers sauce on the side.',
  },
  {
    id: 'p2', name: 'Bouke B.', club: 'KV Mechelen', address: 'Mechelen', city: 'Mechelen', nextMatches: [{ date: '2026-12-18', time: '20:45', title: 'KV Mechelen - Club Brugge', home: true }, { date: '2026-12-26', time: '18:15', title: 'Anderlecht - KV Mechelen' }, { date: '2027-01-17', time: '18:30', title: 'KV Mechelen - Gent', home: true }], 
    allergies: [], neverOnThePlate: ['Olives'], loves: ['Beef', 'Potatoes'], doesntLike: [],
    matchDayFood: 'Rice and chicken, no sauce.',
    juicesAndSnacks: 'Orange and carrot. Sweet snacks.',
    spiceLevel: 'Mild', kitchen: 'Induction hob, oven',
    nutritionistGuidelines: 'Bigger portions after double training sessions.', phase: 'European week', phaseUntil: '2026-12-20',
  },
  {
    id: 'p3', name: 'Jordan K.', club: 'Private client', address: 'Ixelles', city: 'Brussels',
    allergies: ['Nuts'], neverOnThePlate: [], loves: ['Fish', 'Vegetables'], doesntLike: ['Lamb'],
    spiceLevel: 'Hot', kitchen: 'Gas hob',
    temporaryUntil: '2026-12-20', coveringFor: 'Chef Karim',
  },
];

export const recipes: Recipe[] = [
  { id: 'r1', name: 'Salmon, green sauce, noodles', dishType: 'Main', mainProtein: 'Fish', diets: ['Gluten-free'], kcal: 640, protein: 42, carbs: 68, fat: 18, photo: img.d1,
    ingredients: '150 g salmon\n80 g rice noodles\nSpinach, basil, lime', method: 'Sear the salmon, blend the green sauce, toss the noodles.' },
  { id: 'r2', name: 'Panko chicken, curry', dishType: 'Main', mainProtein: 'Chicken', diets: ['Lactose-free'], kcal: 720, protein: 48, carbs: 74, fat: 22, photo: img.d4 },
  { id: 'r3', name: 'Kofta, aubergine tzatziki', dishType: 'Main', mainProtein: 'Beef', diets: [], kcal: 590, protein: 39, carbs: 52, fat: 21, photo: img.d2 },
  { id: 'r4', name: 'Tagliatelle, olives, tomato', dishType: 'Main', mainProtein: 'None', diets: ['Vegetarian', 'Match eve'], kcal: 710, protein: 24, carbs: 102, fat: 19, photo: img.d3 },
];

export const visits: Visit[] = [
  { id: 'v1', date: '2026-12-17', time: '17:30', playerIds: ['p1', 'p2'], people: 2, meal: 'Dinner', dayBefore: { title: 'KV Mechelen - Club Brugge', time: '20:45' },
    instructions: 'Meal with extra carbs for Bouke.', done: false, receipts: [] },
  { id: 'v2', date: '2026-12-17', time: '20:00', playerIds: ['p3'], people: 1, meal: 'Dinner', done: false, receipts: [] },
  { id: 'v3', date: '2026-12-14', time: '17:30', playerIds: ['p1', 'p2'], people: 2, meal: 'Dinner', done: true, receipts: [] },
  { id: 'v4', date: '2026-12-16', time: '12:00', playerIds: ['p1'], people: 1, meal: 'Lunch', done: true, receipts: [] },
  { id: 'v5', date: '2026-12-19', time: '17:30', playerIds: ['p1'], people: 1, meal: 'Dinner', done: false, receipts: [], requestStatus: 'Confirmed', requestedBy: 'Priche team' },
  { id: 'v7', date: '2026-12-15', time: '19:00', playerIds: ['p3'], people: 1, meal: 'Dinner', done: true, receipts: [] },
  { id: 'v8', date: '2026-12-29', time: '19:30', playerIds: ['p3'], people: 4, meal: 'Dinner', done: false, receipts: [], city: 'Lisbon', chefIds: ['u1'], instructions: 'Family dinner during the winter break.' },
  { id: 'v9', date: '2026-12-21', playerIds: ['p2'], people: 1, meal: 'Lunch', done: false, receipts: [], requestStatus: 'Requested', requestedBy: 'Client (app)', requestNote: 'Double session that day.' },
  { id: 'v6', date: '2026-12-22', time: '18:00', playerIds: ['p1'], people: 3, meal: 'Dinner', done: false, receipts: [], requestStatus: 'Checking with chef', requestedBy: 'Client (app)', extraGuests: 2, requestNote: 'My parents are visiting.' },
];

export const dishes: Dish[] = [
  { id: 'd1', name: 'Salmon, green sauce, noodles', date: '2026-12-17', playerIds: ['p1', 'p2'], visitId: 'v1', meal: 'Dinner', service: 'Served fresh', portions: 2, kcal: 640, protein: 42, carbs: 68, fat: 18, photo: img.d1, recipeId: 'r1', clientVerdict: 'Loved it', clientComment: 'Best salmon so far.' },
  { id: 'd2', name: 'Panko chicken, curry, rice', date: '2026-12-16', playerIds: ['p1'], visitId: 'v4', meal: 'Lunch', service: 'Served fresh', portions: 1, kcal: 720, protein: 48, carbs: 74, fat: 22, photo: img.d4, recipeId: 'r2' },
  { id: 'd3', name: 'Kofta, aubergine tzatziki', date: '2026-12-14', playerIds: ['p1', 'p2'], visitId: 'v3', meal: 'Dinner', service: 'Served fresh', portions: 2, kcal: 590, protein: 39, carbs: 52, fat: 21, photo: img.d2, recipeId: 'r3',
    reviewComment: 'Tzatziki is dairy: Leo is lactose intolerant. Use a lactose-free yoghurt next time.' },
  { id: 'd4', name: 'Tagliatelle, olives, tomato', date: '2026-12-14', playerIds: ['p1'], visitId: 'v3', meal: 'Dinner', service: 'Meal prep', toEatOn: 'Tue 15 Dec', portions: 1, kcal: 710, protein: 24, carbs: 102, fat: 19, photo: img.d3, recipeId: 'r4' },
];

export const notes: NutriNote[] = [
  { id: 'n1', text: 'Festive period: keep desserts light and fruit-based. No fried food before match days.', date: '2026-12-15', author: 'Emma' },
  { id: 'n2', playerId: 'p2', text: 'Bouke has double sessions this week. Add a snack box (rice cakes, banana, nut butter) after each visit.', date: '2026-12-16', author: 'Emma' },
];

export const invoices: Invoice[] = [
  { id: 'i1', playerId: 'p1', period: 'January 2027', number: 'PR-2027-001', visits: 9, extraGuests: 2, amount: 1980, dueDate: '2026-12-28', status: 'Due' },
  { id: 'i2', playerId: 'p1', period: 'December 2026', number: 'PR-2026-112', visits: 8, extraGuests: 0, amount: 1760, dueDate: '2026-11-28', status: 'Paid', paidOn: '2026-11-25', method: 'Card ending 4417' },
  { id: 'i3', playerId: 'p1', period: 'November 2026', number: 'PR-2026-098', visits: 8, extraGuests: 1, amount: 1810, dueDate: '2026-10-28', status: 'Paid', paidOn: '2026-10-27', method: 'Bancontact' },
];

export const TODAY = '2026-12-17';

// Admin preview: the chefs, and who usually cooks for whom.
export const chefs = [{ id: 'u6', name: 'Hiram' }, { id: 'u5', name: 'Karim' }, { id: 'u1', name: 'Sarah' }];
export const usualChef: Record<string, string> = { p1: 'u1', p2: 'u1', p3: 'u5' };
