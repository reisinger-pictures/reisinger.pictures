export type NavLink = { href: string; label: string; external?: boolean; };
export type NavGroup = { label: string; subItems: NavLink[]; };
export type NavItem = NavLink | NavGroup;

export const mainLinks: NavItem[] = [
  { href: '/', label: 'Startseite' },
  {
    label: 'Shootings',
    subItems: [
      { href: '/shootings/akt/', label: 'Boudoir, Fine Art & Akt' },
      { href: '/shootings/beauty/', label: 'Beauty & Portrait' },
      { href: '/shootings/couples/', label: 'Pärchen' },
      { href: '/personal-branding/', label: 'Personal Branding' }
    ]
  },
  {
    label: 'Sport',
    subItems: [
      { href: '/shootings/sport/', label: 'Alle Sportarten' },
      { href: '/shootings/sport/eishockey/', label: 'Eishockey' },
      { href: '/shootings/sport/fussball/', label: 'Fußball' },
      { href: '/shootings/sport/american-football/', label: 'American Football' },
      { href: '/shootings/sport/basketball/', label: 'Basketball' },
      { href: '/shootings/sport/volleyball/', label: 'Volleyball' }
    ]
  },
  { href: '/preise/', label: 'Preise' },
  { href: '/ueber-mich/', label: 'Über mich' }
];
