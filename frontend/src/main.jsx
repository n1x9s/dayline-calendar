import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GlassButton } from './components/liquid-glass/glass-button';
import { GlassCard } from './components/liquid-glass/glass-card';
import { Brand, Icon, OrbitArt, SectionLabel } from './ui';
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
      const verified = await api('day', { birthday, today, day: state.selectedDay || today });
      save(birthday, interests, verified);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return <dialog className="profile-dialog" ref={dialog} onClose={close} aria-labelledby="profile-title" onCancel={event => {
    if (pending) event.preventDefault();
  }}>
    <div className="panel-title"><div><SectionLabel number="00">НАСТРОЙКИ</SectionLabel><h2 id="profile-title">Мой профиль</h2></div>
      <button type="button" disabled={pending} className="icon-button" aria-label="Закрыть профиль" onClick={() => dialog.current.close()}><Icon name="close" /></button></div>
    <form noValidate onSubmit={submit}>
      <label className="birthday-label">Дата рождения <input autoFocus ref={birthdayField} type="date" min="1900-01-01" max={today}
        value={birthday} onChange={event => { setBirthday(event.target.value); setError(''); }} aria-describedby="birthday-note" /></label>
      <p className="small-note" id="birthday-note">Нужна для расчёта возраста и знака. Можно оставить поле пустым.</p>
      {info?.sign && birthday === state.birthday && <p className="profile-result">{info.glyph} {info.sign} · Возраст: {info.age}</p>}
      <fieldset><legend>Ваши интересы</legend><p className="small-note">Выбранные темы будут выше в новостной ленте.</p>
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

