import { useEffect, useMemo, useState } from 'react';
import { achievementLabel, ageUp, chooseEvent, continueGeneration, countryOptions, createLife as createLifeEngine, formatMoney, lifeScore, makeRandomCharacter, netWorth, performAction } from './game/engine';
import type { CreateLifeInput, Gender, Life } from './game/types';

type Tab = 'life' | 'actions' | 'people' | 'money' | 'legacy';

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="statbar">
      <span>{label}</span>
      <div className="track" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
      <b>{Math.round(value)}</b>
    </div>
  );
}

function ActionButton({ label, detail, action, onClick, disabled }: { label: string; detail?: string; action: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="actionBtn" data-wabi-action={action} onClick={onClick} disabled={disabled}>
      <span>{label}</span>
      {detail ? <small>{detail}</small> : null}
    </button>
  );
}

function Compact({ life }: { life: Life | undefined }) {
  if (!life) {
    return <div className="compactInner"><div className="compactKicker">FIT LIFE</div><div className="compactTitle">A new life awaits</div><div className="compactMeta">Create a character to begin</div></div>;
  }
  return (
    <div className="compactInner">
      <div className="compactKicker">FIT LIFE</div>
      <div className="compactTitle">{life.firstName} · {life.age}</div>
      <div className="compactMeta">{life.city} · {formatMoney(life, netWorth(life))}</div>
      <div className="compactStats"><span>Happiness {Math.round(life.stats.happiness)}</span><span>Health {Math.round(life.stats.health)}</span></div>
    </div>
  );
}

const STORAGE_KEY = 'fit-life:saves:v1';

function loadSaves(): { lives: Life[]; activeLifeId: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { lives: [], activeLifeId: null };
    const parsed = JSON.parse(raw) as { lives?: Life[]; activeLifeId?: string | null };
    const lives = Array.isArray(parsed.lives) ? parsed.lives : [];
    return { lives, activeLifeId: lives.some((item) => item.id === parsed.activeLifeId) ? parsed.activeLifeId ?? null : (lives[0]?.id ?? null) };
  } catch {
    return { lives: [], activeLifeId: null };
  }
}

