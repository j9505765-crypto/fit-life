import type { ActionResult, CreateLifeInput, Effect, Gender, Life, PendingEvent, Person } from './types';

const FEMALE_NAMES = ['Aanya','Mia','Sofia','Priya','Emma','Yuki','Aisha','Lena','Nora','Chloe','Sara','Mei','Isabella','Anika','Grace','Fatima'];
const MALE_NAMES = ['Arjun','Liam','Noah','Kabir','Ethan','Hiroshi','Omar','Felix','Raj','Lucas','Vikram','Kenji','Mateo','Aarav','Oliver','Ibrahim'];
const SURNAMES = ['Sharma','Patel','Tanaka','Garcia','Smith','Khan','Müller','Rossi','Kim','Novak','Ali','Brown','Singh','Meyer','Costa','Iyer'];
const PLACES: Array<{ country: string; city: string; symbol: string }> = [
  { country: 'India', city: 'Mumbai', symbol: '₹' },
  { country: 'United States', city: 'Austin', symbol: '$' },
  { country: 'United Kingdom', city: 'London', symbol: '£' },
  { country: 'Japan', city: 'Kyoto', symbol: '¥' },
  { country: 'Germany', city: 'Berlin', symbol: '€' },
  { country: 'Canada', city: 'Toronto', symbol: '$' },
  { country: 'Australia', city: 'Sydney', symbol: '$' },
  { country: 'Brazil', city: 'São Paulo', symbol: 'R$' },
];
const OCCUPATIONS_POOR = ['factory worker', 'delivery driver', 'cleaner', 'market vendor'];
const OCCUPATIONS_MIDDLE = ['teacher', 'accountant', 'nurse', 'software developer', 'shop manager'];
const OCCUPATIONS_RICH = ['surgeon', 'company director', 'lawyer', 'investment banker', 'hotel owner'];
const CAUSES = ['a sudden heart problem', 'a serious infection', 'an accident', 'a long illness', 'a stroke'];

function uid(): string {
  return `${Date.now().toString(36)}-${Math.floor(Math.random() * 100000000).toString(36)}`;
}
function ri(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function rf(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
function chance(p: number): boolean {
  return Math.random() < p;
}
function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];
  return item as T;
}
function cloneLife(life: Life): Life {
  return JSON.parse(JSON.stringify(life)) as Life;
}
function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}
function stageFor(age: number): string {
  if (age === 0) return 'Newborn';
  if (age < 5) return 'Infant';
  if (age < 13) return 'Childhood';
  if (age < 18) return 'Teenage years';
  if (age < 35) return 'Young adulthood';
  if (age < 60) return 'Middle age';
  if (age < 80) return 'Senior years';
  return 'Elder years';
}
function money(n: number): number {
  return Math.round(n);
}

export function formatMoney(life: Life, amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}${life.currencySymbol}${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}
export function netWorth(life: Life): number {
  const m = life.money;
  return money(m.cash + m.savings + m.investments + m.businessValue + m.propertyValue + m.vehicleValue - m.debt);
}
export function lifeScore(life: Life): number {
  const years = life.age;
  const wealthScore = Math.min(2500, Math.max(0, netWorth(life) / 400));
  const people = life.relationships.filter((p) => p.alive).length * 35;
  const achievements = life.achievements.length * 65;
  const stats = life.stats.happiness + life.stats.health + life.stats.smarts + life.stats.looks + life.stats.discipline;
  return Math.round(years * 12 + wealthScore + people + achievements + stats * 2 + life.decisions * 4 - life.legal.record * 120);
}

export function makeRandomCharacter(): CreateLifeInput {
  const gender: Gender = chance(0.5) ? 'Female' : 'Male';
  const place = pick(PLACES);
  return {
    firstName: gender === 'Female' ? pick(FEMALE_NAMES) : pick(MALE_NAMES),
    surname: pick(SURNAMES),
    gender,
    country: place.country,
    city: place.city,
  };
}
export function countryOptions(): Array<{ country: string; city: string; symbol: string }> {
  return PLACES;
}

function addTimeline(life: Life, text: string, kind = 'life'): void {
  life.timeline = [{ id: uid(), age: life.age, text, kind }, ...life.timeline].slice(0, 240);
}
function addTransaction(life: Life, label: string, amount: number): void {
  if (!amount) return;
  life.transactions = [{ id: uid(), age: life.age, label, amount: money(amount) }, ...life.transactions].slice(0, 180);
}
function normalize(life: Life): void {
  life.stats.happiness = clamp(life.stats.happiness);
  life.stats.health = clamp(life.stats.health);
  life.stats.smarts = clamp(life.stats.smarts);
  life.stats.looks = clamp(life.stats.looks);
  life.stats.discipline = clamp(life.stats.discipline);
  if (life.money.cash < 0) {
    life.money.debt += -life.money.cash;
    life.money.cash = 0;
  }
  life.money.cash = money(life.money.cash);
  life.money.debt = Math.max(0, money(life.money.debt));
  life.money.savings = Math.max(0, money(life.money.savings));
  life.money.investments = Math.max(0, money(life.money.investments));
  life.money.businessValue = Math.max(0, money(life.money.businessValue));
  life.money.propertyValue = Math.max(0, money(life.money.propertyValue));
  life.money.vehicleValue = Math.max(0, money(life.money.vehicleValue));
  life.stage = stageFor(life.age);
  life.healthInfo.condition = life.stats.health >= 75 ? 'Excellent' : life.stats.health >= 55 ? 'Good' : life.stats.health >= 35 ? 'Fair' : 'Poor';
}
function award(life: Life, keys: string[]): void {
  for (const key of keys) {
    if (!life.achievements.includes(key)) {
      life.achievements.push(key);
      addTimeline(life, `Achievement unlocked: ${achievementLabel(key)}.`, 'achievement');
    }
  }
}
export function achievementLabel(key: string): string {
  const labels: Record<string, string> = {
    first_steps: 'First steps', school_star: 'School star', graduate: 'Graduate', degree: 'Degree holder', first_job: 'First job', promoted: 'Promoted', millionaire: 'Millionaire', married: 'Married', parent: 'Parent', founder: 'Founder', survivor: 'Survivor', centenarian: 'Centenarian', clean_record: 'Keeping it clean', new_beginnings: 'New beginnings', heir: 'A new generation', homeowner: 'Homeowner', investor: 'Investor', well_read: 'Well read', athlete: 'Getting stronger', world_traveler: 'World traveler',
  };
  return labels[key] ?? key.replace(/_/g, ' ');
}
function checkAchievements(life: Life): void {
  const due: string[] = [];
  if (life.age >= 1) due.push('first_steps');
  if (life.education.grades >= 90) due.push('school_star');
  if (life.flags.graduated) due.push('graduate');
  if (life.flags.degree) due.push('degree');
  if (life.career.title && life.career.title !== 'Unemployed' && life.career.title !== 'Retired') due.push('first_job');
  if (life.flags.promoted) due.push('promoted');
  if (netWorth(life) >= 1000000) due.push('millionaire');
  if (life.flags.married) due.push('married');
  if (life.relationships.some((p) => p.kind === 'Child' || p.kind === 'Adopted child')) due.push('parent');
  if (life.money.businessValue > 0) due.push('founder');
  if (life.age >= 80) due.push('survivor');
  if (life.age >= 100) due.push('centenarian');
  if (life.age >= 25 && life.legal.record === 0) due.push('clean_record');
  if (life.flags.new_generation) due.push('heir');
  if (life.money.propertyValue > 0) due.push('homeowner');
  if (life.money.investments > 0) due.push('investor');
  if (life.flags.well_read) due.push('well_read');
  if (life.flags.athlete) due.push('athlete');
  if (life.flags.traveled) due.push('world_traveler');
  award(life, due);
}
function finalize(life: Life, message: string): ActionResult {
  normalize(life);
  life.peakNetWorth = Math.max(life.peakNetWorth, netWorth(life));
  checkAchievements(life);
  normalize(life);
  life.updatedAt = Date.now();
  return { life, message };
}
function applyEffects(life: Life, effects: Effect | undefined, label: string): void {
  if (!effects) return;
  life.stats.happiness += effects.happiness ?? 0;
  life.stats.health += effects.health ?? 0;
  life.stats.smarts += effects.smarts ?? 0;
  life.stats.looks += effects.looks ?? 0;
  life.stats.discipline += effects.discipline ?? 0;
  life.money.cash += effects.cash ?? 0;
  life.money.debt += effects.debt ?? 0;
  life.money.savings += effects.savings ?? 0;
  life.money.investments += effects.investments ?? 0;
  life.money.businessValue += effects.businessValue ?? 0;
  life.money.propertyValue += effects.propertyValue ?? 0;
  life.money.vehicleValue += effects.vehicleValue ?? 0;
  if (effects.cash) addTransaction(life, label, effects.cash);
  if (effects.debt && effects.debt > 0) addTransaction(life, `${label} debt`, -effects.debt);
  normalize(life);
}
function spend(life: Life, amount: number, label: string): boolean {
  if (life.money.cash < amount) return false;
  life.money.cash -= amount;
  addTransaction(life, label, -amount);
  return true;
}
function addPerson(life: Life, person: Person): void {
  life.relationships = [person, ...life.relationships];
}
function partnerOf(life: Life): Person | undefined {
  return life.relationships.find((p) => p.alive && (p.kind === 'Partner' || p.kind === 'Spouse' || p.kind === 'Fiancé' || p.kind === 'Fiance'));
}
function randomPersonName(gender?: Gender): string {
  const g = gender ?? (chance(0.5) ? 'Female' : 'Male');
  return `${g === 'Female' ? pick(FEMALE_NAMES) : pick(MALE_NAMES)} ${pick(SURNAMES)}`;
}

