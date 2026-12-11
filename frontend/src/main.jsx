import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GlassButton } from './components/liquid-glass/glass-button';
import { GlassCard } from './components/liquid-glass/glass-card';
import { Brand, HeroArt, Icon, SectionLabel } from './ui';
import { Calendar, Habits } from './calendar';
import { News } from './news';
import { api, dayKey, dayText, labelDay, parseDay, readState, STORAGE_KEY, TOPICS } from './state';
import './styles.css';

function Profile({ state, today, info, save, close }) {
  const dialog = useRef(null);
  const birthdayField = useRef(null);
  const [birthday, setBirthday] = useState(state.birthday);
  const [interests, setInterests] = useState(state.interests);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!birthdayField.current.validity.valid) {
      setError('Введите дату рождения с 1900 года по сегодняшний день.');
      birthdayField.current.focus();
      return;
    }
    setPending(true);
    setError('');
    try {
      await save(birthday, interests);
      dialog.current.close();
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return <dialog className="profile-dialog" ref={dialog} onClose={close} aria-labelledby="profile-title" onCancel={event => {
    if (pending) event.preventDefault();
  }}>
    <div className="panel-title"><div><SectionLabel>Настройки</SectionLabel><h2 id="profile-title">Мой профиль</h2></div>
      <button type="button" disabled={pending} className="icon-button" aria-label="Закрыть профиль" onClick={() => dialog.current.close()}><Icon name="close" /></button></div>
    <form noValidate onSubmit={submit}>
      <label className="birthday-label">Дата рождения <input autoFocus ref={birthdayField} type="date" min="1900-01-01" max={today} disabled={pending}
        value={birthday} onChange={event => { setBirthday(event.target.value); setError(''); }} aria-describedby="birthday-note" /></label>
      <p className="small-note" id="birthday-note">Нужна для расчёта возраста и знака. Можно оставить поле пустым.</p>
      {info?.sign && birthday === state.birthday && <p className="profile-result">{info.glyph}{'\uFE0E'} {info.sign} · Возраст: {info.age}</p>}
      <fieldset disabled={pending}><legend>Ваши интересы</legend><p className="small-note">Выбранные темы будут выше в новостной ленте.</p>
        <div className="interest-picker">{Object.entries(TOPICS).map(([id, label]) => <label key={id}>
          <input type="checkbox" checked={interests.includes(id)} onChange={event => {
            setInterests(event.target.checked ? [...interests, id] : interests.filter(topic => topic !== id));
          }} /><span>{label}</span>
        </label>)}</div>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="outline-button" disabled={pending} onClick={() => dialog.current.close()}>Отмена</button>
        <button type="submit" className="solid-button" disabled={pending}>{pending ? 'Сохраняем…' : 'Сохранить профиль'}</button>
      </div>
    </form>
  </dialog>;
}

function Entertainment({ date, info, selected, card, dice, draw, pending, error, openProfile, hasBirthday, dayStatus, retryDay }) {
  const [revealedDay, setRevealedDay] = useState('');
  const horoscopeOpen = revealedDay === selected && Boolean(info?.horoscope);
  const horoscopeLoading = hasBirthday && dayStatus === 'loading';
  let horoscopeLabel = 'Указать дату рождения';
  let horoscopeAction = openProfile;
  if (hasBirthday) {
    if (horoscopeLoading) {
      horoscopeLabel = 'Загружаем гороскоп…';
    } else if (dayStatus === 'error') {
      horoscopeLabel = 'Повторить загрузку гороскопа';
      horoscopeAction = retryDay;
    } else {
      horoscopeLabel = horoscopeOpen ? 'Скрыть гороскоп' : 'Открыть гороскоп';
      horoscopeAction = () => setRevealedDay(horoscopeOpen ? '' : selected);
    }
  }
  return <section className="entertainment" id="leisure">
    <div className="section-title"><h2>Развлечения<span>.</span></h2><span className="section-note">{labelDay(date)} · для развлечения</span></div>
    <div className="leisure-grid">
      <article className="panel leisure-card">
        <div className="module-icon"><Icon name="moon" /></div>
        <h3>Гороскоп</h3>
        <div className="leisure-copy" aria-live="polite">
          {horoscopeOpen ? <><strong>{info.glyph}{'\uFE0E'} {info.sign}</strong><p>{info.horoscope}</p></> :
            <p>Текст на выбранный день для вашего знака зодиака.</p>}
        </div>
        <button className="outline-button" disabled={horoscopeLoading} onClick={horoscopeAction}>{horoscopeLabel} <Icon name="arrow" /></button>
      </article>
      <article className="panel leisure-card">
        <div className="module-icon"><Icon name="sparkle" /></div>
        <h3>Таро</h3>
        <div className="leisure-copy" aria-live="polite">
          {card ? <><strong>{card.mark} {card.name}</strong><p>{card.text}</p></> : <p>Вытяните карту. Для этой даты сохранится первая.</p>}
        </div>
        <button className="outline-button" disabled={Boolean(card || pending.tarot)} onClick={() => draw('tarot')}>{card ? 'Карта сохранена' : pending.tarot ? 'Вытягиваем…' : 'Вытянуть карту'} <Icon name={card ? 'check' : 'arrow'} /></button>
      </article>
      <article className="panel leisure-card">
        <div className="module-icon"><Icon name="dice" /></div>
        <h3>Кубик</h3>
        <div className="leisure-copy" aria-live="polite">
          {dice ? <><strong className="dice-value"><span aria-hidden="true">{'⚀⚁⚂⚃⚄⚅'[dice - 1]}</span> Выпало: {dice}</strong><p>Можно бросать снова. Сохраняется последний бросок.</p></> : <p>Шесть граней. Бросайте сколько угодно раз.</p>}
        </div>
        <button className="outline-button" disabled={pending.dice} onClick={() => draw('dice')}>{pending.dice ? 'Бросаем…' : dice ? 'Бросить ещё раз' : 'Бросить кубик'} <Icon name="arrow" /></button>
      </article>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}

