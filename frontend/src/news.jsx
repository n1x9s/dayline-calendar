import { useEffect, useState } from 'react';
import { Icon, SectionLabel } from './ui';
import { api, dayText, signed, TOPICS } from './state';

const pageSize = 6;

export function News({ interests, reactions, reactTo, reset, openProfile }) {
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);
  const [limit, setLimit] = useState(pageSize);
  const [message, setMessage] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    setStatus('loading');
    api('news', { interests, reactions }, request.signal).then(result => {
      if (request.signal.aborted) return;
      setResult(result);
      setStatus('ready');
    }).catch(() => {
      if (!request.signal.aborted) setStatus('error');
    });
    return () => request.abort();
  }, [interests, reactions, retry]);

  const items = result?.articles ?? [];
  const weights = result?.weights ?? {};
  const voteCount = Object.keys(reactions).length;
  const unavailable = result?.unavailable ?? [];
  const allUnavailable = unavailable.length === Object.keys(TOPICS).length;
  const cached = !result?.offline && items.some(item => item.archived);
  let feedLabel = 'Ленты RSS';
  if (status === 'loading') feedLabel = 'Загрузка RSS';
  else if (status === 'error') feedLabel = 'Ошибка связи';
  else if (result?.offline) feedLabel = 'Архив RSS';
  else if (allUnavailable) feedLabel = cached ? 'Кеш RSS' : 'Источники недоступны';

  function feedback(item, value) {
    const cancelled = reactions[item.id]?.value === value;
    reactTo(item, value);
    setMessage(cancelled ? `Реакция снята · ${TOPICS[item.topic]}` :
      `${value === 1 ? 'Интересно' : 'Не интересно'} · ${TOPICS[item.topic]}`);
  }

  return <section className="news-section" id="news">
    <div className="section-title">
      <div><SectionLabel>Подборка для вас</SectionLabel><h2>Новости<span>.</span></h2></div>
      <button className="outline-button" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><Icon name="sliders" /> Как устроена лента</button>
    </div>
    <div className="news-meta">
      <div className="topic-list" aria-label="Ваши интересы">
        {Object.keys(TOPICS).map(topic => <span className={interests.includes(topic) ? 'topic chosen' : 'topic'} key={topic}>{TOPICS[topic]}</span>)}
        <button type="button" className="quiet" onClick={openProfile}>Изменить интересы <Icon name="diagonal" /></button>
      </div>
      <div className={`feed-status${result?.offline || unavailable.length || status === 'error' ? ' archived' : ''}`} role="status">
        <i />{feedLabel}
      </div>
    </div>
    {expanded && <aside className="adaptation panel">
      <div><h3>Что влияет на порядок</h3><p>Свежесть даёт до 6 баллов, интерес из профиля — +10. Каждая отметка меняет вес всей темы на +4 или −4; итоговый вес ограничен диапазоном от −12 до +12.</p></div>
      <dl>{Object.entries(TOPICS).map(([id, name]) =>
        <div key={id}><dt>{name}{interests.includes(id) ? ' · интерес' : ''}</dt><dd>{result ? signed(weights[id] || 0) : '—'}</dd></div>)}</dl>
      <div className="adaptation-actions"><span>Реакций сохранено: {voteCount}</span><button className="outline-button" disabled={!voteCount} onClick={() => { reset(); setMessage('Адаптация сброшена. Интересы сохранены.'); }}><Icon name="refresh" /> Сбросить адаптацию</button></div>
    </aside>}
    {result?.offline && <div className="feed-notice">Офлайн-режим. Снимок реальных RSS от {dayText(new Date(result.capturedAt), { day: 'numeric', month: 'long', year: 'numeric' })}. Публикации помечены как архивные.</div>}
    {!result?.offline && unavailable.length > 0 && <div className="feed-notice" role="status">
      Недоступны источники по темам: {unavailable.map(topic => TOPICS[topic]).join(', ')}.
      {cached && ' Ранее загруженные публикации помечены «Из кеша».'} Повторите примерно через 20 секунд.
    </div>}
    {status === 'error' && <div className="feed-notice" role="alert">Не удалось обновить подборку. {items.length > 0 && 'Ниже — результат предыдущего запроса.'}</div>}
    {(status === 'error' || unavailable.length > 0) && <button className="quiet retry" disabled={status === 'loading'} onClick={() => setRetry(count => count + 1)}><Icon name="refresh" /> Повторить загрузку</button>}
    <div className="feedback-message" role="status">{message}</div>
    {status === 'loading' && !items.length && <div className="news-grid" aria-label="Загружаем публикации">{[1, 2, 3].map(key => <div key={key} className="panel skeleton" />)}</div>}
    {status === 'ready' && !items.length && unavailable.length === 0 && <p className="feed-notice">В источниках сейчас нет публикаций.</p>}
    <div className="news-grid" aria-busy={status === 'loading'}>
      {items.slice(0, limit).map((item, index) => {
        const vote = reactions[item.id]?.value;
        return <article className={`panel news-card topic-${item.topic}`} key={item.id}>
          <div className="news-card-top"><span className="topic-flag">{TOPICS[item.topic]}</span><span>№ {index + 1} · {item.score} балл.</span></div>
          <h3><a href={item.url} target="_blank" rel="noreferrer">{item.title}<Icon name="diagonal" /></a></h3>
          <p className="source-line">{item.source}{!item.published.startsWith('0001') && <> <span>·</span> <time dateTime={item.published}>{dayText(new Date(item.published), { day: 'numeric', month: 'long' })}</time></>}{item.archived && <span className="archive-mark">{result.offline ? 'Архив' : 'Из кеша'}</span>}</p>
          <div className="news-card-foot">
            <p className="why"><strong>Почему здесь</strong>Свежесть {signed(item.freshness)} · интерес {signed(item.interest)} · реакции {signed(item.feedback)}</p>
            <div className="icon-group votes">
              <button className="icon-button" aria-label="Интересно" aria-pressed={vote === 1} onClick={() => feedback(item, 1)} title="Интересно"><Icon name="upvote" /></button>
              <button className="icon-button" aria-label="Не интересно" aria-pressed={vote === -1} onClick={() => feedback(item, -1)} title="Не интересно"><Icon name="downvote" /></button>
            </div>
          </div>
        </article>;
      })}
    </div>
    {items.length > limit && <button className="outline-button more" onClick={() => setLimit(limit + pageSize)}>Ещё новости <Icon name="down" /></button>}
  </section>;
}