export function createLife(input: CreateLifeInput): Life {
  const place = PLACES.find((p) => p.country === input.country && p.city === input.city) ?? PLACES.find((p) => p.country === input.country) ?? pick(PLACES);
  const roll = Math.random();
  const familyStatus = roll < 0.25 ? 'Poor' : roll < 0.8 ? 'Middle-class' : 'Wealthy';
  const familyWealth = familyStatus === 'Poor' ? ri(4000, 18000) : familyStatus === 'Middle-class' ? ri(45000, 160000) : ri(500000, 2500000);
  const firstName = input.firstName.trim() || pick(input.gender === 'Female' ? FEMALE_NAMES : MALE_NAMES);
  const surname = input.surname.trim() || pick(SURNAMES);
  const fatherJob = pick(familyStatus === 'Poor' ? OCCUPATIONS_POOR : familyStatus === 'Middle-class' ? OCCUPATIONS_MIDDLE : OCCUPATIONS_RICH);
  const motherJob = pick(familyStatus === 'Poor' ? OCCUPATIONS_POOR : familyStatus === 'Middle-class' ? OCCUPATIONS_MIDDLE : OCCUPATIONS_RICH);
  const relationships: Person[] = [
    { id: uid(), name: randomPersonName('Male'), kind: 'Father', age: ri(27, 44), bond: ri(55, 85), alive: true },
    { id: uid(), name: randomPersonName('Female'), kind: 'Mother', age: ri(25, 42), bond: ri(60, 90), alive: true },
  ];
  const siblings = ri(0, 3);
  for (let i = 0; i < siblings; i += 1) {
    relationships.push({ id: uid(), name: randomPersonName(), kind: 'Sibling', age: ri(1, 14), bond: ri(35, 80), alive: true });
  }
  const healthBonus = familyStatus === 'Wealthy' ? 8 : familyStatus === 'Poor' ? -7 : 0;
  const life: Life = {
    id: uid(),
    firstName,
    surname,
    gender: input.gender,
    country: place.country,
    city: place.city,
    currencySymbol: place.symbol,
    age: 0,
    stage: 'Newborn',
    familyStatus,
    familyWealth,
    stats: {
      happiness: clamp(ri(45, 82) + (familyStatus === 'Wealthy' ? 8 : familyStatus === 'Poor' ? -8 : 0)),
      health: clamp(ri(55, 92) + healthBonus),
      smarts: clamp(ri(30, 90)),
      looks: clamp(ri(25, 95)),
      discipline: clamp(ri(25, 85)),
    },
    money: { cash: 0, debt: 0, savings: 0, investments: 0, businessValue: 0, propertyValue: 0, vehicleValue: 0 },
    education: { level: 'Home', grades: 70, major: '', enrolled: false, yearsLeft: 0, scholarship: false },
    career: { title: 'Unemployed', sector: '', salary: 0, performance: 50, years: 0, retired: false },
    healthInfo: { condition: 'Good', addiction: false },
    legal: { record: 0, prisonYearsLeft: 0 },
    business: { name: '', category: '' },
    relationships,
    timeline: [],
    transactions: [],
    achievements: [],
    pendingEvent: null,
    flags: { father_job_known: true },
    dead: false,
    causeOfDeath: '',
    lifetimeEarnings: 0,
    peakNetWorth: 0,
    decisions: 0,
    updatedAt: Date.now(),
  };
  addTimeline(life, `You were born in ${place.city}, ${place.country}, to a ${familyStatus.toLowerCase()} family. Your father works as a ${fatherJob} and your mother as a ${motherJob}.`, 'birth');
  return finalize(life, `Welcome to the world, ${firstName} ${surname}.`).life;
}

