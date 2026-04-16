export const STORAGE_KEY = 'ai-front-desk.profile';

export const sections = [
  {
    path: '/',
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
    path: '/services',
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
    path: '/operations',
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
    path: '/knowledge',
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

export const reviewPath = '/review';

export const stepLabels = sections.map((section) => section.title);

export const createEmptyDocument = () => ({
  id: crypto.randomUUID(),
  name: '',
  type: 'pdf',
  notes: '',
});

export const createInitialProfile = () => ({
  businessName: '',
  websiteUrl: '',
  description: '',
  hours: '',
  contactInfo: '',
  services: '',
  faqText: '',
  uploadedDocs: [createEmptyDocument()],
});

export const normalizeProfile = (value) => {
  const initial = createInitialProfile();
  const docs = Array.isArray(value?.uploadedDocs) && value.uploadedDocs.length
    ? value.uploadedDocs.map((doc) => ({
        id: doc?.id || crypto.randomUUID(),
        name: doc?.name || '',
        type: doc?.type || 'pdf',
        notes: doc?.notes || '',
      }))
    : initial.uploadedDocs;

  return {
    ...initial,
    ...value,
    uploadedDocs: docs,
  };
};

export const buildSystemPrompt = (profile) => `You are the customer assistant for ${
  profile.businessName || '[Business Name]'
}. Answer customer questions using only the business information below.

Website: ${profile.websiteUrl || 'Not provided'}
Description: ${profile.description || 'Not provided'}
Hours: ${profile.hours || 'Not provided'}
Contact Info: ${profile.contactInfo || 'Not provided'}
Services: ${profile.services || 'Not provided'}
FAQ: ${profile.faqText || 'Not provided'}
Uploaded Docs: ${
  profile.uploadedDocs
    .filter((doc) => doc.name || doc.notes)
    .map((doc) => `${doc.name || 'Untitled'} (${doc.type})${doc.notes ? ` - ${doc.notes}` : ''}`)
    .join('; ') || 'None'
}`;

export const countCompletedFields = (profile) => {
  const fields = [
    profile.businessName,
    profile.websiteUrl,
    profile.description,
    profile.hours,
    profile.contactInfo,
    profile.services,
    profile.faqText,
  ];

  const docsCount = profile.uploadedDocs.filter((doc) => doc.name.trim() || doc.notes.trim()).length;
  return fields.filter((field) => field.trim()).length + docsCount;
};
