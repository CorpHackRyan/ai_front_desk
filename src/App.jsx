import { useState } from 'react';
import {
  buildSystemPrompt,
  countCompletedFields,
  createEmptyDocument,
  createInitialProfile,
  stepLabels,
} from './lib/businessProfile';

const sections = [
  {
    title: 'Business basics',
    description: 'Start the source-of-truth record with who they are and where customers find them.',
    fields: [
      {
        key: 'businessName',
        label: 'Business name',
        type: 'text',
        placeholder: 'Oak & Pine Dental',
      },
      {
        key: 'websiteUrl',
        label: 'Website URL',
        type: 'url',
        placeholder: 'https://oakandpine.com',
      },
    ],
  },
  {
    title: 'Services',
    description: 'Capture the pitch and the services the assistant is allowed to talk about.',
    fields: [
      {
        key: 'description',
        label: 'What does the business do?',
        type: 'textarea',
        placeholder: 'Family-owned dental clinic focused on preventative care and same-week emergency visits.',
      },
      {
        key: 'services',
        label: 'Services',
        type: 'textarea',
        placeholder: 'Cleanings, whitening, implants, emergency appointments, financing options...',
      },
    ],
  },
  {
    title: 'Operations',
    description: 'Add the practical details customers ask about first.',
    fields: [
      {
        key: 'hours',
        label: 'Hours',
        type: 'textarea',
        placeholder: 'Mon-Thu 8am-6pm, Fri 8am-2pm, Sat by appointment.',
      },
      {
        key: 'contactInfo',
        label: 'Contact info',
        type: 'textarea',
        placeholder: 'Call 555-0100, text 555-0111, hello@oakandpine.com',
      },
    ],
  },
  {
    title: 'Knowledge base',
    description: 'Bring in FAQ answers and document references so the assistant has something concrete to use.',
    fields: [
      {
        key: 'faqText',
        label: 'Common customer questions',
        type: 'textarea',
        placeholder: 'Do you take walk-ins? Do you accept Delta Dental? What should I bring to my first visit?',
      },
    ],
  },
];

function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [profile, setProfile] = useState(createInitialProfile);

  const completedFields = countCompletedFields(profile);
  const completionPercent = Math.min(Math.round((completedFields / 8) * 100), 100);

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

  const visibleSection = sections[currentStep];

  return (
    <div className="app-shell">
      <aside className="hero-panel">
        <p className="eyebrow">AI employee builder</p>
        <h1>Turn business details into a clean React onboarding flow.</h1>
        <p className="hero-copy">
          Step 2 is your source-of-truth layer. This starter app gives you a business profile object,
          a guided input experience, and a live prompt preview you can feed into the backend later.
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
            const state =
              index === currentStep ? 'current' : index < currentStep ? 'complete' : 'upcoming';

            return (
              <li key={label} className={`step-item ${state}`}>
                <button type="button" onClick={() => setCurrentStep(index)}>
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
        </ol>
      </aside>

      <main className="workspace">
        <section className="panel form-panel">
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
                  />
                ) : (
                  <input
                    type={field.type}
                    value={profile[field.key]}
                    placeholder={field.placeholder}
                    onChange={(event) => updateField(field.key, event.target.value)}
                  />
                )}
              </label>
            ))}
          </div>

          {currentStep === sections.length - 1 ? (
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
                    />
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          <div className="form-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={() => setCurrentStep((step) => Math.max(step - 1, 0))}
              disabled={currentStep === 0}
            >
              Back
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => setCurrentStep((step) => Math.min(step + 1, sections.length - 1))}
            >
              {currentStep === sections.length - 1 ? 'Review profile' : 'Continue'}
            </button>
          </div>
        </section>

        <section className="panel preview-panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Source of truth</p>
              <h2>Business profile object</h2>
            </div>
            <p>This is the payload your backend can save and later inject into the LLM context.</p>
          </div>

          <pre>{JSON.stringify(profile, null, 2)}</pre>

          <div className="panel-heading secondary">
            <div>
              <p className="panel-kicker">Prompt preview</p>
              <h2>Generated system prompt</h2>
            </div>
            <p>Useful for step 4, so the onboarding flow and LLM contract stay aligned.</p>
          </div>

          <pre>{buildSystemPrompt(profile)}</pre>
        </section>
      </main>
    </div>
  );
}

export default App;