function eventChoices(life: Life): PendingEvent | null {
  const age = life.age;
  const partner = partnerOf(life);
  const parent = life.relationships.find((p) => p.alive && (p.kind === 'Mother' || p.kind === 'Father'));
  const events: Array<{ ok: boolean; event: PendingEvent }> = [];
  if (age === 18 && !life.flags.degree && !life.flags.university_decided) {
    events.push({ ok: true, event: { id: uid(), title: 'Graduation day', body: 'School is finished. University, work, a business, or time to think — the next chapter is yours to choose.', category: 'Education', choices: [
      { id: 'uni_finance', label: 'Study finance', detail: 'Tuition partly covered by a loan', outcome: 'You enrolled in finance and took on student debt.', effects: { cash: -3000, debt: 8000, smarts: 4, happiness: 3 }, setFlags: ['university_decided', 'enrolled'], major: 'Finance' },
      { id: 'uni_tech', label: 'Study technology', detail: 'A demanding computing degree', outcome: 'You enrolled in technology and started your degree.', effects: { cash: -3500, debt: 9000, smarts: 5, happiness: 2 }, setFlags: ['university_decided', 'enrolled'], major: 'Technology' },
      { id: 'uni_med', label: 'Study medicine', detail: 'Long, expensive, respected', outcome: 'You began medicine. The road ahead is long.', effects: { cash: -5000, debt: 14000, smarts: 6, happiness: 1 }, setFlags: ['university_decided', 'enrolled'], major: 'Medicine' },
      { id: 'work_path', label: 'Start working', detail: 'Earn now, decide later', outcome: 'You skipped university for now and focused on finding work.', effects: { happiness: 4, discipline: 2 }, setFlags: ['university_decided'] },
    ] } });
  }
  if (age >= 6 && age < 18) events.push({ ok: true, event: { id: uid(), title: 'A classmate is being mocked', body: 'A group of classmates is teasing a quieter student at lunch. Nobody else seems willing to step in.', category: 'School', choices: [
      { label: 'Stand up for them', detail: 'Risk becoming the target', outcome: 'Your classmates backed down, and you made a loyal new friend.', effects: { happiness: 6, discipline: 3 }, bondDelta: 8, id: 'defend' },
      { label: 'Walk away', detail: 'Avoid trouble', outcome: 'You walked away, but the moment stayed with you.', effects: { happiness: -5, discipline: -2 }, id: 'walk' },
      { label: 'Tell a teacher', detail: 'Let an adult handle it', outcome: 'A teacher intervened and things calmed down.', effects: { happiness: 3, smarts: 1 }, id: 'teacher' },
    ] } });
  if (age >= 13 && age < 18) events.push({ ok: true, event: { id: uid(), title: 'An invitation to party', body: 'Older students are heading to a party across town. Music, new people, and a late night are promised.', category: 'Social', choices: [
      { label: 'Go and enjoy it', detail: 'Meet people, stay out late', outcome: 'You had a wild night and came home exhausted but buzzing.', effects: { happiness: 9, health: -5, discipline: -4 }, setFlags: ['partied'], id: 'party' },
      { label: 'Stay home and study', detail: 'Protect your grades', outcome: 'You stayed in and got ahead on schoolwork.', effects: { smarts: 5, discipline: 4, happiness: -2 }, id: 'study' },
      { label: 'Go, but leave early', detail: 'A compromise', outcome: 'You enjoyed the first part of the night and left before it got messy.', effects: { happiness: 5, discipline: 2 }, id: 'early' },
    ] } });
  if (age >= 17 && age <= 18 && life.education.grades >= 78) events.push({ ok: true, event: { id: uid(), title: 'Scholarship offer', body: 'A local foundation has offered you a scholarship for strong grades. It will not arrive twice.', category: 'Education', choices: [
      { label: 'Accept the scholarship', detail: 'Lower future tuition', outcome: 'You accepted the scholarship and eased the cost of study.', effects: { happiness: 8, cash: 2500 }, setFlags: ['scholarship'], id: 'accept_scholarship' },
      { label: 'Pass it to a classmate', detail: 'You can manage without it', outcome: 'You passed the opportunity along. It felt right.', effects: { happiness: 5, discipline: 3 }, id: 'give_scholarship' },
    ] } });
  if (parent && age >= 20) events.push({ ok: true, event: { id: uid(), title: 'A family conversation', body: `${parent.name} wants to talk about money, the future, and whether everyone is pulling together.`, category: 'Family', choices: [
      { label: 'Listen carefully', detail: 'Stronger family bond', outcome: 'You listened. The conversation brought you closer.', effects: { happiness: 4 }, bondDelta: 10, bondPersonId: parent.id, id: 'listen' },
      { label: 'Change the subject', detail: 'Avoid the hard parts', outcome: 'You dodged the conversation and tension lingered.', effects: { happiness: -3 }, bondDelta: -6, bondPersonId: parent.id, id: 'dodge' },
    ] } });
  if (life.career.title !== 'Unemployed' && life.career.salary > 0 && age < 65) events.push({ ok: true, event: { id: uid(), title: 'A bigger project lands on your desk', body: 'Your manager wants you to lead a visible project. It could accelerate your career — or expose every weakness.', category: 'Work', choices: [
      { label: 'Lead it', detail: 'High risk, high reward', outcome: 'You led the project. People noticed your work.', effects: { discipline: 3, happiness: 4, cash: 1500 }, setFlags: ['promoted'], id: 'lead_project' },
      { label: 'Support someone else', detail: 'Safer and steadier', outcome: 'You supported the team and kept things stable.', effects: { happiness: 2, discipline: 2 }, id: 'support_project' },
      { label: 'Ask for a raise first', detail: 'Name your price', outcome: 'You negotiated firmly and improved your pay.', effects: { happiness: 3, cash: 2500 }, id: 'raise' },
    ] } });
  if (partner && age >= 18) events.push({ ok: true, event: { id: uid(), title: partner.name.split(' ')[0] + ' is feeling distant', body: 'Your partner says you have been busy and distracted. A honest conversation could bring you closer.', category: 'Relationship', choices: [
      { label: 'Make time tonight', detail: 'Put phones away', outcome: 'You made real time for each other and reconnected.', effects: { happiness: 6 }, bondDelta: 12, bondPersonId: partner.id, id: 'reconnect' },
      { label: 'Give them space', detail: 'Back off for now', outcome: 'You gave space, but the distance grew.', effects: { happiness: -5 }, bondDelta: -8, bondPersonId: partner.id, id: 'space' },
    ] } });
  if (life.money.cash >= 1000 && age >= 18) events.push({ ok: true, event: { id: uid(), title: 'An investment idea', body: 'A friend swears a small company is about to take off. The pitch is confident; the paperwork is thin.', category: 'Money', choices: [
      { label: 'Invest a little', detail: 'Risk a small amount', outcome: 'Your small investment paid off surprisingly well.', effects: { cash: -500, investments: 950, happiness: 4 }, id: 'invest_small' },
      { label: 'Invest properly', detail: 'A meaningful stake', outcome: 'You backed the company. The year ended mixed, but the stake held value.', effects: { cash: -2000, investments: 3100, happiness: 3 }, id: 'invest_big' },
      { label: 'Pass', detail: 'Keep your cash safe', outcome: 'You passed. Boring, but your balance stayed intact.', effects: { discipline: 2 }, id: 'pass_invest' },
    ] } });
  if (age >= 16 && life.money.cash >= 50) events.push({ ok: true, event: { id: uid(), title: 'A wallet on the pavement', body: 'You found a wallet with cash and cards inside. No one is watching — yet.', category: 'Money', choices: [
      { label: ' hand it in', detail: 'Do the right thing', outcome: 'The owner thanked you and slipped you a reward.', effects: { cash: 150, happiness: 6, discipline: 3 }, id: 'wallet_honest' },
      { label: 'Keep the cash', detail: 'No one will know', outcome: 'You kept the cash. It felt good for a minute, then less so.', effects: { cash: 300, happiness: -4, discipline: -5 }, id: 'wallet_keep' },
    ] } });
  if (life.money.vehicleValue > 0) events.push({ ok: true, event: { id: uid(), title: 'Strange noise from the car', body: 'Your vehicle is making a grinding sound whenever you turn. A mechanic will cost money now or more later.', category: 'Assets', choices: [
      { label: 'Repair it properly', detail: 'Fix it before it worsens', outcome: 'The repair hurt your wallet but saved bigger trouble.', effects: { cash: -900, happiness: 2 }, id: 'car_repair' },
      { label: 'Ignore it', detail: 'Hope it goes away', outcome: 'The noise got worse and the repair became far more expensive.', effects: { cash: -1800, happiness: -7, vehicleValue: -1200 }, id: 'car_ignore' },
    ] } });
  if (age >= 8) events.push({ ok: true, event: { id: uid(), title: 'A sudden illness', body: 'A fever and aching muscles hit hard. Rest and proper care matter now.', category: 'Health', choices: [
      { label: 'See a doctor', detail: 'Proper treatment', outcome: 'You recovered quickly with medicine and rest.', effects: { cash: -250, health: 5, happiness: 2 }, id: 'illness_doctor' },
      { label: 'Ride it out at home', detail: 'Save money, risk more', outcome: 'The illness lingered longer than expected.', effects: { health: -9, happiness: -4 }, id: 'illness_home' },
    ] } });
  if (life.legal.record > 0 && age >= 16) events.push({ ok: true, event: { id: uid(), title: 'A second chance', body: 'A community program could help clear the path after your record. It takes effort and honesty.', category: 'Legal', choices: [
      { label: 'Join the program', detail: 'Work toward a clean slate', outcome: 'You completed the program and rebuilt trust.', effects: { happiness: 6, discipline: 6 }, setFlags: ['rehabilitated'], id: 'rehab_program' },
      { label: 'Ignore it', detail: 'Move on alone', outcome: 'You skipped the program. Old doors stayed closed.', effects: { happiness: -3 }, id: 'rehab_ignore' },
    ] } });
  if (age < 5) events.push({ ok: true, event: { id: uid(), title: 'A new toy catches your eye', body: 'A bright toy in a shop window has completely captured your attention.', category: 'Childhood', choices: [
      { label: 'Point and ask', detail: 'Maximum toddler charm', outcome: 'You charmed a toy out of the adults.', effects: { happiness: 7 }, id: 'toy_ask' },
      { label: 'Build something instead', detail: 'Blocks and imagination', outcome: 'You built a tower and felt deeply proud.', effects: { happiness: 5, smarts: 3 }, id: 'toy_build' },
    ] } });
  if (age >= 25 && parent && !life.flags.inherited) events.push({ ok: true, event: { id: uid(), title: 'Family wealth arrives', body: 'A family inheritance has been settled in your favour. It is a significant sum — and a significant responsibility.', category: 'Money', choices: [
      { label: 'Save most of it', detail: 'Protect the windfall', outcome: 'You saved the inheritance and kept your feet on the ground.', effects: { savings: 8000, happiness: 6 }, setFlags: ['inherited'], id: 'inherit_save' },
      { label: 'Invest it', detail: 'Put it to work', outcome: 'You invested the inheritance for the long term.', effects: { investments: 9000, cash: -1000, happiness: 5 }, setFlags: ['inherited'], id: 'inherit_invest' },
      { label: 'Enjoy some now', detail: 'Celebrate this chapter', outcome: 'You enjoyed part of the inheritance and saved the rest.', effects: { cash: 4000, savings: 3000, happiness: 9 }, setFlags: ['inherited'], id: 'inherit_spend' },
    ] } });
  const available = events.filter((e) => e.ok);
  if (!available.length) return null;
  return pick(available).event;
}

