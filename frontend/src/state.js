export const TOPICS = {
  tech: 'Технологии', science: 'Наука', business: 'Бизнес',
  sport: 'Спорт', society: 'Общество',
};

export const STORAGE_KEY = 'dayline:v1';
export const emptyState = () => ({
  birthday: '', interests: [], selectedDay: '', habits: [], checks: {}, reactions: {}, cards: {}, dice: {},
});

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const entries = value => isRecord(value) ? Object.entries(value) : [];
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value >= '1900-01-01' && dayKey(parseDay(value)) === value;

export function readState() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
  if (!isRecord(saved)) return emptyState();

  const today = dayKey(new Date());
  const habits = Array.isArray(saved.habits) ? saved.habits.filter(habit =>
    typeof habit?.id === 'string' && typeof habit.title === 'string') : [];
  const habitIDs = new Set(habits.map(habit => habit.id));
  const checks = entries(saved.checks).filter(([day, ids]) => isDay(day) && Array.isArray(ids));

  return {
    birthday: isDay(saved.birthday) && saved.birthday <= today ? saved.birthday : '',
    interests: Array.isArray(saved.interests) ? saved.interests.filter(topic =>
      typeof topic === 'string' && Object.hasOwn(TOPICS, topic)) : [],
    selectedDay: isDay(saved.selectedDay) && saved.selectedDay !== today ? saved.selectedDay : '',
    habits,
    checks: Object.fromEntries(checks.map(([day, ids]) => [day, [...new Set(ids.filter(id => habitIDs.has(id)))]])),
    reactions: Object.fromEntries(entries(saved.reactions).filter(([, vote]) =>
      typeof vote?.topic === 'string' && Object.hasOwn(TOPICS, vote.topic) && (vote.value === 1 || vote.value === -1))),
    cards: Object.fromEntries(entries(saved.cards).filter(([day, card]) => isDay(day) &&
      typeof card?.name === 'string' && typeof card.mark === 'string' && typeof card.text === 'string')),
    dice: Object.fromEntries(entries(saved.dice).filter(([day, value]) =>
      isDay(day) && Number.isInteger(value) && value >= 1 && value <= 6)),
  };
}

const pad = number => String(number).padStart(2, '0');
export function dayKey(date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDay(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export const dayText = (date, options) => date.toLocaleDateString('ru-RU', options);
export const labelDay = date => dayText(date, { day: 'numeric', month: 'long' });
export const fullDay = date => dayText(date, { day: 'numeric', month: 'long', year: 'numeric' });
export const signed = value => value > 0 ? `+${value}` : String(value);

export async function api(endpoint, payload, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(cancel, 20_000);
  const unavailable = 'Сервис временно недоступен. Попробуйте ещё раз.';
  signal?.addEventListener('abort', cancel);
  if (signal?.aborted) cancel();

  let response;
  let body;
  try {
    response = await fetch(`/api/${endpoint}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    body = await response.json();
  } catch {
    throw new Error(unavailable);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
  }
  if (!response.ok) {
    throw new Error(body?.error || unavailable);
  }
  return body;
}
