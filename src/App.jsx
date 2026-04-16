import { useEffect, useMemo, useRef, useState } from 'react';
import { getProfile, saveProfile, sendChatMessage } from './lib/api';
import {
  buildSystemPrompt,
  countCompletedFields,
  createEmptyDocument,
  createInitialProfile,
  normalizeProfile,
  reviewPath,
  sections,
  stepLabels,
} from './lib/businessProfile';

const getPathname = () => {
  if (typeof window === 'undefined') {
    return '/';
  }

  return window.location.pathname || '/';
};

const isKnownPath = (pathname) =>
  pathname === reviewPath || sections.some((section) => section.path === pathname);

const getProfileIdFromUrl = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return new URLSearchParams(window.location.search).get('profile');
};

function App() {
  const [pathname, setPathname] = useState(getPathname);
  const [profile, setProfile] = useState(createInitialProfile);
  const [profileId, setProfileId] = useState(getProfileIdFromUrl);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [saveState, setSaveState] = useState('idle');
  const [chatMessage, setChatMessage] = useState('What services do you offer?');
  const [chatReply, setChatReply] = useState('');
  const [chatError, setChatError] = useState('');
  const saveTimer = useRef(null);
  const skipNextAutosave = useRef(true);

  useEffect(() => {
    if (!isKnownPath(pathname)) {
      window.history.replaceState({}, '', sections[0].path);
      setPathname(sections[0].path);
    }
  }, [pathname]);

  useEffect(() => {
    const onPopState = () => setPathname(getPathname());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      const idFromUrl = getProfileIdFromUrl();

      if (!idFromUrl) {
        setIsBootstrapping(false);
        return;
      }

      try {
        const savedProfile = await getProfile(idFromUrl);
        skipNextAutosave.current = true;
        setProfile(normalizeProfile(savedProfile));
        setProfileId(savedProfile.id);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      } finally {
        setIsBootstrapping(false);
      }
    };

    bootstrap();
  }, []);

  useEffect(() => {
    if (isBootstrapping) {
      return undefined;
    }

    if (skipNextAutosave.current) {
      skipNextAutosave.current = false;
      return undefined;
    }

    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }

    setSaveState('saving');
    saveTimer.current = window.setTimeout(async () => {
      try {
        const savedProfile = await saveProfile({
          ...profile,
          id: profileId,
        });

        skipNextAutosave.current = true;
        setProfile(normalizeProfile(savedProfile));
        setProfileId(savedProfile.id);
        setSaveState('saved');

        const url = new URL(window.location.href);
        url.searchParams.set('profile', savedProfile.id);
        window.history.replaceState({}, '', `${url.pathname}${url.search}`);
      } catch {
        setSaveState('error');
      }
    }, 500);

    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [isBootstrapping, profile, profileId]);

  const currentStep = Math.max(
    sections.findIndex((section) => section.path === pathname),
    0,
  );
  const isReviewPage = pathname === reviewPath;
  const visibleSection = sections[currentStep];
  const completedFields = countCompletedFields(profile);
  const completionPercent = Math.min(Math.round((completedFields / 8) * 100), 100);

  const usedPaths = useMemo(() => [...sections.map((section) => section.path), reviewPath], []);

  const navigate = (nextPath) => {
    if (!usedPaths.includes(nextPath) || nextPath === pathname) {
      return;
    }

    const url = new URL(window.location.href);
    url.pathname = nextPath;
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setPathname(nextPath);
  };

  const updateField = (key, value) => {
    setProfile((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateDocument = (id, key, value) => {
    setProfile((current) => ({
      ...current,
      uploadedDocs: current.uploadedDocs.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              [key]: value,
            }
          : doc,
      ),
    }));
  };

  const addDocument = () => {
    setProfile((current) => ({
      ...current,
      uploadedDocs: [...current.uploadedDocs, createEmptyDocument()],
    }));
  };

  const resetProfile = () => {
    const nextProfile = createInitialProfile();
    skipNextAutosave.current = true;
    setProfile(nextProfile);
    setProfileId(null);
    setSaveState('idle');
    setChatReply('');
    setChatError('');
    const url = new URL(window.location.href);
    url.searchParams.delete('profile');
    window.history.replaceState({}, '', `${sections[0].path}${url.search}`);
    setPathname(sections[0].path);
  };

  const handleChatSubmit = async (event) => {
    event.preventDefault();

    if (!profileId) {
      setChatError('Save the profile first by filling out the form.');
      return;
    }

    try {
      setChatError('');
      const payload = await sendChatMessage({ profileId, message: chatMessage });
      setChatReply(payload.reply);
    } catch {
      setChatError('The chat endpoint could not answer right now.');
    }
  };

  const nextPath = isReviewPage
    ? reviewPath
    : currentStep === sections.length - 1
      ? reviewPath
      : sections[currentStep + 1].path;

  const previousPath = isReviewPage
    ? sections[sections.length - 1].path
    : currentStep > 0
      ? sections[currentStep - 1].path
      : null;
  const lastSectionFieldKey = visibleSection?.fields[visibleSection.fields.length - 1]?.key;

  const filledDocumentCount = profile.uploadedDocs.filter(
    (doc) => doc.name.trim() || doc.notes.trim(),
  ).length;
  const summaryItems = [
    {
      label: 'Business',
      value: profile.businessName || 'Not added yet',
    },
    {
      label: 'Website',
      value: profile.websiteUrl || 'Not added yet',
    },
    {
      label: 'Services',
      value: profile.services || 'No services captured yet',
    },
    {
      label: 'Hours',
      value: profile.hours || 'No hours captured yet',
    },
    {
      label: 'Contact',
      value: profile.contactInfo || 'No contact info captured yet',
    },
    {
      label: 'Docs',
      value: filledDocumentCount ? `${filledDocumentCount} reference file(s)` : 'No docs referenced yet',
    },
  ];

  const handleAdvanceOnEnter = (event, isLastField) => {
    if (!isLastField || event.key !== 'Enter' || event.shiftKey) {
      return;
    }

    event.preventDefault();
    navigate(nextPath);
  };

  return (
    <div className="app-shell">
      <aside className="hero-panel">
        <p className="eyebrow">AI employee builder</p>
        <h1>Turn business details into a backend-saved AI front desk profile.</h1>
        <p className="hero-copy">
          This flow now saves to a real API, reloads by profile ID, and includes a chat sandbox for
          the first assistant contract.
        </p>

        <div className="metric-card">
          <span>Profile completeness</span>
          <strong>{completionPercent}%</strong>
          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${completionPercent}%` }} />
          </div>
          <p>{completedFields} data points captured so far.</p>
        </div>

        <ol className="step-list">
          {stepLabels.map((label, index) => {
            const section = sections[index];
            const state =
              section.path === pathname
                ? 'current'
                : index < currentStep || isReviewPage
                  ? 'complete'
                  : 'upcoming';

            return (
              <li key={label} className={`step-item ${state}`}>
                <button type="button" onClick={() => navigate(section.path)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{label}</strong>
                    <small>
                      {state === 'current'
                        ? 'Editing now'
                        : state === 'complete'
                          ? 'Ready'
                          : 'Up next'}
                    </small>
                  </div>
                </button>
              </li>
            );
          })}
          <li className={`step-item ${isReviewPage ? 'current' : 'upcoming'}`}>
            <button type="button" onClick={() => navigate(reviewPath)}>
              <span>05</span>
              <div>
                <strong>Review</strong>
                <small>{isReviewPage ? 'Current page' : 'Generate-ready'}</small>
              </div>
            </button>
          </li>
        </ol>

        <div className="sidebar-actions">
          <button type="button" className="ghost-button" onClick={resetProfile}>
            Start over
          </button>
          <p className="save-note">
            {isBootstrapping
              ? 'Loading saved profile...'
              : saveState === 'saving'
                ? 'Saving to backend...'
                : saveState === 'saved'
                  ? `Saved${profileId ? ` as ${profileId.slice(0, 8)}` : ''}.`
                  : saveState === 'error'
                    ? 'Save failed. We will retry on the next change.'
                    : 'Edit the profile to save it to the backend.'}
          </p>
        </div>
      </aside>

      <main className="workspace">
        <section key={pathname} className="panel form-panel route-panel">
          {!isReviewPage ? (
            <>
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">Onboarding flow</p>
                  <h2>{visibleSection.title}</h2>
                </div>
                <p>{visibleSection.description}</p>
              </div>

              <div className="field-grid">
                {visibleSection.fields.map((field) => (
                  <label key={field.key} className="field">
                    <span>{field.label}</span>
                    {field.type === 'textarea' ? (
                      <textarea
                        rows="5"
                        value={profile[field.key]}
                        placeholder={field.placeholder}
                        onChange={(event) => updateField(field.key, event.target.value)}
                        onKeyDown={(event) =>
                          handleAdvanceOnEnter(event, field.key === lastSectionFieldKey && pathname !== '/knowledge')
                        }
                      />
                    ) : (
                      <input
                        type={field.type}
                        value={profile[field.key]}
                        placeholder={field.placeholder}
                        onChange={(event) => updateField(field.key, event.target.value)}
                        onKeyDown={(event) =>
                          handleAdvanceOnEnter(event, field.key === lastSectionFieldKey)
                        }
                      />
                    )}
                  </label>
                ))}
              </div>

              {pathname === '/knowledge' ? (
                <div className="document-area">
                  <div className="document-heading">
                    <div>
                      <p className="panel-kicker">Optional MVP+</p>
                      <h3>Document references</h3>
                    </div>
                    <button type="button" className="ghost-button" onClick={addDocument}>
                      Add doc
                    </button>
                  </div>

                  <div className="document-list">
                    {profile.uploadedDocs.map((doc, index) => (
                      <article key={doc.id} className="document-card">
                        <div className="document-title">
                          <strong>Reference {index + 1}</strong>
                          <select
                            value={doc.type}
                            onChange={(event) => updateDocument(doc.id, 'type', event.target.value)}
                          >
                            <option value="pdf">PDF</option>
                            <option value="menu">Menu</option>
                            <option value="faq">FAQ sheet</option>
                            <option value="policy">Policy doc</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={doc.name}
                          placeholder="Filename or label"
                          onChange={(event) => updateDocument(doc.id, 'name', event.target.value)}
                        />
                        <textarea
                          rows="3"
                          value={doc.notes}
                          placeholder="What should the assistant use from this document?"
                          onChange={(event) => updateDocument(doc.id, 'notes', event.target.value)}
                          onKeyDown={(event) =>
                            handleAdvanceOnEnter(
                              event,
                              index === profile.uploadedDocs.length - 1,
                            )
                          }
                        />
                      </article>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">Review profile</p>
                  <h2>Generate-ready source of truth</h2>
                </div>
                <p>This profile is now backed by an API contract we can build real assistant logic on top of.</p>
              </div>

              <div className="review-grid">
                <article className="review-card">
                  <h3>Business profile object</h3>
                  <pre>{JSON.stringify(profile, null, 2)}</pre>
                </article>
                <article className="review-card">
                  <h3>Generated system prompt</h3>
                  <pre>{buildSystemPrompt(profile)}</pre>
                </article>
                <article className="review-card">
                  <h3>Chat sandbox</h3>
                  <form className="chat-form" onSubmit={handleChatSubmit}>
                    <textarea
                      rows="4"
                      value={chatMessage}
                      onChange={(event) => setChatMessage(event.target.value)}
                      placeholder="Ask the assistant a customer question"
                    />
                    <button type="submit" className="primary-button">
                      Test /api/chat
                    </button>
                  </form>
                  {chatError ? <p className="error-text">{chatError}</p> : null}
                  {chatReply ? <div className="chat-reply">{chatReply}</div> : null}
                </article>
              </div>
            </>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={() => previousPath && navigate(previousPath)}
              disabled={!previousPath}
            >
              Back
            </button>
            <button type="button" className="primary-button" onClick={() => navigate(nextPath)}>
              {isReviewPage ? 'Stay on review' : nextPath === reviewPath ? 'Review profile' : 'Continue'}
            </button>
          </div>
        </section>

        <aside className="panel context-panel route-rail">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Live summary</p>
              <h2>{isReviewPage ? 'Launch snapshot' : 'Profile snapshot'}</h2>
            </div>
            <p>
              Keep the important business context visible while moving through the onboarding flow.
            </p>
          </div>

          <div className="summary-list">
            {summaryItems.map((item) => (
              <article key={item.label} className="summary-card">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>

          <div className="rail-block">
            <p className="panel-kicker">Current step</p>
            <h3>{isReviewPage ? 'Review and test' : visibleSection.title}</h3>
            <p>
              {isReviewPage
                ? 'Everything here is now saveable and testable through the API-backed flow.'
                : visibleSection.description}
            </p>
          </div>

          <div className="rail-block">
            <p className="panel-kicker">Prompt seed</p>
            <pre className="compact-pre">{buildSystemPrompt(profile)}</pre>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default App;