function deathRisk(life: Life): { risk: number; cause: string } {
  let risk = 0.001;
  if (life.age >= 60) risk = 0.012;
  if (life.age >= 75) risk = 0.045;
  if (life.age >= 85) risk = 0.10;
  if (life.age >= 95) risk = 0.18;
  if (life.stats.health < 20) risk += 0.05;
  if (life.healthInfo.addiction) risk += 0.015;
  if (life.legal.prisonYearsLeft > 0) risk += 0.004;
  const cause = life.stats.health < 30 ? pick(CAUSES) : life.age >= 75 ? 'old age' : pick(CAUSES);
  return { risk, cause };
}

export function ageUp(input: Life): ActionResult {
  const life = cloneLife(input);
  if (life.dead) return { life, message: 'This life has ended. Start a new life or continue as a child.' };
  if (life.pendingEvent) return { life, message: 'Make your decision first, then age up.' };
  life.age += 1;
  life.decisions += 1;
  addTimeline(life, `You turned ${life.age}.`, 'birthday');
  // Relationships age and drift.
  for (const person of life.relationships) {
    if (!person.alive) continue;
    person.age += 1;
    person.bond = clamp(person.bond + ri(-3, 4));
    if (person.age > 72 && chance(0.06)) {
      person.alive = false;
      addTimeline(life, `${person.name}, your ${person.kind.toLowerCase()}, has died at ${person.age}.`, 'family');
      life.stats.happiness -= 12;
      if ((person.kind === 'Mother' || person.kind === 'Father') && life.age >= 18 && !life.flags.inherited) {
        const inheritance = Math.max(1000, Math.round(life.familyWealth * 0.18));
        life.money.cash += inheritance;
        life.flags.inherited = true;
        addTransaction(life, 'Inheritance', inheritance);
        addTimeline(life, `You inherited ${formatMoney(life, inheritance)} from your family estate.`, 'money');
      }
    }
  }
  // Education progression.
  if (life.age === 5) { life.education.level = 'Primary school'; addTimeline(life, 'You started primary school.', 'education'); }
  if (life.age === 13) { life.education.level = 'High school'; addTimeline(life, 'You moved up to high school.', 'education'); }
  if (life.age >= 5 && life.age < 18) {
    const drift = Math.round((life.stats.smarts - 55) / 18 + (life.stats.discipline - 50) / 22 + rf(-3, 4));
    life.education.grades = clamp(life.education.grades + drift, 0, 100);
    if (life.age === 18) { life.education.level = 'High-school graduate'; life.flags.graduated = true; addTimeline(life, `You graduated with grades of ${life.education.grades}%.`, 'education'); }
  }
  if (life.education.enrolled) {
    life.education.yearsLeft -= 1;
    life.education.level = `University — ${life.education.major}`;
    life.education.grades = clamp(life.education.grades + ri(-2, 6));
    if (life.education.yearsLeft <= 0) {
      life.education.enrolled = false;
      life.education.level = `Degree in ${life.education.major}`;
      life.flags.degree = true;
      addTimeline(life, `You completed your degree in ${life.education.major}.`, 'education');
    }
  }
  // Annual finances.
  const inPrison = life.legal.prisonYearsLeft > 0;
  if (life.career.salary > 0 && !inPrison) {
    const gross = life.career.retired ? Math.round(life.career.salary * 0.4) : life.career.salary;
    life.lifetimeEarnings += gross;
    const taxRate = gross >= 100000 ? 0.24 : gross >= 40000 ? 0.17 : 0.10;
    const netPay = Math.round(gross * (1 - taxRate));
    life.money.cash += netPay;
    addTransaction(life, life.career.retired ? 'Pension after tax' : `${life.career.title} salary after tax`, netPay);
    life.career.years += 1;
    life.career.performance = clamp(life.career.performance + ri(-5, 7) + Math.round((life.stats.discipline - 50) / 12));
    if (!life.career.retired && life.career.performance >= 78 && chance(0.35)) {
      life.career.salary = Math.round(life.career.salary * 1.14);
      life.flags.promoted = true;
      addTimeline(life, `You were promoted at work. Your salary is now ${formatMoney(life, life.career.salary)}.`, 'career');
    } else if (!life.career.retired && life.career.performance < 25 && chance(0.3)) {
      addTimeline(life, 'Your performance slipped and you were let go from your job.', 'career');
      life.career = { title: 'Unemployed', sector: '', salary: 0, performance: 50, years: 0, retired: false };
      life.stats.happiness -= 10;
    }
    if (life.career.retired) addTimeline(life, 'Your pension covered part of this year’s living costs.', 'money');
  }
  if (life.age >= 10 && life.age < 18 && life.familyStatus !== 'Poor') {
    const allowance = life.familyStatus === 'Wealthy' ? 600 : 200;
    life.money.cash += allowance;
    addTransaction(life, 'Allowance', allowance);
  }
  if (life.money.businessValue > 0) {
    const profitRate = rf(-0.08, 0.18);
    const profit = Math.round(life.money.businessValue * profitRate);
    life.money.cash += profit;
    life.money.businessValue = Math.max(0, Math.round(life.money.businessValue * (1 + profitRate * 0.35)));
    addTransaction(life, `${life.business.name || 'Business'} profit`, profit);
    if (profit < 0) addTimeline(life, `Your business lost ${formatMoney(life, -profit)} this year.`, 'business');
    if (profit > 0) addTimeline(life, `Your business made ${formatMoney(life, profit)} this year.`, 'business');
  }
  if (life.money.investments > 0) {
    const ret = rf(-0.10, 0.14);
    const gain = Math.round(life.money.investments * ret);
    life.money.investments = Math.max(0, life.money.investments + gain);
    addTransaction(life, 'Investment return', gain);
  }
  if (life.money.savings > 0) {
    const interest = Math.round(life.money.savings * 0.03);
    life.money.savings += interest;
    addTransaction(life, 'Savings interest', interest);
  }
  if (life.money.propertyValue > 0) life.money.propertyValue = Math.round(life.money.propertyValue * rf(0.98, 1.06));
  if (life.money.vehicleValue > 0) life.money.vehicleValue = Math.round(life.money.vehicleValue * 0.88);
  if (life.money.debt > 0) {
    const interest = Math.round(life.money.debt * 0.07);
    life.money.debt += interest;
    addTransaction(life, 'Debt interest', -interest);
  }
  if (life.age >= 18 && !inPrison) {
    const children = life.relationships.filter((p) => p.alive && (p.kind === 'Child' || p.kind === 'Adopted child') && p.age < 18).length;
    let expenses = 9000 + children * 4500;
    if (life.money.propertyValue > 0) expenses += Math.round(life.money.propertyValue * 0.015);
    if (life.money.vehicleValue > 0) expenses += 1800;
    life.money.cash -= expenses;
    addTransaction(life, 'Annual living expenses', -expenses);
  }
  if (inPrison) {
    life.legal.prisonYearsLeft -= 1;
    life.stats.happiness -= 7;
    life.stats.health -= 3;
    addTimeline(life, `You served another year in prison. ${life.legal.prisonYearsLeft > 0 ? `${life.legal.prisonYearsLeft} year(s) remain.` : 'Your sentence is complete and you have been released.'}`, 'legal');
    if (life.legal.prisonYearsLeft <= 0) life.career = { title: 'Unemployed', sector: '', salary: 0, performance: 50, years: 0, retired: false };
  }
  // Health drift.
  const healthDrift = life.age < 40 ? ri(-2, 3) : life.age < 65 ? ri(-5, 2) : ri(-8, 0);
  life.stats.health += healthDrift + (life.flags.athlete ? 1 : 0);
  life.stats.happiness += ri(-3, 4);
  if (life.age === 65 && life.career.title !== 'Unemployed' && !life.career.retired) addTimeline(life, 'You reached retirement age. You can retire from the Career tab.', 'career');
  normalize(life);
  const death = deathRisk(life);
  if (life.stats.health <= 0 || chance(death.risk)) {
    life.dead = true;
    life.causeOfDeath = life.stats.health <= 0 ? 'a long illness' : death.cause;
    addTimeline(life, `You died at ${life.age} from ${life.causeOfDeath}.`, 'death');
    life.pendingEvent = null;
    return finalize(life, `You died at ${life.age} from ${life.causeOfDeath}. Your legacy is recorded.`);
  }
  life.pendingEvent = chance(0.72) ? eventChoices(life) : null;
  return finalize(life, life.pendingEvent ? `Age ${life.age}: ${life.pendingEvent.title}.` : `You turned ${life.age}.`);
}

