import { mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { dayKey, labelDay } from '../src/state';

async function setProfile(page, topic = 'Наука') {
  await page.getByRole('button', { name: 'Профиль', exact: true }).click();
  await page.getByLabel('Дата рождения').fill('1996-04-21');
  await page.getByText(topic, { exact: true }).last().click();
  await page.getByRole('button', { name: 'Сохранить профиль' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('calendar, history, validation, and entertainment survive a reload', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ваш день.' })).toBeVisible();
  await page.getByRole('button', { name: 'Профиль', exact: true }).click();
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  await page.getByLabel('Дата рождения').fill(dayKey(nextYear));
  await page.getByRole('button', { name: 'Сохранить профиль' }).click();
  await expect(page.getByRole('alert')).toContainText('Введите дату рождения');
  await page.getByRole('button', { name: 'Закрыть профиль' }).click();
  await setProfile(page);

  await page.getByRole('textbox', { name: 'Название привычки' }).fill('Читать 10 минут');
  await page.getByRole('button', { name: 'Добавить привычку' }).click();
  const habit = page.getByRole('checkbox', { name: 'Читать 10 минут' });
  await habit.check();
  await expect(page.getByText('1 / 1 выполнено')).toBeVisible();
  await page.getByText('История · 7 дней').click();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  await page.locator('.history').getByRole('button', { name: labelDay(yesterday), exact: true }).click();
  await expect(habit).not.toBeChecked();
  await page.getByRole('button', { name: 'К сегодня' }).click();
  await expect(habit).toBeChecked();

  await expect(page.getByRole('button', { name: 'Открыть гороскоп' })).toBeVisible();
  await page.getByRole('button', { name: 'Открыть гороскоп' }).click();
  await expect(page.locator('.leisure-copy').first()).toContainText('Телец');
  await page.getByRole('button', { name: 'Вытянуть карту' }).click();
  await expect(page.getByRole('button', { name: 'Карта сохранена' })).toBeDisabled();
  const card = await page.locator('.leisure-copy').nth(1).innerText();
  await page.getByRole('button', { name: 'Бросить кубик' }).click();
  await expect(page.locator('.dice-value')).toContainText(/Выпало: [1-6]/);
  const dice = await page.locator('.dice-value').innerText();

  await page.reload();
  await expect(habit).toBeChecked();
  await expect.poll(() => page.locator('.leisure-copy').nth(1).innerText()).toBe(card);
  await expect.poll(() => page.locator('.dice-value').innerText()).toBe(dice);
  await page.getByRole('button', { name: 'Профиль', exact: true }).click();
  await expect(page.locator('.profile-result')).toContainText(/Телец · Возраст: \d+/);
  expect(errors).toEqual([]);
});

test('profile interests reorder the feed, reactions change weights, and reset preserves interests', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('.news-card').first();
  await expect(first).toBeVisible();
  const initialTopic = await first.locator('.topic-flag').textContent();
  await first.getByRole('button', { name: 'Не интересно', exact: true }).click();
  await expect(first.locator('.topic-flag')).not.toHaveText(initialTopic);
  await page.getByRole('button', { name: 'Как устроена лента' }).click();
  await page.getByRole('button', { name: 'Сбросить адаптацию' }).click();
  await expect(first.locator('.topic-flag')).toHaveText(initialTopic);
  await page.getByRole('button', { name: 'Как устроена лента' }).click();
  const target = initialTopic === 'Наука' ? 'Технологии' : 'Наука';
  await setProfile(page, target);
  await expect(first.locator('.topic-flag')).toHaveText(target);
  await expect(first.locator('.why')).toContainText('интерес +10');
  await first.getByRole('button', { name: 'Интересно', exact: true }).click();
  await expect(first.locator('.why')).toContainText('реакции +4');
  await page.reload();
  await expect(first.locator('.why')).toContainText('реакции +4');
  await page.getByRole('button', { name: 'Как устроена лента' }).click();
  await expect(page.locator('.adaptation dd').filter({ hasText: '+4' })).toBeVisible();
  await page.getByRole('button', { name: 'Сбросить адаптацию' }).click();
  await expect(first.locator('.why')).toContainText('реакции 0');
  await expect(first.locator('.why')).toContainText('интерес +10');
});

test('layout fits a phone and provides a recoverable news error', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/news', route => route.abort());
  await page.goto('/');
  await expect(page.getByText('Не удалось обновить подборку.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.unroute('**/api/news');
  await page.getByRole('button', { name: 'Повторить загрузку' }).click();
  await expect(page.locator('.news-card').first()).toBeVisible();
});

test('capture submission screenshots', async ({ page }) => {
  test.skip(process.env.SCREENSHOTS !== '1', 'Run with SCREENSHOTS=1 to refresh submission screenshots.');
  const output = new URL('../../docs/screenshots/', import.meta.url);
  await mkdir(output, { recursive: true });
  const save = name => page.screenshot({ path: new URL(name, output).pathname, animations: 'disabled' });
  const saveSection = (section, name) => page.locator(section).screenshot({
    path: new URL(name, output).pathname, animations: 'disabled',
    style: '.site-header { position: static; }',
  });
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto('/');
  await setProfile(page);
  for (const label of ['Читать 10 минут', 'Прогуляться', 'Записать планы на завтра']) {
    await page.getByRole('textbox', { name: 'Название привычки' }).fill(label);
    await page.getByRole('button', { name: 'Добавить привычку' }).click();
  }
  await page.getByRole('checkbox', { name: 'Читать 10 минут' }).check();
  await expect(page.locator('.quote blockquote')).toBeVisible();
  await expect(page.locator('.news-card').first()).toBeVisible();
  await save('01-dashboard.png');
  await page.getByRole('button', { name: 'Профиль', exact: true }).click();
  await save('02-profile.png');
  await page.getByRole('button', { name: 'Закрыть профиль' }).click();
  await page.locator('.news-card').first().getByRole('button', { name: 'Интересно', exact: true }).click();
  await page.getByRole('button', { name: 'Как устроена лента' }).click();
  await expect(page.locator('.adaptation dd').filter({ hasText: '+4' })).toBeVisible();
  await saveSection('#news', '03-news.png');
  await page.getByRole('button', { name: 'Открыть гороскоп' }).click();
  await page.getByRole('button', { name: 'Вытянуть карту' }).click();
  await page.getByRole('button', { name: 'Бросить кубик' }).click();
  await expect(page.locator('.dice-value')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Карта сохранена' })).toBeVisible();
  await saveSection('#leisure', '04-entertainment.png');
  await page.setViewportSize({ width: 390, height: 900 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await save('05-mobile.png');
});
