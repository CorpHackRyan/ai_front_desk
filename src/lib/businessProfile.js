export const stepLabels = [
  'Business basics',
  'Services',
  'Operations',
  'Knowledge base',
];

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