export function chooseEvent(input: Life, choiceId: string): ActionResult {
  const life = cloneLife(input);
  const pending = life.pendingEvent;
  if (!pending) return { life, message: 'There is no decision waiting.' };
  const choice = pending.choices.find((c) => c.id === choiceId);
  if (!choice) return { life, message: 'That choice is no longer available.' };
  life.decisions += 1;
  applyEffects(life, choice.effects, choice.label);
  if (choice.bondDelta && choice.bondPersonId) {
    const person = life.relationships.find((p) => p.id === choice.bondPersonId);
    if (person) person.bond = clamp(person.bond + choice.bondDelta);
  }
  if (choice.setFlags) for (const flag of choice.setFlags) life.flags[flag] = true;
  if (choice.major) {
    life.education.major = choice.major;
    life.education.enrolled = true;
    life.education.yearsLeft = choice.major === 'Medicine' ? 5 : 3;
    life.education.level = `University — ${choice.major}`;
  }
  if (choice.id === 'accept_scholarship') life.education.scholarship = true;
  addTimeline(life, `${pending.title}: ${choice.outcome}`, 'event');
  life.pendingEvent = null;
  if (life.stats.health <= 0) {
    life.dead = true;
    life.causeOfDeath = 'a long illness';
    addTimeline(life, `You died at ${life.age} from ${life.causeOfDeath}.`, 'death');
  }
  return finalize(life, choice.outcome);
}

function noAction(life: Life, message: string): ActionResult {
  return finalize(life, message);
}
function needAge(life: Life, minAge: number, actionName: string): string | null {
  return life.age >= minAge ? null : `${actionName} is available from age ${minAge}. You are ${life.age}.`;
}