function Entertainment({ date, info, selected, card, dice, draw, pending, error, openProfile }) {
  const [revealedDay, setRevealedDay] = useState('');
  const horoscopeOpen = revealedDay === selected && Boolean(info?.horoscope);
  return <section className="entertainment" id="leisure">
    <div className="section-title"><div><SectionLabel number="05">НЕБОЛЬШАЯ ПАУЗА</SectionLabel><h2>Развлечения<span>.</span></h2></div><span className="section-note">{labelDay(date)} · для развлечения</span></div>
    <div className="leisure-grid">
      <article className="panel leisure-card">
        <div className="leisure-top"><div className="module-icon"><Icon name="moon" /></div><span>01 / АСТРОЛОГИЯ</span></div>
        <h3>Гороскоп</h3>
        <div className="leisure-copy" aria-live="polite">
          {horoscopeOpen ? <><strong>{info.glyph} {info.sign}</strong><p>{info.horoscope}</p></> :
            <p>Текст на выбранный день для вашего знака зодиака.</p>}
        </div>
        <button className="outline-button" onClick={() => {
          if (!info?.sign) openProfile();
          else setRevealedDay(horoscopeOpen ? '' : selected);
        }}>{info?.sign ? horoscopeOpen ? 'Скрыть гороскоп' : 'Открыть гороскоп' : 'Указать дату рождения'} <Icon name="arrow" /></button>
      </article>
      <article className="panel leisure-card">
        <div className="leisure-top"><div className="module-icon"><Icon name="sparkle" /></div><span>02 / КАРТА ДНЯ</span></div>
        <h3>Таро</h3>
        <div className="leisure-copy" aria-live="polite">
          {card ? <><strong>{card.mark} {card.name}</strong><p>{card.text}</p></> : <p>Вытяните карту. Для этой даты сохранится первая.</p>}
        </div>
        <button className="outline-button" disabled={Boolean(card || pending.tarot)} onClick={() => draw('tarot')}>{card ? 'Карта сохранена' : pending.tarot ? 'Вытягиваем…' : 'Вытянуть карту'} <Icon name={card ? 'check' : 'arrow'} /></button>
      </article>
      <article className="panel leisure-card">
        <div className="leisure-top"><div className="module-icon"><Icon name="dice" /></div><span>03 / СЛУЧАЙНОСТЬ</span></div>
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

function App() {
  const [state, setState] = useState(readState);
  const stored = useRef(state);
  const [storageError, setStorageError] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [today, setToday] = useState(() => dayKey(new Date()));
  const selected = state.selectedDay || today;
  const date = parseDay(selected);
  const [shown, setShown] = useState(() => parseDay(selected));
  const [info, setInfo] = useState(null);
  const [dayStatus, setDayStatus] = useState('loading');
  const [dayRetry, setDayRetry] = useState(0);
  const [pending, setPending] = useState({});
  const [drawError, setDrawError] = useState('');
  const locks = useRef(new Set());

  useEffect(() => {
    function sync(event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const next = readState();
      stored.current = next;
      setState(next);
      setShown(parseDay(next.selectedDay || dayKey(new Date())));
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
    setDayStatus('loading');
    api('day', { today, day: selected, birthday: state.birthday }, request.signal).then(result => {
      if (request.signal.aborted) return;
      setInfo(result);
      setDayStatus('ready');
    }).catch(() => {
      if (request.signal.aborted) return;
      setInfo(null);
      setDayStatus('error');
    });
    return () => request.abort();
  }, [today, selected, state.birthday, dayRetry]);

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
    update(current => ({ ...current, selectedDay: key }));
    setShown(parseDay(key));
    setDrawError('');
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
    setDrawError('');
    try {
      const result = await api('draw', { kind });
      update(current => kind === 'tarot' ?
        { ...current, cards: { ...current.cards, [selected]: current.cards[selected] || result } } :
        { ...current, dice: { ...current.dice, [selected]: result.value } });
    } catch {
      setDrawError('Не удалось получить результат. Попробуйте ещё раз.');
    } finally {
      locks.current.delete(key);
      setPending(current => {
        const remaining = { ...current };
        delete remaining[key];
        return remaining;
      });
    }
  }

  const openProfile = () => setProfileOpen(true);
  const activeInfo = dayStatus === 'ready' ? info : null;
  return <>
    <header className="site-header" id="home"><div className="shell header-inner">
      <Brand />
      <nav className="site-nav" aria-label="Разделы"><a href="#calendar">Календарь</a><a href="#habits">Привычки</a><a href="#news">Новости</a><a href="#leisure">Досуг</a></nav>
      <GlassButton type="button" material="tinted" className="bg-[#2d3223] text-[#ecf3dc] profile-trigger" icon={<Icon name="user" />} iconPosition="start" onClick={openProfile}>Профиль</GlassButton>
    </div></header>
    <main className="shell">
      {storageError && <p className="feed-notice" role="alert">Браузер не сохраняет изменения. Сейчас данные доступны до закрытия страницы.</p>}
      <section className="hero">
        <div className="hero-field" /><OrbitArt />
        <div className="hero-copy">
          <div className="hero-kicker"><span /> ЛИЧНЫЙ КАБИНЕТ</div>
          <h1>Ваш день<span>.</span></h1>
          <p>Привычки, планы и новости по вашим интересам. Всё в одном месте.</p>
          <GlassButton asChild size="lg" material="tinted" className="bg-[#dbfc75] text-[#17200e] hero-button" icon={<Icon name="down" />}><a href="#calendar">Открыть день</a></GlassButton>
        </div>
        <GlassCard tint={0.45} blur={3} className="hero-date rounded-[21px]">
          <span className="hero-date-label"><Icon name="calendar" /> {selected === today ? 'СЕГОДНЯ' : 'ВЫБРАННЫЙ ДЕНЬ'}</span>
          <strong>{labelDay(date)}</strong>
          <span className="hero-weekday">{dayText(date, { weekday: 'long' })} · {date.getFullYear()}</span>
          {activeInfo?.sign && <span className="hero-sign">{activeInfo.glyph}{'\uFE0E'} {activeInfo.sign} · Возраст: {activeInfo.age}</span>}
        </GlassCard>
        <span className="hero-coordinates" aria-hidden="true">DAY INDEX / {selected.split('-').reverse().join('.')}</span>
      </section>

      <div className="section-divider"><span>01 — 03 / МОЙ ДЕНЬ</span><i /><span>{labelDay(date)}</span></div>
      <div className="dashboard-grid">
        <Calendar shown={shown} setShown={setShown} selected={selected} select={select} today={today} checks={state.checks} />
        <Habits habits={state.habits} checks={state.checks} selected={selected} selectedDate={date} toggle={toggleHabit} select={select}
          create={title => update(current => ({ ...current, habits: [...current.habits, { id: crypto.randomUUID(), title }] }))} />
        <section className="panel focus-panel">
          <div className="panel-title"><div><SectionLabel number="03">ФОКУС ДНЯ</SectionLabel><h2>Установка</h2></div><div className="module-icon"><Icon name="sparkle" /></div></div>
          <div className="quote" aria-live="polite"><span aria-hidden="true">“</span>
            {dayStatus === 'ready' ? <blockquote>{info.affirmation}</blockquote> :
              dayStatus === 'error' ? <><p>Не удалось загрузить текст дня.</p><button className="quiet" onClick={() => setDayRetry(dayRetry + 1)}>Повторить <Icon name="refresh" /></button></> :
                <p>Загружаем текст дня…</p>}
          </div>
          <div className="focus-foot"><span>ДЛЯ НАСТРОЕНИЯ</span><a className="quiet" href="#leisure">К развлечениям <Icon name="diagonal" /></a></div>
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
        pending={{ tarot: pending[`tarot:${selected}`], dice: pending[`dice:${selected}`] }} error={drawError} openProfile={openProfile} />
      <footer className="site-footer"><Brand /><p>Данные кабинета хранятся в этом браузере.</p><a className="quiet" href="#home">Наверх ↑</a></footer>
    </main>
    {profileOpen && <Profile state={state} today={today} info={activeInfo} close={() => setProfileOpen(false)}
      save={(birthday, interests, verified) => {
        update(current => ({ ...current, birthday, interests }));
        setInfo(verified);
        setDayStatus('ready');
        setProfileOpen(false);
      }} />}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