export default function App() {
  const initialSaves = useMemo(loadSaves, []);
  const [lives, setLives] = useState<Life[]>(initialSaves.lives);
  const [activeLifeId, setActiveLifeId] = useState<string | null>(initialSaves.activeLifeId);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ lives, activeLifeId })); } catch { /* storage can be unavailable in private modes */ }
  }, [lives, activeLifeId]);
  const replaceLife = (updated: Life) => setLives((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  const createLife = (input: CreateLifeInput) => {
    const born = createLifeEngine(input);
    setLives((current) => [born, ...current].slice(0, 12));
    setActiveLifeId(born.id);
    setNotice(`${born.firstName} ${born.surname} was born in ${born.city}. Press AGE UP to begin.`);
  };
  const selectLife = (id: string) => { setActiveLifeId(id); setNotice(''); };
  const deleteLife = (id: string) => {
    setLives((current) => {
      const next = current.filter((item) => item.id !== id);
      if (activeLifeId === id) setActiveLifeId(next[0]?.id ?? null);
      return next;
    });
    setNotice('Saved life deleted.');
  };
  const ageUpActive = () => {
    const current = lives.find((item) => item.id === activeLifeId);
    if (!current) return;
    const result = ageUp(current);
    replaceLife(result.life);
    setNotice(result.message);
  };
  const chooseEventActive = (choiceId: string) => {
    const current = lives.find((item) => item.id === activeLifeId);
    if (!current) return;
    const result = chooseEvent(current, choiceId);
    replaceLife(result.life);
    setNotice(result.message);
  };
  const actActive = (actionId: string, optionId?: string) => {
    const current = lives.find((item) => item.id === activeLifeId);
    if (!current) return;
    if (actionId === 'continue_generation') {
      const result = continueGeneration(current);
      if (result.life.id === current.id) { setNotice(result.message); return; }
      setLives((old) => [result.life, ...old].slice(0, 12));
      setActiveLifeId(result.life.id);
      setNotice(result.message);
      return;
    }
    const result = performAction(current, actionId, optionId);
    replaceLife(result.life);
    setNotice(result.message);
  };
  const [tab, setTab] = useState<Tab>('life');
  const [showCreate, setShowCreate] = useState(false);
  const [preview, setPreview] = useState<CreateLifeInput>(() => makeRandomCharacter());
  const life = useMemo(() => lives.find((item) => item.id === activeLifeId), [lives, activeLifeId]);
  const places = countryOptions();
  const citiesForCountry = places.filter((place) => place.country === preview.country);

  const beginLife = () => {
    createLife({ ...preview, firstName: preview.firstName.trim(), surname: preview.surname.trim() });
    setShowCreate(false);
    setTab('life');
  };
  const reroll = () => setPreview(makeRandomCharacter());
  const changeCountry = (country: string) => {
    const match = places.find((place) => place.country === country);
    setPreview((current) => ({ ...current, country, city: match?.city ?? current.city }));
  };

  const renderCreation = () => (
    <main className="shell" data-wabi-block="Character creation">
      <div className="heroCard">
        <div className="eyebrow">FIT LIFE</div>
        <h1>Begin a new life</h1>
        <p>Random birth, family, country and starting stats — or shape the beginning yourself. Every year brings choices, consequences and a story only this life can tell.</p>
        <div className="previewName">{preview.firstName || 'First'} {preview.surname || 'Surname'}</div>
        <div className="muted">{preview.gender} · {preview.city}, {preview.country}</div>
      </div>
      <div className="panel formPanel">
        <label>First name<input aria-label="First name" value={preview.firstName} onChange={(event) => setPreview({ ...preview, firstName: event.target.value })} /></label>
        <label>Surname<input aria-label="Surname" value={preview.surname} onChange={(event) => setPreview({ ...preview, surname: event.target.value })} /></label>
        <label>Gender<select aria-label="Gender" value={preview.gender} onChange={(event) => setPreview({ ...preview, gender: event.target.value as Gender })}><option>Female</option><option>Male</option></select></label>
        <label>Country<select aria-label="Country" value={preview.country} onChange={(event) => changeCountry(event.target.value)}>{places.map((place) => <option key={place.country} value={place.country}>{place.country}</option>)}</select></label>
        <label>Birthplace<select aria-label="Birthplace" value={preview.city} onChange={(event) => setPreview({ ...preview, city: event.target.value })}>{citiesForCountry.map((place) => <option key={place.city} value={place.city}>{place.city}</option>)}</select></label>
        <button type="button" className="secondaryBtn" data-wabi-action="randomize-character" onClick={reroll}>Randomize character</button>
        <button type="button" className="primaryBtn" data-wabi-action="begin-life" onClick={beginLife}>Begin life</button>
      </div>
      {lives.length > 0 ? (
        <section className="panel" data-wabi-block="Saved lives">
          <h2>Saved lives</h2>
          {lives.map((saved) => (
            <div className="saveRow" key={saved.id}>
              <button type="button" className="saveMain" data-wabi-action="continue-life" onClick={() => { selectLife(saved.id); setShowCreate(false); }}>
                <span>{saved.firstName} {saved.surname}</span><small>Age {saved.age} · {saved.city} · {formatMoney(saved, netWorth(saved))}{saved.dead ? ' · Deceased' : ''}</small>
              </button>
              <button type="button" className="dangerBtn" data-wabi-action="delete-life" onClick={() => deleteLife(saved.id)}>Delete</button>
            </div>
          ))}
        </section>
      ) : null}
    </main>
  );

  if (!life || showCreate) {
    return (
      <div className="root">
        <section className="compactHome" aria-hidden="true"><Compact life={life} /></section>
        <section className="expandedHome">{renderCreation()}</section>
      </div>
    );
  }

  if (life.dead) {
    const children = life.relationships.filter((person) => person.alive && (person.kind === 'Child' || person.kind === 'Adopted child'));
    return (
      <div className="root">
        <section className="compactHome" aria-hidden="true"><Compact life={life} /></section>
        <section className="expandedHome">
          <main className="shell" data-wabi-block="Legacy">
            <div className="panel legacyPanel">
              <div className="eyebrow">LEGACY</div>
              <h1>{life.firstName} {life.surname}</h1>
              <p>{life.firstName} died at {life.age} from {life.causeOfDeath || 'old age'} in {life.city}, {life.country}.</p>
              <div className="legacyGrid">
                <div><span>Life score</span><b>{lifeScore(life)}</b></div>
                <div><span>Highest net worth</span><b>{formatMoney(life, life.peakNetWorth)}</b></div>
                <div><span>Lifetime earnings</span><b>{formatMoney(life, life.lifetimeEarnings)}</b></div>
                <div><span>Final net worth</span><b>{formatMoney(life, netWorth(life))}</b></div>
                <div><span>Decisions</span><b>{life.decisions}</b></div>
                <div><span>Children</span><b>{children.length}</b></div>
              </div>
              <h2>Career</h2>
              <p>{life.career.title === 'Unemployed' ? 'No lasting career title.' : `${life.career.title} · ${formatMoney(life, life.career.salary)} · ${life.career.years} year(s)`}</p>
              <h2>Achievements</h2>
              <p>{life.achievements.length ? life.achievements.map(achievementLabel).join(' · ') : 'No achievements unlocked.'}</p>
              <button type="button" className="primaryBtn" data-wabi-action="continue-generation" onClick={() => actActive('continue_generation')} disabled={!children.length}>Continue as a child</button>
              <button type="button" className="secondaryBtn" data-wabi-action="new-life" onClick={() => { setShowCreate(true); reroll(); }}>Start a new life</button>
            </div>
            <section className="panel" data-wabi-block="Life timeline">
              <h2>Final timeline</h2>
              {life.timeline.slice(0, 24).map((entry) => <div className="timelineRow" key={entry.id}><span>Age {entry.age}</span><p>{entry.text}</p></div>)}
            </section>
          </main>
        </section>
      </div>
    );
  }

  const partner = life.relationships.find((person) => person.alive && ['Partner', 'Spouse', 'Fiancé', 'Fiance'].includes(person.kind));
  const initials = `${life.firstName.slice(0, 1)}${life.surname.slice(0, 1)}`.toUpperCase();
  const act = (actionId: string, optionId?: string) => actActive(actionId, optionId);

  return (
    <div className="root">
      <section className="compactHome" aria-hidden="true"><Compact life={life} /></section>
      <section className="expandedHome">
        <main className="shell" data-wabi-block="Life">
          <header className="topCard" data-wabi-block="Character summary">
            <div className="avatar" aria-hidden="true">{initials}</div>
            <div className="identity">
              <h1>{life.firstName} {life.surname}</h1>
              <p>Age {life.age} · {life.stage} · {life.city}, {life.country}</p>
              <p className="muted">{life.familyStatus} family · {partner ? `${partner.kind}: ${partner.name}` : 'Single'} · {life.education.level}</p>
            </div>
            <button type="button" className="smallBtn" data-wabi-action="new-life" onClick={() => { setShowCreate(true); reroll(); }}>New life</button>
          </header>

          <section className="panel statsPanel" data-wabi-block="Stats and money">
            <div className="moneyTop">
              <div><span>Cash</span><b>{formatMoney(life, life.money.cash)}</b></div>
              <div><span>Net worth</span><b>{formatMoney(life, netWorth(life))}</b></div>
              <div><span>Debt</span><b>{formatMoney(life, life.money.debt)}</b></div>
            </div>
            <div className="statsGrid">
              <StatBar label="Happiness" value={life.stats.happiness} />
              <StatBar label="Health" value={life.stats.health} />
              <StatBar label="Smarts" value={life.stats.smarts} />
              <StatBar label="Looks" value={life.stats.looks} />
              <StatBar label="Discipline" value={life.stats.discipline} />
            </div>
            <div className="chips">
              <span>{life.career.title}{life.career.salary ? ` · ${formatMoney(life, life.career.salary)}` : ''}</span>
              <span>Record {life.legal.record}</span>
              <span>{life.healthInfo.condition} health</span>
              {life.healthInfo.addiction ? <span className="warnChip">Addiction</span> : null}
            </div>
          </section>

          {notice ? <div className="notice" role="status">{notice}</div> : null}
          {life.legal.prisonYearsLeft > 0 ? <div className="notice danger" role="status">In prison — {life.legal.prisonYearsLeft} year(s) left. Age up to serve time.</div> : null}

          {life.pendingEvent ? (
            <section className="panel eventPanel" data-wabi-block="Current event">
              <div className="eyebrow">{life.pendingEvent.category}</div>
              <h2>{life.pendingEvent.title}</h2>
              <p>{life.pendingEvent.body}</p>
              <div className="choiceStack">
                {life.pendingEvent.choices.map((choice) => (
                  <button type="button" key={choice.id} className="choiceBtn" data-wabi-action="event-choice" onClick={() => chooseEventActive(choice.id)}>
                    <span>{choice.label}</span><small>{choice.detail}</small>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <button type="button" className="ageBtn" data-wabi-action="age-up" onClick={ageUpActive} disabled={Boolean(life.pendingEvent)}>AGE UP</button>

          <nav className="tabs" aria-label="Life sections" data-wabi-block="Navigation">
            {([['life', 'Life'], ['actions', 'Act'], ['people', 'People'], ['money', 'Money'], ['legacy', 'Legacy']] as Array<[Tab, string]>).map(([id, label]) => (
              <button type="button" key={id} className={tab === id ? 'tab active' : 'tab'} aria-pressed={tab === id} data-wabi-action={`tab-${id}`} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>

          {tab === 'life' ? (
            <section className="panel" data-wabi-block="Timeline">
              <h2>This life</h2>
              {life.timeline.slice(0, 18).map((entry) => (
                <div className="timelineRow" key={entry.id}><span>Age {entry.age}</span><p>{entry.text}</p></div>
              ))}
            </section>
          ) : null}

          {tab === 'actions' ? (
            <div className="stack" data-wabi-block="Actions">
              <section className="panel"><h2>Activities</h2><div className="actionGrid">
                <ActionButton label="Gym" detail="Health +" action="gym" onClick={() => act('gym')} />
                <ActionButton label="Walk" detail="Free" action="walk" onClick={() => act('walk')} />
                <ActionButton label="Meditate" detail="Calm mind" action="meditate" onClick={() => act('meditate')} />
                <ActionButton label="Read" detail="Smarts +" action="read" onClick={() => act('read')} />
                <ActionButton label="Hobby" detail="Enjoyment" action="hobby" onClick={() => act('hobby')} />
                <ActionButton label="Party" detail="13+" action="party" onClick={() => act('party')} />
                <ActionButton label="Vacation" detail="2,500" action="vacation" onClick={() => act('vacation')} />
                <ActionButton label="Shopping" detail="Looks +" action="shopping" onClick={() => act('shopping')} />
                <ActionButton label="Appearance clinic" detail="1,500" action="appearance" onClick={() => act('appearance')} />
                <ActionButton label="Doctor" detail="Health +" action="doctor" onClick={() => act('doctor')} />
                <ActionButton label="Lottery ticket" detail="10 · rare win" action="lottery" onClick={() => act('lottery')} />
              </div></section>
              <section className="panel"><h2>Education</h2><div className="actionGrid">
                <ActionButton label="Study hard" detail="Grades +" action="study_hard" onClick={() => act('study_hard')} />
                <ActionButton label="Skip class" detail="Risky" action="skip_class" onClick={() => act('skip_class')} />
                <ActionButton label="Apply for scholarship" detail="16–18" action="scholarship" onClick={() => act('scholarship')} />
                <ActionButton label="Study finance" detail="University" action="university-finance" onClick={() => act('university', 'Finance')} />
                <ActionButton label="Study technology" detail="University" action="university-tech" onClick={() => act('university', 'Technology')} />
                <ActionButton label="Study medicine" detail="5 years" action="university-medicine" onClick={() => act('university', 'Medicine')} />
                <ActionButton label="Study business" detail="University" action="university-business" onClick={() => act('university', 'Business')} />
                <ActionButton label="Drop out" detail="Debt remains" action="drop_out" onClick={() => act('drop_out')} />
              </div></section>
              <section className="panel"><h2>Career & business</h2><div className="actionGrid">
                <ActionButton label="Apply: entry job" detail="16+" action="apply-entry" onClick={() => act('apply_job', 'entry')} />
                <ActionButton label="Apply: professional" detail="Degree" action="apply-professional" onClick={() => act('apply_job', 'professional')} />
                <ActionButton label="Apply: executive" detail="Degree · 28+" action="apply-executive" onClick={() => act('apply_job', 'executive')} />
                <ActionButton label="Work hard" detail="Performance +" action="work_hard" onClick={() => act('work_hard')} />
                <ActionButton label="Ask for promotion" detail="55+ performance" action="promotion" onClick={() => act('promotion')} />
                <ActionButton label="Resign" detail="Income stops" action="resign" onClick={() => act('resign')} />
                <ActionButton label="Retire" detail="50+ · pension" action="retire" onClick={() => act('retire')} />
                <ActionButton label="Start café" detail="12,000" action="business-cafe" onClick={() => act('start_business', 'Café')} />
                <ActionButton label="Start tech studio" detail="30,000" action="business-tech" onClick={() => act('start_business', 'Tech')} />
                <ActionButton label="Start retail shop" detail="18,000" action="business-retail" onClick={() => act('start_business', 'Retail')} />
                <ActionButton label="Expand business" detail="8,000" action="expand_business" onClick={() => act('expand_business')} />
                <ActionButton label="Sell business" detail="Cash out" action="sell_business" onClick={() => act('sell_business')} />
              </div></section>
              <section className="panel"><h2>Health & recovery</h2><div className="actionGrid">
                <ActionButton label="Rest" detail="Recover" action="rest" onClick={() => act('rest')} />
                <ActionButton label="Therapy" detail="800" action="therapy" onClick={() => act('therapy')} />
                <ActionButton label="Rehab" detail="3,000" action="rehab" onClick={() => act('rehab')} />
                {life.legal.prisonYearsLeft > 0 ? <ActionButton label="Good behaviour" detail="Shorter sentence?" action="good_behavior" onClick={() => act('good_behavior')} /> : null}
              </div></section>
              <section className="panel"><h2>Crime — real risk</h2><div className="actionGrid">
                <ActionButton label="Shoplift" detail="Small loot" action="shoplift" onClick={() => act('shoplift')} />
                <ActionButton label="Scam" detail="Fraud pays more" action="scam" onClick={() => act('scam')} />
                <ActionButton label="Robbery" detail="High risk" action="robbery" onClick={() => act('robbery')} />
              </div></section>
            </div>
          ) : null}

          {tab === 'people' ? (
            <div className="stack" data-wabi-block="People">
              <section className="panel"><h2>Relationships</h2><div className="actionGrid">
                <ActionButton label="Make a friend" action="make_friend" onClick={() => act('make_friend')} />
                <ActionButton label="Find a date" detail="16+" action="find_date" onClick={() => act('find_date')} />
                <ActionButton label="Family time" action="family_time" onClick={() => act('family_time')} />
                {partner ? <ActionButton label="Propose" detail={partner.name} action="propose" onClick={() => act('propose')} /> : null}
                {partner?.kind === 'Fiancé' || partner?.kind === 'Fiance' ? <ActionButton label="Marry" detail="3,000 wedding" action="marry" onClick={() => act('marry')} /> : null}
                {partner ? <ActionButton label="Have a child" detail="18–52" action="have_child" onClick={() => act('have_child')} /> : null}
                <ActionButton label="Adopt a child" detail="8,000 · 21+" action="adopt_child" onClick={() => act('adopt_child')} />
                {partner ? <ActionButton label="Cheat" detail="Dangerous" action="cheat" onClick={() => act('cheat')} /> : null}
                {partner ? <ActionButton label="Break up" action="break_up" onClick={() => act('break_up')} /> : null}
                {partner?.kind === 'Spouse' ? <ActionButton label="Divorce" detail="Settlement" action="divorce" onClick={() => act('divorce')} /> : null}
              </div></section>
              <section className="panel"><h2>People in this life</h2>
                {life.relationships.length ? life.relationships.map((person) => (
                  <div className="personRow" key={person.id}>
                    <div className="personMain"><b>{person.name}</b><span>{person.kind} · Age {person.age}{person.alive ? '' : ' · Deceased'}</span><div className="track mini"><i style={{ width: `${person.bond}%` }} /></div></div>
                    {person.alive ? <button type="button" className="smallBtn" data-wabi-action="spend-time" onClick={() => act('spend_time', person.id)}>Spend time</button> : null}
                  </div>
                )) : <p className="muted">No one yet.</p>}
              </section>
            </div>
          ) : null}

          {tab === 'money' ? (
            <div className="stack" data-wabi-block="Money">
              <section className="panel"><h2>Accounts & assets</h2>
                <div className="moneyRows">
                  <div><span>Cash</span><b>{formatMoney(life, life.money.cash)}</b></div>
                  <div><span>Savings</span><b>{formatMoney(life, life.money.savings)}</b></div>
                  <div><span>Investments</span><b>{formatMoney(life, life.money.investments)}</b></div>
                  <div><span>Business value</span><b>{formatMoney(life, life.money.businessValue)}</b></div>
                  <div><span>Property</span><b>{formatMoney(life, life.money.propertyValue)}</b></div>
                  <div><span>Vehicle</span><b>{formatMoney(life, life.money.vehicleValue)}</b></div>
                  <div><span>Debt</span><b>{formatMoney(life, life.money.debt)}</b></div>
                  <div className="totalRow"><span>Net worth</span><b>{formatMoney(life, netWorth(life))}</b></div>
                </div>
                <div className="actionGrid">
                  <ActionButton label="Save 10%" detail="Earns interest" action="save_money" onClick={() => act('save_money')} />
                  <ActionButton label="Invest 1,000" detail="Yearly returns" action="invest" onClick={() => act('invest')} />
                  <ActionButton label="Repay debt" detail="Use cash" action="repay_debt" onClick={() => act('repay_debt')} />
                  <ActionButton label="Take 10,000 loan" detail="Interest yearly" action="take_loan" onClick={() => act('take_loan')} />
                  <ActionButton label="Buy home" detail="20k deposit" action="buy_house" onClick={() => act('buy_house')} />
                  <ActionButton label="Sell home" action="sell_house" onClick={() => act('sell_house')} />
                  <ActionButton label="Buy car" detail="15,000" action="buy_car" onClick={() => act('buy_car')} />
                  <ActionButton label="Sell car" action="sell_car" onClick={() => act('sell_car')} />
                </div>
              </section>
              <section className="panel"><h2>Recent transactions</h2>
                {life.transactions.length ? life.transactions.slice(0, 20).map((tx) => <div className="txRow" key={tx.id}><span>Age {tx.age} · {tx.label}</span><b className={tx.amount < 0 ? 'neg' : 'pos'}>{formatMoney(life, tx.amount)}</b></div>) : <p className="muted">No transactions yet. Money moves every year you work, spend, invest or borrow.</p>}
              </section>
            </div>
          ) : null}

          {tab === 'legacy' ? (
            <div className="stack" data-wabi-block="Legacy and records">
              <section className="panel"><h2>Records</h2>
                <div className="moneyRows">
                  <div><span>Life score (projected)</span><b>{lifeScore(life)}</b></div>
                  <div><span>Lifetime earnings</span><b>{formatMoney(life, life.lifetimeEarnings)}</b></div>
                  <div><span>Peak net worth</span><b>{formatMoney(life, life.peakNetWorth)}</b></div>
                  <div><span>Decisions made</span><b>{life.decisions}</b></div>
                  <div><span>Education</span><b>{life.education.level} · {life.education.grades}%</b></div>
                  <div><span>Career</span><b>{life.career.title} · {life.career.performance}% performance</b></div>
                </div>
              </section>
              <section className="panel"><h2>Achievements</h2>
                {life.achievements.length ? <div className="badgeGrid">{life.achievements.map((key) => <span className="badge" key={key}>{achievementLabel(key)}</span>)}</div> : <p className="muted">No achievements yet. Live deliberately — milestones unlock as your story unfolds.</p>}
              </section>
              <section className="panel"><h2>Saved lives</h2>
                {lives.map((saved) => (
                  <div className="saveRow" key={saved.id}>
                    <button type="button" className="saveMain" data-wabi-action="continue-life" onClick={() => selectLife(saved.id)}><span>{saved.firstName} {saved.surname}{saved.id === life.id ? ' · current' : ''}</span><small>Age {saved.age} · {saved.city}{saved.dead ? ' · Deceased' : ''}</small></button>
                    <button type="button" className="dangerBtn" data-wabi-action="delete-life" onClick={() => deleteLife(saved.id)}>Delete</button>
                  </div>
                ))}
              </section>
            </div>
          ) : null}
        </main>
      </section>
    </div>
  );
};