const dayRequestId = (today, day, birthday, retry) => `${today}/${day}/${birthday}/${retry}`;

function App() {
  const [state, setState] = useState(readState);
  const stored = useRef(state);
  const [storageError, setStorageError] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [today, setToday] = useState(() => dayKey(new Date()));
  const selected = state.selectedDay || today;
  const date = parseDay(selected);
  const [browsingMonth, setBrowsingMonth] = useState(null);
  const [dayResult, setDayResult] = useState(null);
  const [dayRetry, setDayRetry] = useState(0);
  const [pending, setPending] = useState({});
  const [drawErrors, setDrawErrors] = useState({});
  const locks = useRef(new Set());
  const requestId = dayRequestId(today, selected, state.birthday, dayRetry);
  const currentDay = dayResult?.id === requestId ? dayResult : null;
  const activeInfo = currentDay?.info ?? null;
  const dayStatus = activeInfo ? 'ready' : currentDay ? 'error' : 'loading';

  useEffect(() => {
    function sync(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const next = readState();
      if (next.selectedDay !== stored.current.selectedDay) setBrowsingMonth(null);
      stored.current = next;
      setState(next);
    }
    const timer = window.setInterval(() => setToday(dayKey(new Date())), 30_000);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    api('day', { today, day: selected, birthday: state.birthday }, request.signal).then(info => {
      if (!request.signal.aborted) setDayResult({ id: requestId, info });
    }).catch(() => {
      if (!request.signal.aborted) setDayResult({ id: requestId, info: null });
    });
    return () => request.abort();
  }, [today, selected, state.birthday, requestId]);

  function update(transform) {
    const next = transform(stored.current);
    stored.current = next;
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function select(key) {
    update(current => ({ ...current, selectedDay: key === today ? '' : key }));
    setBrowsingMonth(null);
  }

  function createHabit(title) {
    const id = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
    update(current => ({ ...current, habits: [...current.habits, { id, title }] }));
  }

  function toggleHabit(id) {
    update(current => {
      const list = current.checks[selected] || [];
      const checks = { ...current.checks, [selected]: list.includes(id) ? list.filter(value => value !== id) : [...list, id] };
      if (!checks[selected].length) delete checks[selected];
      return { ...current, checks };
    });
  }

  async function draw(kind) {
    const key = `${kind}:${selected}`;
    if (locks.current.has(key)) return;
    locks.current.add(key);
    setPending(current => ({ ...current, [key]: true }));
    setDrawErrors(current => current[selected] ? { ...current, [selected]: '' } : current);
    try {
      const result = await api('draw', { kind });
      update(current => kind === 'tarot' ?
        { ...current, cards: { ...current.cards, [selected]: current.cards[selected] || result } } :
        { ...current, dice: { ...current.dice, [selected]: result.value } });
    } catch {
      setDrawErrors(current => ({ ...current, [selected]: 'Не удалось получить результат. Попробуйте ещё раз.' }));
    } finally {
      locks.current.delete(key);
      setPending(current => {
        const remaining = { ...current };
        delete remaining[key];
        return remaining;
      });
    }
  }

  async function saveProfile(birthday, interests) {
    const info = await api('day', { birthday, today, day: selected });
    update(current => ({ ...current, birthday, interests }));
    setDayResult({ id: dayRequestId(today, selected, birthday, dayRetry), info });
  }

  const openProfile = () => setProfileOpen(true);
  const retryDay = () => setDayRetry(retry => retry + 1);
  return <>
    <header className="site-header"><div className="shell header-inner">
      <Brand />
      <nav className="site-nav" aria-label="Разделы"><a href="#calendar">Календарь</a><a href="#habits">Привычки</a><a href="#news">Новости</a><a href="#leisure">Досуг</a></nav>
      <GlassButton type="button" tint={0.4} className="profile-trigger" icon={<Icon name="user" />} iconPosition="start" onClick={openProfile}>Профиль</GlassButton>
    </div></header>
    <main className="shell">
      {storageError && <p className="feed-notice" role="alert">Браузер не сохраняет изменения. Сейчас данные доступны до закрытия страницы.</p>}
      <section className="hero">
        <HeroArt />
        <div className="hero-copy">
          <div className="hero-kicker">Личный кабинет</div>
          <h1>Ваш день<span>.</span></h1>
          <p>Календарь, привычки и новости по вашим интересам.</p>
          <GlassButton asChild size="lg" material="tinted" className="bg-[#0066df] text-white hero-button" icon={<Icon name="down" />}><a href="#calendar">Открыть день</a></GlassButton>
        </div>
        <GlassCard tint={0.62} blur={7} className="hero-date rounded-[26px]">
          <span className="hero-date-label"><Icon name="calendar" /> {selected === today ? 'Сегодня' : 'Выбранный день'}</span>
          <strong>{labelDay(date)}</strong>
          <span className="hero-weekday">{dayText(date, { weekday: 'long' })} · {date.getFullYear()}</span>
          {activeInfo?.sign && <span className="hero-sign">{activeInfo.glyph}{'\uFE0E'} {activeInfo.sign} · Возраст: {activeInfo.age}</span>}
        </GlassCard>
      </section>

      <div className="section-divider"><h2>Мой день</h2><time dateTime={selected}>{labelDay(date)}</time></div>
      <div className="dashboard-grid">
        <Calendar shown={browsingMonth ?? date} setShown={setBrowsingMonth} selected={selected} select={select} today={today} checks={state.checks} />
        <Habits habits={state.habits} checks={state.checks} selected={selected} selectedDate={date} toggle={toggleHabit} select={select} create={createHabit} />
        <section className="panel focus-panel">
          <div className="panel-title"><div><SectionLabel>Фокус дня</SectionLabel><h2>Установка</h2></div><div className="module-icon"><Icon name="sparkle" /></div></div>
          <div className="quote" aria-live="polite"><span aria-hidden="true">“</span>
            {activeInfo ? <blockquote>{activeInfo.affirmation}</blockquote> :
              dayStatus === 'error' ? <><p>Не удалось загрузить текст дня.</p><button className="quiet" onClick={retryDay}>Повторить <Icon name="refresh" /></button></> :
                <p>Загружаем текст дня…</p>}
          </div>
          <div className="focus-foot"><span>Для настроения</span><a className="quiet" href="#leisure">К развлечениям <Icon name="diagonal" /></a></div>
        </section>
      </div>
      <News interests={state.interests} reactions={state.reactions} openProfile={openProfile}
        reactTo={(item, value) => update(current => {
          const reactions = { ...current.reactions };
          if (reactions[item.id]?.value === value) delete reactions[item.id];
          else reactions[item.id] = { topic: item.topic, value };
          return { ...current, reactions };
        })}
        reset={() => update(current => ({ ...current, reactions: {} }))} />
      <Entertainment date={date} info={activeInfo} selected={selected} card={state.cards[selected]} dice={state.dice[selected]} draw={draw}
        pending={{ tarot: pending[`tarot:${selected}`], dice: pending[`dice:${selected}`] }} error={drawErrors[selected]}
        openProfile={openProfile} hasBirthday={Boolean(state.birthday)} dayStatus={dayStatus} retryDay={retryDay} />
      <footer className="site-footer"><Brand /><p>Данные кабинета хранятся в этом браузере.</p><a className="quiet" href="#home">Наверх ↑</a></footer>
    </main>
    {profileOpen && <Profile state={state} today={today} info={activeInfo} close={() => setProfileOpen(false)}
      save={saveProfile} />}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
