// Shapes mirror the Airtable base "Priche - Gestion Clients & Recettes".
// Field names in comments are the Airtable field names the server will map.

export type Role = 'chef' | 'nutritionist' | 'client';

export interface User {
  id: string; // Team record id
  name: string; // Team › Name
  email: string; // Team › Email
  role: Role; // Team › Role
  playerId?: string; // for a client account: their Clients record
  admin?: boolean; // Team › Role = Admin: sees the admin side
  family?: boolean; // logged in with the client's Family email
}

export interface Player {
  id: string; // Clients record id
  name: string; // Clients › Name
  club?: string; // Clients › Club
  address?: string; // Clients › Address
  allergies: string[]; // Clients › Allergies
  neverOnThePlate: string[]; // Clients › Never on the plate
  loves: string[]; // Clients › Loves
  doesntLike: string[]; // Clients › Doesn't like
  favouriteDishes?: string; // Clients › Favourite dishes
  matchDayFood?: string; // Clients › Match-day food
  juicesAndSnacks?: string; // Clients › Juices · loves / no thanks / Snacks · loves
  spiceLevel?: string; // Clients › Spice level
  kitchen?: string; // Clients › Kitchen equipment
  nutritionistGuidelines?: string; // Clients › Nutritionist guidelines
  chefNotes?: string; // Clients › Chef notes (only field chefs edit)
  temporaryUntil?: string; // Clients › Temporary access until (when the viewer is a replacement chef)
  coveringFor?: string; // usual chef's name, when the viewer is a replacement
  city?: string; // Clients › City
  awayFrom?: string; // Clients › Away from (absence mode)
  awayUntil?: string; // Clients › Away until
  awayReason?: AwayReason; // Clients › Away reason
  alsoLoves?: string; // Clients › Also loves (raw text, client only)
  phase?: Phase; // Clients › Phase, set by the nutritionist
  phaseUntil?: string;
  familyName?: string; // Clients › Family name (client only, when family access is on)
  nextMatches?: Match[]; // from the club's match calendar
  plan?: { start?: string; end?: string; visitsPerWeek?: number; peopleIncluded?: number; extraPerPerson?: number }; // the player's own plan (his app only)
}

export type Phase = 'Injury' | 'European week' | 'Return to training';

export type AwayReason = 'Holidays' | 'Training camp' | 'National team' | 'Other';

export type Meal = 'Lunch' | 'Dinner' | 'Snack';
export type Service = 'Served fresh' | 'Meal prep';

export interface Visit {
  id: string; // Visits record id
  date: string; // Visits › Visit date (YYYY-MM-DD)
  time?: string;
  playerIds: string[]; // Visits › Client
  people: number; // Visits › People
  meal: Meal; // Visits › Lunch / dinner
  instructions?: string; // Visits › Instructions for the chef
  juicesSnacksMade?: string; // Visits › Juices / snacks made
  clientFeedback?: string; // Visits › Client feedback
  chefNotes?: string; // Visits › Chef notes
  done: boolean; // Visits › Mark as done
  receipts: Receipt[]; // new attachment field to add on Visits
  requestStatus?: 'Requested' | 'Checking with chef' | 'Confirmed' | 'Declined'; // Visits › Request status
  requestedBy?: 'Client (app)' | 'Priche team'; // Visits › Requested by
  extraGuests?: number; // people beyond the player(s)
  requestNote?: string; // Visits › Client request note
  chefIds?: string[]; // Visits › Chef (team), empty = the client's usual chef
  city?: string; // Visits › City (one-off job elsewhere)
  chefNames?: string[]; // who comes: the chef picked on the visit, else the usual chef
  dayBefore?: MatchRef; // the player plays the next day (club match calendar)
  matchDay?: MatchRef; // the player plays this day
}

export interface MatchRef { title: string; time?: string }
export interface Match extends MatchRef { date: string; home?: boolean }

export interface NutriNote {
  id: string; // Nutritionist messages record id
  playerId?: string; // Nutritionist messages › Client (empty = general note for all chefs)
  text: string; // Nutritionist messages › Message
  date: string; // Nutritionist messages › Date
  author: string; // Nutritionist messages › From
  reply?: string; // Nutritionist messages › Priche reply
}

export interface Invoice {
  id: string; // Invoices record id
  playerId: string; // Invoices › Client
  period: string; // e.g. "January 2027"
  number: string; // Invoices › Invoice number
  visits: number; // visits included
  extraGuests: number; // extra guests billed
  amount: number; // in euros, groceries included
  dueDate: string; // YYYY-MM-DD
  status: 'Due' | 'Paid'; // Invoices › Status (set by Stripe once paid)
  paidOn?: string;
  method?: string; // card, Bancontact, SEPA
}

export interface Receipt {
  id: string;
  uri: string;
  addedAt: string;
}

export interface Dish {
  id: string; // Dishes cooked record id
  name: string; // Dishes cooked › Dish
  date: string; // Dishes cooked › Date
  playerIds: string[]; // Dishes cooked › Client
  visitId?: string; // Dishes cooked › Visit
  meal: Meal; // Dishes cooked › Meal
  service: Service; // Dishes cooked › Service
  toEatOn?: string; // Dishes cooked › To eat on
  portions?: number; // Dishes cooked › Portions
  kcal?: number; // Dishes cooked › Calories (kcal)
  protein?: number; // Dishes cooked › Protein (g)
  carbs?: number; // Dishes cooked › Carbs (g)
  fat?: number; // Dishes cooked › Fat (g)
  photo?: any; // Dishes cooked › Photos
  recipeId?: string; // Dishes cooked › Recipe from library
  chefNotes?: string; // Dishes cooked › Chef notes
  reviewComment?: string; // Dishes cooked › Nutritionist comments
  clientVerdict?: Verdict; // Dishes cooked › Client verdict
  clientComment?: string; // Dishes cooked › Client comment
}

