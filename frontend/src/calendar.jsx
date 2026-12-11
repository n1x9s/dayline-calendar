import { useState } from 'react';
import { Icon, SectionLabel } from './ui';
import { dayKey, dayText, fullDay, labelDay } from './state';

const weekdays = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];

export function Calendar({ shown, setShown, selected, select, today, checks }) {
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const first = new Date(year, month, 1, 12);
  const leading = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const count = Math.ceil((leading + days) / 7) * 7;
  const go = delta => setShown(new Date(year, month + delta, 1, 12));
  const monthLabel = dayText(first, { month: 'long', year: 'numeric' }).replace(/\sг\.$/u, '');

  return <section className="panel calendar-panel" id="calendar">
    <div className="panel-title"><div><SectionLabel number="01">ПЛАНИРОВАНИЕ</SectionLabel><h2>Календарь</h2></div><div className="module-icon"><Icon name="calendar" /></div></div>
    <div className="calendar-toolbar">
      <strong aria-live="polite">{monthLabel}</strong>
      <div className="icon-group">
        <button className="icon-button" disabled={year === 1900 && month === 0} onClick={() => go(-1)} aria-label="Предыдущий месяц"><Icon name="left" /></button>
        <button className="icon-button" disabled={year === 9999 && month === 11} onClick={() => go(1)} aria-label="Следующий месяц"><Icon name="right" /></button>
      </div>
    </div>
    <div className="calendar-grid">
      {weekdays.map(label => <span className="weekday" key={label}>{label}</span>)}
      {Array.from({ length: count }, (_, index) => {
        const date = new Date(year, month, index - leading + 1, 12);
        const key = dayKey(date);
        if (date.getMonth() !== month) return <span className="outside-day" aria-hidden="true" key={key}>{date.getDate()}</span>;
        const done = (checks[key] || []).length;
        const accessibleName = `${fullDay(date)}${done ? `, отмечено: ${done}` : ''}`;
        return <button type="button" className={`calendar-day${key === today ? ' is-today' : ''}${done ? ' has-check' : ''}`}
          key={key} aria-label={accessibleName} aria-current={key === today ? 'date' : undefined}
          aria-pressed={key === selected} onClick={() => select(key)}>{date.getDate()}</button>;
      })}
    </div>
    <div className="calendar-bottom"><span><i /> Есть отметки</span><button className="quiet" onClick={() => select(today)}>К сегодня <Icon name="arrow" /></button></div>
  </section>;
}

export function Habits({ habits, checks, selected, selectedDate, create, toggle, select }) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const done = checks[selected] || [];

  function submit(event) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return setError('Введите название привычки.');
    if (habits.some(habit => habit.title.toLocaleLowerCase('ru') === name.toLocaleLowerCase('ru'))) {
      return setError('Такая привычка уже есть.');
    }
    create(name);
    setTitle('');
    setError('');
  }

  return <section className="panel habits-panel" id="habits">
    <div className="panel-title"><div><SectionLabel number="02">ТРЕКЕР</SectionLabel><h2>Привычки</h2></div><div className="module-icon"><Icon name="list" /></div></div>
    <div className="habit-summary"><span>{labelDay(selectedDate)}</span><strong aria-live="polite">{done.length} / {habits.length} выполнено</strong></div>
    <progress max={Math.max(habits.length, 1)} value={done.length} aria-label="Выполнено привычек" />
    {habits.length ? <ul className="habit-list">{habits.map(habit => <li key={habit.id}>
      <label><input type="checkbox" checked={done.includes(habit.id)} onChange={() => toggle(habit.id)} />
        <span className="checkmark"><Icon name="check" /></span><span>{habit.title}</span>
      </label>
    </li>)}</ul> : <div className="empty-habits"><strong>Ваши привычки появятся здесь</strong><span>Добавьте первое небольшое дело.</span></div>}
    <form className="habit-form" onSubmit={submit}>
      <input maxLength={70} value={title} onChange={event => { setTitle(event.target.value); setError(''); }}
        placeholder="Например, читать 10 минут" aria-label="Название привычки" aria-invalid={Boolean(error)} />
      <button className="add-habit" type="submit" aria-label="Добавить привычку"><Icon name="plus" /></button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    <details className="history">
      <summary>История · 7 дней <Icon name="down" /></summary>
      <ul>{Array.from({ length: 7 }, (_, index) => {
        const date = new Date(selectedDate);
        date.setDate(date.getDate() - index);
        const key = dayKey(date);
        if (date.getFullYear() < 1900) return null;
        return <li key={key}><button className="quiet" onClick={() => select(key)}>{labelDay(date)}</button><span>{(checks[key] || []).length} отмечено</span></li>;
      })}</ul>
    </details>
  </section>;
}
