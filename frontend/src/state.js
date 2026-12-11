export const TOPICS = {
  tech: 'Технологии', science: 'Наука', business: 'Бизнес',
  sport: 'Спорт', society: 'Общество',
};

export const STORAGE_KEY = 'dayline:v1';
export const emptyState = () => ({
  birthday: '', interests: [], selectedDay: '', habits: [], checks: {}, reactions: {}, cards: {}, dice: {},
});

export function readState() {
  try {
    return { ...emptyState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return emptyState();
  }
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
  const response = await fetch(`/api/${endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Сервис временно недоступен. Попробуйте ещё раз.');
  }
  return response.json();
}