export type Verdict = 'Loved it' | 'Good' | 'Not for me';

// ---- admin side
export type RequestStatus = NonNullable<Visit['requestStatus']>;
export interface PlanRow {
  id: string; date: string; time?: string; meal: Meal; people: number;
  clients: { id: string; name: string }[];
  chefIds: string[]; chefNames: string[]; chefPicked: boolean;
  city?: string; oneOff: boolean;
  requestStatus?: RequestStatus; requestedBy?: string; requestNote?: string; requestedOn?: string; instructions?: string;
  done: boolean; away?: AwayReason; dishes: number; amount: number;
  dayBefore?: MatchRef; matchDay?: MatchRef;
  chefOff?: { name: string; reason: string }[];
}
export interface Planning { visits: PlanRow[]; chefs: { id: string; name: string }[]; timeOff?: TimeOff[] }
export interface Overview {
  month: string;
  figures: { visitsDone: number; visitsPlanned: number; activePlayers: number; revenue: number; openRequests: number };
  chefs: { id: string; name: string; visits: number }[];
  alerts: { noDish: PlanRow[]; openRequests: PlanRow[]; awayButVisit: PlanRow[]; noChef: PlanRow[]; chefOff?: PlanRow[]; plansEnding?: Plan[] };
}
export interface ChefMonth {
  month: string; total: number; done: number; people: number;
  visits: { id: string; date: string; time?: string; meal: Meal; people: number; clients: string[]; city?: string; done: boolean; past: boolean }[];
}

export interface Recipe {
  id: string; // Recipes record id
  name: string; // Recipes › Recipe name
  dishType?: string; // Recipes › Dish type
  mainProtein?: string; // Recipes › Main protein
  diets: string[]; // Recipes › Suitable diets
  kcal?: number; // Recipes › Calories (kcal)
  protein?: number; // Recipes › Protein (g)
  carbs?: number; // Recipes › Carbs (g)
  fat?: number; // Recipes › Fat (g)
  ingredients?: string; // Recipes › Ingredients (1 person)
  method?: string; // Recipes › Method
  photo?: any; // Recipes › Dish photo
}

export interface BillingInvoice { id: string; number: string; client: string; subject: string; issueDate?: string; dueDate?: string; amount: number; status: 'Draft' | 'Sent' | 'Overdue' | 'Paid'; paidOn?: string }
export interface Billing {
  totals: { toSend: number; waiting: number; overdue: number; paidThisMonth: number };
  invoices: { toSend: BillingInvoice[]; waiting: BillingInvoice[]; overdue: BillingInvoice[]; paid: BillingInvoice[] };
  plans: { id: string; name: string; client: string; start?: string; end?: string; billing: string; due: number; invoiced: number; left: number }[];
  outside: { client: string; days: string[]; meals: number }[];
  missions: { id: string; date: string; client: string; city?: string; price: number }[];
}
export interface ChefPay { month: string; total: number; chefs: { id: string; name: string; count: number; rate?: number; total?: number; visits: { date: string; client: string; city?: string }[] }[] }
export interface MissionInput { clientId?: string; clientName?: string; city: string; dates: string[]; meal: Meal; time?: string; people: number; chefId?: string; price?: number; note?: string }
export interface TeamRow {
  id: string; name: string; club?: string; phase?: Phase; phaseUntil?: string; visitsThisWeek: number; nextVisit?: string; dishes7: number; toComment: number; loved: number; notForMe: number;
  nextMatch?: Match;
  lastDish?: { name: string; date: string; photo?: any }; away?: { from: string; until: string; reason: AwayReason };
}
export interface ChefGuide { contract?: { url: string; name: string }; acceptedOn?: string }

export interface TimeOff { id: string; chefId: string; chefName: string; from: string; until: string; reason: 'Holidays' | 'Not available' | 'Sick' | 'Other'; note?: string }
export interface Plan {
  id: string; name: string; clientIds: string[]; clients: string[]; start?: string; end?: string; status: 'Upcoming' | 'Active' | 'Ended' | 'Cancelled';
  billing: 'Fixed price' | 'Per visit & meal'; price?: number; pricePerVisit?: number; pricePerMeal?: number; peopleIncluded?: number; extraPerPerson?: number; visitsPerWeek?: number;
  chefVisits: number; meals: number; due: number; invoiced: number; left: number; daysLeft?: number;
}
export interface PlanInput { clientIds: string[]; start: string; end: string; billing: Plan['billing']; price?: string; pricePerVisit?: string; pricePerMeal?: string; peopleIncluded?: string; extraPerPerson?: string; visitsPerWeek?: string; vat?: string; notes?: string }
export type AccountState = 'off' | 'active' | 'waiting' | 'noPassword';
export interface Accounts {
  team: { id: string; name: string; email: string; role: string; state: AccountState; former?: boolean }[];
  clients: { id: string; name: string; email: string; state: AccountState; family?: string }[];
}
export interface AdminMessage { id: string; text: string; date: string; author: string; player?: string; topic?: string; status: 'New' | 'Handled'; reply?: string }