export function performAction(input: Life, actionId: string, optionId?: string): ActionResult {
  const life = cloneLife(input);
  if (life.dead) return { life, message: 'This life has ended.' };
  if (life.pendingEvent) return { life, message: 'Decide the current event first.' };
  const inPrison = life.legal.prisonYearsLeft > 0;
  const blockedInPrison = !['rest', 'read', 'good_behavior', 'meditate', 'therapy'].includes(actionId);
  if (inPrison && blockedInPrison) return noAction(life, 'You are in prison. Rest, read, meditate, or earn good behaviour until release.');
  const partner = partnerOf(life);
  switch (actionId) {
    case 'gym': {
      const blocked = needAge(life, 12, 'The gym'); if (blocked) return noAction(life, blocked);
      if (!spend(life, 300, 'Gym membership')) return noAction(life, 'You need more cash for the gym.');
      life.stats.health += 7; life.stats.looks += 3; life.stats.discipline += 4; life.flags.athlete = true;
      addTimeline(life, 'You trained hard at the gym.', 'activity');
      return finalize(life, 'Training done. Health and discipline rise.');
    }
    case 'walk':
      life.stats.health += 4; life.stats.happiness += 2;
      addTimeline(life, 'You went for a long walk.', 'activity');
      return finalize(life, 'A clear head and a stronger body.');
    case 'meditate':
      life.stats.happiness += 5; life.stats.discipline += 3;
      addTimeline(life, 'You meditated and cleared your mind.', 'activity');
      return finalize(life, 'Calmer and more focused.');
    case 'read':
      life.stats.smarts += 4; life.flags.well_read = true;
      if (life.age >= 5 && life.age < 18) life.education.grades = clamp(life.education.grades + 3);
      addTimeline(life, 'You spent serious time reading.', 'activity');
      return finalize(life, 'Knowledge grows page by page.');
    case 'party': {
      const blocked = needAge(life, 13, 'Partying'); if (blocked) return noAction(life, blocked);
      if (!spend(life, 200, 'Party night')) return noAction(life, 'You need more cash for a night out.');
      life.stats.happiness += 9; life.stats.health -= 4; life.stats.discipline -= 3;
      addTimeline(life, 'You partied late into the night.', 'activity');
      return finalize(life, 'A fun night, paid for in the morning.');
    }
    case 'vacation': {
      if (!spend(life, 2500, 'Vacation')) return noAction(life, 'A vacation costs 2,500. You do not have enough cash yet.');
      life.stats.happiness += 13; life.stats.health += 4; life.flags.traveled = true;
      addTimeline(life, 'You took a proper vacation and came back refreshed.', 'activity');
      return finalize(life, 'Travel changes you — and this trip lifted your spirits.');
    }
    case 'shopping': {
      if (!spend(life, 700, 'Shopping')) return noAction(life, 'You need 700 for a shopping trip.');
      life.stats.looks += 4; life.stats.happiness += 6;
      addTimeline(life, 'You bought new clothes and treated yourself.', 'activity');
      return finalize(life, 'Looking sharp.');
    }
    case 'hobby':
      life.stats.smarts += 2; life.stats.happiness += 6; life.stats.discipline += 2;
      addTimeline(life, 'You spent time on a hobby you love.', 'activity');
      return finalize(life, 'A hobby well spent.');
    case 'appearance': {
      if (!spend(life, 1500, 'Appearance clinic')) return noAction(life, 'The appearance clinic costs 1,500.');
      life.stats.looks += 9; life.stats.happiness += 4;
      addTimeline(life, 'You invested in how you look — and it shows.', 'activity');
      return finalize(life, 'A noticeable glow-up.');
    }
    case 'doctor':
      if (!spend(life, 400, 'Doctor visit')) return noAction(life, 'You need 400 for the doctor.');
      life.stats.health += 10;
      addTimeline(life, 'You saw a doctor and treated what ailed you.', 'health');
      return finalize(life, 'Checked, treated, and feeling better.');
    case 'rest':
      life.stats.health += 3; life.stats.happiness += 2;
      addTimeline(life, 'You rested and recovered.', 'activity');
      return finalize(life, 'Rest did its quiet work.');
    case 'therapy':
      if (!spend(life, 800, 'Therapy')) return noAction(life, 'Therapy costs 800.');
      life.stats.happiness += 9; life.stats.discipline += 2;
      if (life.healthInfo.addiction && chance(0.6)) { life.healthInfo.addiction = false; addTimeline(life, 'Therapy helped you break an addiction.', 'health'); }
      return finalize(life, 'A clearer, steadier mind.');
    case 'rehab':
      if (!spend(life, 3000, 'Rehab program')) return noAction(life, 'Rehab costs 3,000.');
      if (life.healthInfo.addiction) { life.healthInfo.addiction = false; life.stats.health += 12; addTimeline(life, 'You completed rehab and chose recovery.', 'health'); return finalize(life, 'Recovery is possible — and you took it.'); }
      life.stats.health += 5;
      return finalize(life, 'A healthy reset.');
    case 'family_time': {
      const parent = life.relationships.find((p) => p.alive && (p.kind === 'Mother' || p.kind === 'Father'));
      if (!parent) return noAction(life, 'No parent is here to spend time with.');
      parent.bond = clamp(parent.bond + 9); life.stats.happiness += 5;
      addTimeline(life, `You spent quality time with ${parent.name}.`, 'family');
      return finalize(life, `Time with ${parent.name} strengthened your bond.`);
    }
    case 'spend_time': {
      const person = life.relationships.find((p) => p.id === optionId && p.alive);
      if (!person) return noAction(life, 'That person is not available.');
      person.bond = clamp(person.bond + 8); life.stats.happiness += 4;
      addTimeline(life, `You spent time with ${person.name}.`, 'relationship');
      return finalize(life, `Your bond with ${person.name} grew stronger.`);
    }
    case 'friend_time': {
      const friend = life.relationships.find((p) => p.alive && p.kind === 'Friend');
      if (!friend) return noAction(life, 'You have no friend yet. Make one below.');
      friend.bond = clamp(friend.bond + 9); life.stats.happiness += 6;
      addTimeline(life, `You caught up with ${friend.name}.`, 'relationship');
      return finalize(life, `Good time with ${friend.name}.`);
    }
    case 'study_hard': {
      if (life.age < 5 || life.age >= 65) return noAction(life, 'Studying hard fits school and university years.');
      life.stats.smarts += 5; life.stats.discipline += 5; life.stats.happiness -= 2;
      if (life.age < 18 || life.education.enrolled) life.education.grades = clamp(life.education.grades + 7);
      addTimeline(life, 'You studied hard and it showed in your grades.', 'education');
      return finalize(life, 'Discipline pays off in the classroom.');
    }
    case 'skip_class': {
      if (life.age < 6 || life.age >= 18) return noAction(life, 'Skipping class is a school-years temptation.');
      life.education.grades = clamp(life.education.grades - 6); life.stats.happiness += 5; life.stats.discipline -= 4;
      addTimeline(life, 'You skipped class and enjoyed the freedom — for now.', 'education');
      return finalize(life, 'Freedom today, consequences in your grades.');
    }
    case 'scholarship': {
      if (life.age < 16 || life.age > 18) return noAction(life, 'Scholarships are decided around ages 16–18.');
      if (life.education.scholarship) return noAction(life, 'You already hold a scholarship.');
      if (chance(0.25 + life.education.grades / 180 + life.stats.smarts / 300)) {
        life.education.scholarship = true; life.money.cash += 3000; addTransaction(life, 'Scholarship', 3000);
        addTimeline(life, 'You won a scholarship worth 3,000.', 'education');
        return finalize(life, 'Scholarship secured.');
      }
      addTimeline(life, 'Your scholarship application was not successful this time.', 'education');
      return finalize(life, 'Not this time — your grades still decide your options.');
    }
    case 'university': {
      const majors: Record<string, { tuition: number; years: number }> = { Finance: { tuition: 12000, years: 3 }, Technology: { tuition: 14000, years: 3 }, Medicine: { tuition: 22000, years: 5 }, Law: { tuition: 16000, years: 4 }, Business: { tuition: 11000, years: 3 } };
      const major = majors[optionId ?? 'Finance'] ? (optionId ?? 'Finance') : 'Finance';
      const spec = majors[major] as { tuition: number; years: number };
      if (life.age < 18) return noAction(life, 'University starts at 18.');
      if (life.education.enrolled) return noAction(life, 'You are already enrolled.');
      if (life.flags.degree) return noAction(life, 'You already hold a degree.');
      const discount = life.education.scholarship ? 0.45 : 1;
      const tuition = Math.round(spec.tuition * discount);
      const upfront = Math.round(tuition * 0.3);
      if (life.money.cash < upfront) return noAction(life, `Enrollment needs ${formatMoney(life, upfront)} upfront (the rest goes on a student loan).`);
      life.money.cash -= upfront; addTransaction(life, `${major} tuition upfront`, -upfront);
      life.money.debt += tuition - upfront; addTransaction(life, 'Student loan', -(tuition - upfront));
      life.education.major = major; life.education.enrolled = true; life.education.yearsLeft = spec.years; life.education.level = `University — ${major}`; life.flags.university_decided = true;
      addTimeline(life, `You enrolled in ${major}. Graduation is ${spec.years} year(s) away.`, 'education');
      return finalize(life, `Enrolled in ${major}.`);
    }
    case 'drop_out':
      if (!life.education.enrolled) return noAction(life, 'You are not enrolled right now.');
      life.education.enrolled = false; life.education.yearsLeft = 0; life.education.level = 'Dropped out'; life.stats.happiness += 3;
      addTimeline(life, 'You dropped out of your course.', 'education');
      return finalize(life, 'Course ended early. The debt remains.');
    case 'apply_job': {
      const tier = optionId ?? 'entry';
      if (life.age < 16) return noAction(life, 'Jobs start at 16 (full-time roles at 18).');
      if (life.career.salary > 0 && !life.career.retired) return noAction(life, 'You already have a job. Resign first if you want to switch.');
      const hasDegree = Boolean(life.flags.degree);
      if (tier === 'professional' && !hasDegree) return noAction(life, 'Professional roles need a degree.');
      if (tier === 'executive' && (!hasDegree || life.age < 28)) return noAction(life, 'Executive roles need a degree and age 28+.');
      const odds = tier === 'entry' ? 0.82 : tier === 'professional' ? 0.5 + life.stats.smarts / 250 : 0.28 + life.stats.smarts / 350;
      if (!chance(odds)) { addTimeline(life, 'Your job application was not successful.', 'career'); return finalize(life, 'No offer this time. Keep applying or build skills.'); }
      const jobs: Record<string, { title: string; sector: string; salary: number }> = {
        entry: pick([{ title: 'Office Assistant', sector: 'Admin', salary: 26000 }, { title: 'Sales Associate', sector: 'Retail', salary: 28000 }, { title: 'Junior Accountant', sector: 'Finance', salary: 30000 }]),
        professional: pick([{ title: life.education.major ? `${life.education.major} Specialist` : 'Analyst', sector: life.education.major || 'Finance', salary: 68000 }, { title: 'Financial Analyst', sector: 'Finance', salary: 72000 }, { title: 'Software Developer', sector: 'Technology', salary: 78000 }]),
        executive: { title: 'Operations Manager', sector: 'Management', salary: 135000 },
      };
      const job = jobs[tier] ?? jobs.entry;
      life.career = { title: job.title, sector: job.sector, salary: job.salary, performance: clamp(45 + life.stats.discipline / 3), years: 0, retired: false };
      addTimeline(life, `You were hired as a ${job.title} earning ${formatMoney(life, job.salary)} a year.`, 'career');
      return finalize(life, `Hired as ${job.title}.`);
    }
    case 'work_hard':
      if (!life.career.salary || life.career.retired) return noAction(life, 'You need a job to work hard at.');
      life.career.performance = clamp(life.career.performance + 10); life.stats.discipline += 3; life.stats.happiness -= 2;
      addTimeline(life, 'You put in extra effort at work.', 'career');
      return finalize(life, 'Your manager noticed the effort.');
    case 'promotion': {
      if (!life.career.salary || life.career.retired) return noAction(life, 'You need a job first.');
      if (life.career.performance < 55) return noAction(life, 'Your performance is not strong enough for a promotion yet. Work hard first.');
      if (chance(0.62)) {
        life.career.salary = Math.round(life.career.salary * 1.16); life.career.performance = clamp(life.career.performance - 8); life.flags.promoted = true;
        addTimeline(life, `Promoted! Your salary is now ${formatMoney(life, life.career.salary)}.`, 'career');
        return finalize(life, 'Promotion secured.');
      }
      addTimeline(life, 'A promotion was discussed but not granted this year.', 'career');
      return finalize(life, 'Not yet — keep performing.');
    }
    case 'resign':
      if (!life.career.salary) return noAction(life, 'You have no job to resign from.');
      life.career = { title: 'Unemployed', sector: '', salary: 0, performance: 50, years: 0, retired: false };
      addTimeline(life, 'You resigned from your job.', 'career');
      return finalize(life, 'Resigned. Income stops until you apply again.');
    case 'retire':
      if (life.age < 50) return noAction(life, 'Retirement is available from age 50.');
      if (!life.career.salary) return noAction(life, 'You need a career to retire from.');
      life.career.retired = true; life.career.title = 'Retired';
      addTimeline(life, 'You retired. A pension now covers part of your costs.', 'career');
      return finalize(life, 'Retired — pension income replaces your salary.');
    case 'start_business': {
      const categories: Record<string, { cost: number; name: string }> = { Café: { cost: 12000, name: 'Café' }, Tech: { cost: 30000, name: 'Tech Studio' }, Retail: { cost: 18000, name: 'Retail Shop' }, Fitness: { cost: 20000, name: 'Fitness Studio' } };
      const category = categories[optionId ?? 'Café'] ? (optionId ?? 'Café') : 'Café';
      const spec = categories[category] as { cost: number; name: string };
      if (life.age < 18) return noAction(life, 'Businesses start at 18.');
      if (life.money.businessValue > 0) return noAction(life, 'You already own a business. Expand or sell it first.');
      if (!spend(life, spec.cost, `${category} startup`)) return noAction(life, `Starting a ${category} costs ${formatMoney(life, spec.cost)}.`);
      life.business = { name: `${spec.name} ${life.surname}`, category };
      life.money.businessValue = Math.round(spec.cost * 1.15);
      addTimeline(life, `You founded ${life.business.name}. It returns a profit or loss each year.`, 'business');
      return finalize(life, `${life.business.name} is open for business.`);
    }
    case 'expand_business':
      if (!life.money.businessValue) return noAction(life, 'You need a business first.');
      if (!spend(life, 8000, 'Business expansion')) return noAction(life, 'Expansion costs 8,000.');
      life.money.businessValue += 10000;
      addTimeline(life, 'You expanded your business.', 'business');
      return finalize(life, 'Bigger premises, bigger potential.');
    case 'sell_business':
      if (!life.money.businessValue) return noAction(life, 'You have no business to sell.');
      life.money.cash += life.money.businessValue; addTransaction(life, 'Business sale', life.money.businessValue);
      addTimeline(life, `You sold ${life.business.name} for ${formatMoney(life, life.money.businessValue)}.`, 'business');
      life.money.businessValue = 0; life.business = { name: '', category: '' };
      return finalize(life, 'Business sold.');
    case 'make_friend': {
      const name = randomPersonName();
      addPerson(life, { id: uid(), name, kind: 'Friend', age: Math.max(3, life.age + ri(-3, 3)), bond: ri(35, 60), alive: true });
      life.stats.happiness += 4;
      addTimeline(life, `You became friends with ${name}.`, 'relationship');
      return finalize(life, `New friend: ${name}.`);
    }
    case 'find_date': {
      const blocked = needAge(life, 16, 'Dating'); if (blocked) return noAction(life, blocked);
      if (partner) return noAction(life, `You are already with ${partner.name}.`);
      const name = randomPersonName();
      addPerson(life, { id: uid(), name, kind: 'Partner', age: Math.max(16, life.age + ri(-4, 4)), bond: clamp(35 + life.stats.looks / 2 + ri(-5, 10)), alive: true });
      life.stats.happiness += 7;
      addTimeline(life, `You started dating ${name}.`, 'relationship');
      return finalize(life, `You started dating ${name}.`);
    }
    case 'propose':
      if (!partner) return noAction(life, 'You need a partner first.');
      if (life.age < 18) return noAction(life, 'Marriage starts at 18.');
      if (partner.bond < 55) { partner.bond = clamp(partner.bond - 5); addTimeline(life, `${partner.name} was not ready when you proposed.`, 'relationship'); return finalize(life, 'They said not yet.'); }
      partner.kind = 'Fiancé'; partner.bond = clamp(partner.bond + 12); life.stats.happiness += 10;
      addTimeline(life, `You proposed to ${partner.name} — and they said yes.`, 'relationship');
      return finalize(life, 'Engaged!');
    case 'marry': {
      const fiance = life.relationships.find((p) => p.alive && (p.kind === 'Fiancé' || p.kind === 'Fiance'));
      if (!fiance) return noAction(life, 'Propose first, then marry.');
      if (!spend(life, 3000, 'Wedding')) return noAction(life, 'A wedding costs 3,000.');
      fiance.kind = 'Spouse'; fiance.bond = clamp(fiance.bond + 15); life.flags.married = true; life.stats.happiness += 12;
      addTimeline(life, `You married ${fiance.name}.`, 'relationship');
      return finalize(life, `Married to ${fiance.name}.`);
    }
    case 'have_child': {
      if (!partner) return noAction(life, 'You need a partner for this.');
      if (life.age < 18 || life.age > 52) return noAction(life, 'Children are possible between 18 and 52.');
      if (partner.bond < 45) return noAction(life, 'Your relationship needs to be stronger first.');
      if (!spend(life, 2000, 'Baby costs')) return noAction(life, 'You need 2,000 for baby costs.');
      const name = randomPersonName();
      addPerson(life, { id: uid(), name, kind: 'Child', age: 0, bond: 85, alive: true });
      life.stats.happiness += 10;
      addTimeline(life, `Your child ${name} was born.`, 'family');
      return finalize(life, `Welcome, ${name} — your child.`);
    }
    case 'adopt_child': {
      if (life.age < 21) return noAction(life, 'Adoption is available from 21.');
      if (!spend(life, 8000, 'Adoption costs')) return noAction(life, 'Adoption costs 8,000.');
      const name = randomPersonName();
      addPerson(life, { id: uid(), name, kind: 'Adopted child', age: ri(0, 8), bond: 80, alive: true });
      life.stats.happiness += 9;
      addTimeline(life, `You adopted ${name}.`, 'family');
      return finalize(life, `Welcome home, ${name}.`);
    }
    case 'cheat':
      if (!partner) return noAction(life, 'You have no partner to cheat on.');
      partner.bond = clamp(partner.bond - 28); life.stats.happiness += 4; life.stats.discipline -= 6;
      if (chance(0.45)) {
        addTimeline(life, `${partner.name} found out and ended the relationship.`, 'relationship');
        life.relationships = life.relationships.filter((p) => p.id !== partner.id);
        life.flags.married = false;
        return finalize(life, 'You were caught. The relationship is over.');
      }
      addTimeline(life, 'You cheated on your partner and carried the secret.', 'relationship');
      return finalize(life, 'A secret kept — for now.');
    case 'break_up':
      if (!partner) return noAction(life, 'No partner to break up with.');
      addTimeline(life, `You ended things with ${partner.name}.`, 'relationship');
      life.relationships = life.relationships.filter((p) => p.id !== partner.id);
      life.flags.married = false; life.stats.happiness -= 8;
      return finalize(life, 'The relationship is over.');
    case 'divorce': {
      const spouse = life.relationships.find((p) => p.alive && p.kind === 'Spouse');
      if (!spouse) return noAction(life, 'You are not married.');
      const settlement = Math.min(25000, Math.max(2000, Math.round(netWorth(life) * 0.2)));
      life.money.cash -= settlement; addTransaction(life, 'Divorce settlement', -settlement);
      life.relationships = life.relationships.filter((p) => p.id !== spouse.id);
      life.flags.married = false; life.stats.happiness -= 10;
      addTimeline(life, `You divorced ${spouse.name}. Settlement: ${formatMoney(life, settlement)}.`, 'relationship');
      return finalize(life, 'Divorce finalised.');
    }
    case 'save_money': {
      const amount = Math.min(life.money.cash, Math.max(100, Math.round(life.money.cash * 0.1)));
      if (amount <= 0) return noAction(life, 'No cash to save yet.');
      life.money.cash -= amount; life.money.savings += amount; addTransaction(life, 'Moved to savings', -amount);
      return finalize(life, `Saved ${formatMoney(life, amount)}. It earns interest each year.`);
    }
    case 'invest': {
      const amount = Math.min(life.money.cash, 1000);
      if (amount < 100) return noAction(life, 'Investing starts with at least 100 in cash.');
      life.money.cash -= amount; life.money.investments += amount; addTransaction(life, 'Invested', -amount);
      addTimeline(life, `You invested ${formatMoney(life, amount)}. Returns arrive yearly.`, 'money');
      return finalize(life, 'Investment placed.');
    }
    case 'repay_debt': {
      const amount = Math.min(life.money.cash, life.money.debt);
      if (amount <= 0) return noAction(life, 'No debt to repay — or no cash to repay it with.');
      life.money.cash -= amount; life.money.debt -= amount; addTransaction(life, 'Debt repaid', -amount);
      return finalize(life, `Repaid ${formatMoney(life, amount)} of debt.`);
    }
    case 'take_loan': {
      if (life.age < 18) return noAction(life, 'Loans start at 18.');
      life.money.cash += 10000; life.money.debt += 11000; addTransaction(life, 'Loan received', 10000);
      addTimeline(life, 'You took a 10,000 loan (11,000 to repay with interest).', 'money');
      return finalize(life, 'Loan received. Interest applies each year.');
    }
    case 'buy_house': {
      if (life.money.propertyValue > 0) return noAction(life, 'You already own property. Sell it before buying another.');
      if (life.age < 18) return noAction(life, 'Homes start at 18.');
      if (!spend(life, 20000, 'House deposit')) return noAction(life, 'A house needs a 20,000 deposit.');
      life.money.propertyValue += 120000; life.money.debt += 100000; addTransaction(life, 'Mortgage', -100000);
      addTimeline(life, 'You bought a home with a mortgage.', 'assets');
      return finalize(life, 'Homeowner — property can appreciate.');
    }
    case 'sell_house':
      if (!life.money.propertyValue) return noAction(life, 'No property to sell.');
      life.money.cash += life.money.propertyValue; addTransaction(life, 'Property sale', life.money.propertyValue);
      addTimeline(life, `You sold your property for ${formatMoney(life, life.money.propertyValue)}.`, 'assets');
      life.money.propertyValue = 0;
      return finalize(life, 'Property sold.');
    case 'buy_car': {
      if (life.age < 17) return noAction(life, 'Cars start at 17.');
      if (!spend(life, 15000, 'Car purchase')) return noAction(life, 'A car costs 15,000.');
      life.money.vehicleValue += 15000;
      addTimeline(life, 'You bought a car.', 'assets');
      return finalize(life, 'New car smell included. It depreciates yearly.');
    }
    case 'sell_car':
      if (!life.money.vehicleValue) return noAction(life, 'No vehicle to sell.');
      life.money.cash += life.money.vehicleValue; addTransaction(life, 'Vehicle sale', life.money.vehicleValue);
      addTimeline(life, `You sold your vehicle for ${formatMoney(life, life.money.vehicleValue)}.`, 'assets');
      life.money.vehicleValue = 0;
      return finalize(life, 'Vehicle sold.');
    case 'lottery': {
      if (!spend(life, 10, 'Lottery ticket')) return noAction(life, 'A ticket costs 10.');
      if (chance(0.002)) { life.money.cash += 25000; addTransaction(life, 'Lottery win', 25000); addTimeline(life, 'You won the lottery — 25,000!', 'money'); return finalize(life, 'Lottery jackpot!'); }
      return finalize(life, 'Not this time.');
    }
    case 'shoplift':
    case 'scam':
    case 'robbery': {
      const blocked = needAge(life, 12, 'Crime'); if (blocked) return noAction(life, blocked);
      const loot = actionId === 'robbery' ? ri(3000, 9000) : actionId === 'scam' ? ri(1200, 4500) : ri(150, 700);
      const caughtChance = actionId === 'robbery' ? 0.42 : actionId === 'scam' ? 0.3 : 0.22;
      const sentence = actionId === 'robbery' ? 4 : actionId === 'scam' ? 2 : 1;
      if (chance(caughtChance) || (life.legal.record > 0 && chance(0.12))) {
        life.legal.record += 1; life.legal.prisonYearsLeft += sentence;
        life.career = { title: 'Unemployed', sector: '', salary: 0, performance: 50, years: 0, retired: false };
        life.stats.happiness -= 12; life.stats.discipline -= 4;
        addTimeline(life, `Caught. You were sentenced to ${sentence} year(s) in prison. Your record now stands at ${life.legal.record}.`, 'legal');
        return finalize(life, `Caught and sentenced to ${sentence} year(s).`);
      }
      life.money.cash += loot; addTransaction(life, `${actionId} proceeds`, loot);
      life.stats.happiness += 3; life.stats.discipline -= 3;
      addTimeline(life, `You got away with ${formatMoney(life, loot)} from a ${actionId}.`, 'crime');
      return finalize(life, `You got away with ${formatMoney(life, loot)}.`);
    }
    case 'good_behavior':
      if (!inPrison) return noAction(life, 'Good behaviour matters in prison.');
      if (chance(0.4) && life.legal.prisonYearsLeft > 1) { life.legal.prisonYearsLeft -= 1; addTimeline(life, 'Good behaviour earned you a year off your sentence.', 'legal'); return finalize(life, 'A year cut from your sentence.'); }
      life.stats.discipline += 3;
      addTimeline(life, 'You kept your head down and behaved well in prison.', 'legal');
      return finalize(life, 'Good behaviour noted.');
    case 'addiction':
      if (life.healthInfo.addiction) return noAction(life, 'Addiction already affects your health. Rehab or therapy can help.');
      life.healthInfo.addiction = true; life.stats.health -= 10; life.stats.happiness -= 5;
      addTimeline(life, 'A habit has become an addiction. Recovery support is available in Health actions.', 'health');
      return finalize(life, 'An addiction has taken hold. Seek rehab or therapy.');
    default:
      return noAction(life, 'That action is not available right now.');
  }
}

