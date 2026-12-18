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
}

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
}

export interface NutriNote {
  id: string; // Nutritionist messages record id
  playerId?: string; // Nutritionist messages › Client (empty = general note for all chefs)
  text: string; // Nutritionist messages › Message
  date: string; // Nutritionist messages › Date
  author: string; // Nutritionist messages › From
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
}
export interface Planning { visits: PlanRow[]; chefs: { id: string; name: string }[] }
export interface Overview {
  month: string;
  figures: { visitsDone: number; visitsPlanned: number; activePlayers: number; revenue: number; openRequests: number };
  chefs: { id: string; name: string; visits: number }[];
  alerts: { noDish: PlanRow[]; openRequests: PlanRow[]; awayButVisit: PlanRow[]; noChef: PlanRow[] };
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
