export const saveProfile = async (profile) => {
  const response = await fetch('/api/profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(profile),
  });

  if (!response.ok) {
    throw new Error('Failed to save profile');
  }

  const payload = await response.json();
  return payload.profile;
};

export const getProfile = async (profileId) => {
  const response = await fetch(`/api/profile/${profileId}`);

  if (!response.ok) {
    throw new Error('Failed to load profile');
  }

  const payload = await response.json();
  return payload.profile;
};

export const sendChatMessage = async ({ profileId, message }) => {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ profileId, message }),
  });

  if (!response.ok) {
    throw new Error('Failed to send chat message');
  }

  return response.json();
};