export function continueGeneration(input: Life): ActionResult {
  const life = cloneLife(input);
  const child = life.relationships.find((p) => p.alive && (p.kind === 'Child' || p.kind === 'Adopted child'));
  if (!child) return { life, message: 'No child exists to continue the generation. Start a new life instead.' };
  const estate = Math.max(0, netWorth(life));
  const heirInput: CreateLifeInput = { firstName: child.name.split(' ')[0] ?? 'Heir', surname: life.surname, gender: child.name.endsWith('a') ? 'Female' : 'Male', country: life.country, city: life.city };
  const heir = createLife(heirInput);
  heir.flags.new_generation = true;
  heir.flags.ancestor = true;
  heir.familyStatus = estate >= 500000 ? 'Wealthy' : estate >= 50000 ? 'Middle-class' : 'Poor';
  heir.familyWealth = estate;
  heir.money.cash = Math.round(estate * 0.25);
  heir.money.savings = Math.round(estate * 0.15);
  heir.relationships = heir.relationships.map((p) => p.kind === 'Father' ? { ...p, name: `${life.firstName} ${life.surname} (remembered)`, age: life.age, alive: false, bond: 80 } : p);
  heir.timeline = [{ id: uid(), age: 0, text: `You continue the story of ${life.firstName} ${life.surname}, who died at ${life.age}. An estate of ${formatMoney(heir, estate)} passes to this generation.`, kind: 'generation' }, ...heir.timeline];
  addTransaction(heir, 'Family estate', heir.money.cash + heir.money.savings);
  return { life: heir, message: `${heir.firstName} ${heir.surname} begins a new generation with ${formatMoney(heir, heir.money.cash + heir.money.savings)} inherited.` };
}
