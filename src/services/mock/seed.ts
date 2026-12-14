import type {
  Category,
  Dish,
  Order,
  Payment,
  Restaurant,
  RestaurantTable,
  StaffAccount,
  TableSession,
} from '@/types/domain';
import type { DemoAccountHint } from '@/services/types';

export interface MockStaffRecord extends StaffAccount {
  password: string;
}

export interface MockDatabaseState {
  version: number;
  restaurant: Restaurant;
  categories: Category[];
  dishes: Dish[];
  tables: RestaurantTable[];
  sessions: TableSession[];
  orders: Order[];
  payments: Payment[];
  staff: MockStaffRecord[];
  nextOrderSeq: number;
}

export const MOCK_DB_VERSION = 1;

function createDishIllustration(title: string, bg: string, accent: string): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><rect width="800" height="600" fill="${bg}"/><circle cx="400" cy="270" r="155" fill="#FFFFFF" opacity="0.92"/><circle cx="400" cy="270" r="122" fill="${accent}" opacity="0.2"/><circle cx="400" cy="270" r="88" fill="${accent}" opacity="0.85"/><rect x="140" y="470" width="520" height="58" rx="16" fill="#FFFFFF" opacity="0.95"/><text x="400" y="507" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="26" font-weight="600" fill="#1A1A1A">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEMO_ACCOUNTS: DemoAccountHint[] = [
  {
    label: 'Cuisine',
    role: 'kitchen',
    email: 'cuisine@chezawa.bj',
    password: 'cuisine123',
  },
  {
    label: 'Caisse / Serveur',
    role: 'staff',
    email: 'salle@chezawa.bj',
    password: 'salle123',
  },
  {
    label: 'Gérant',
    role: 'admin',
    email: 'gerant@chezawa.bj',
    password: 'gerant123',
  },
];

export function createInitialMockState(): MockDatabaseState {
  const restaurantId = 'resto-chez-awa';
  const now = new Date('2026-11-25T09:00:00.000Z').toISOString();

  const tables: RestaurantTable[] = Array.from({ length: 12 }, (_, index) => ({
    id: `table-${index + 1}`,
    restaurantId,
    tableNumber: index + 1,
    status: 'free',
    activeSessionId: null,
  }));

  return {
    version: MOCK_DB_VERSION,
    restaurant: {
      id: restaurantId,
      slug: 'chez-awa',
      name: 'Chez Awa',
      currency: 'FCFA',
    },
    categories: [
      { id: 'cat-plats', restaurantId, name: 'Plats', position: 1 },
      { id: 'cat-boissons', restaurantId, name: 'Boissons', position: 2 },
      { id: 'cat-desserts', restaurantId, name: 'Desserts', position: 3 },
    ],
    dishes: [
      {
        id: 'dish-riz-poulet',
        restaurantId,
        categoryId: 'cat-plats',
        name: 'Riz au gras & Poulet braisé',
        description: 'Riz parfumé aux tomates et épices douces, servi avec une cuisse de poulet braisé et sauce piment à part.',
        priceFcfa: 3500,
        imageUrl: createDishIllustration('Riz au gras & Poulet', '#F4EDE4', '#F4521E'),
        available: true,
      },
      {
        id: 'dish-igname-sauce',
        restaurantId,
        categoryId: 'cat-plats',
        name: 'Igname pilée sauce arachide',
        description: 'Igname pilée onctueuse accompagnée de sa sauce arachide mijotée au bœuf tendre.',
        priceFcfa: 4000,
        imageUrl: createDishIllustration('Igname pilée', '#EEF5F0', '#1A5C2A'),
        available: true,
      },
      {
        id: 'dish-poisson-alloco',
        restaurantId,
        categoryId: 'cat-plats',
        name: 'Tilapia braisé & Alloco',
        description: 'Poisson tilapia entier grillé au feu de bois, bananes plantains dorées et oignons marinés.',
        priceFcfa: 4500,
        imageUrl: createDishIllustration('Tilapia & Alloco', '#FFF3E0', '#F57C00'),
        available: true,
      },
      {
        id: 'dish-amiwo',
        restaurantId,
        categoryId: 'cat-plats',
        name: 'Amiwo au poulet bicyclette',
        description: 'Pâte rouge traditionnelle de maïs assaisonnée, servie avec poulet local grillé.',
        priceFcfa: 4200,
        imageUrl: createDishIllustration('Amiwo traditionnel', '#FDECEA', '#D32F2F'),
        available: false,
      },
      {
        id: 'dish-bissap',
        restaurantId,
        categoryId: 'cat-boissons',
        name: 'Jus de bissap frais',
        description: 'Infusion fraîche de fleurs d’hibiscus parfumée à la menthe et légèrement sucrée.',
        priceFcfa: 1000,
        imageUrl: createDishIllustration('Jus de bissap', '#F9E8EE', '#B71C1C'),
        available: true,
      },
      {
        id: 'dish-gingembre',
        restaurantId,
        categoryId: 'cat-boissons',
        name: 'Jus de gingembre maison',
        description: 'Gingembre pressé avec une touche d’ananas et de citron vert, servi bien glacé.',
        priceFcfa: 1000,
        imageUrl: createDishIllustration('Jus de gingembre', '#FFF8E1', '#F9A825'),
        available: true,
      },
      {
        id: 'dish-eau',
        restaurantId,
        categoryId: 'cat-boissons',
        name: 'Eau minérale fraîche (1 L)',
        description: 'Bouteille d’eau minérale naturelle servie fraîche.',
        priceFcfa: 700,
        imageUrl: createDishIllustration('Eau minérale', '#E1F5FE', '#0277BD'),
        available: true,
      },
      {
        id: 'dish-degue',
        restaurantId,
        categoryId: 'cat-desserts',
        name: 'Dégué au yaourt vanillé',
        description: 'Couscous de mil fin mélangé à un yaourt crémeux à la vanille et muscade.',
        priceFcfa: 1500,
        imageUrl: createDishIllustration('Dégué maison', '#F5F0EB', '#8D6E63'),
        available: true,
      },
      {
        id: 'dish-salade-fruits',
        restaurantId,
        categoryId: 'cat-desserts',
        name: 'Salade de fruits tropicaux',
        description: 'Ananas, mangue, papaye et pastèque fraîchement découpés.',
        priceFcfa: 1800,
        imageUrl: createDishIllustration('Fruits tropicaux', '#EEF5F0', '#2E7D40'),
        available: true,
      },
    ],
    tables,
    sessions: [],
    orders: [],
    payments: [],
    staff: [
      {
        id: 'staff-kitchen-1',
        restaurantId,
        name: 'Koffi Mensah',
        email: 'cuisine@chezawa.bj',
        password: 'cuisine123',
        role: 'kitchen',
        active: true,
        createdAt: now,
      },
      {
        id: 'staff-server-1',
        restaurantId,
        name: 'Nadège Dossou',
        email: 'salle@chezawa.bj',
        password: 'salle123',
        role: 'staff',
        active: true,
        createdAt: now,
      },
      {
        id: 'staff-admin-1',
        restaurantId,
        name: 'Awa Houngbo',
        email: 'gerant@chezawa.bj',
        password: 'gerant123',
        role: 'admin',
        active: true,
        createdAt: now,
      },
    ],
    nextOrderSeq: 1,
  };
}
