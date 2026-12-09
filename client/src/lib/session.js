// Store what the server returns on login / verify / reset / accept-invite, and pick the landing page.
export const saveSession = (data, email) => {
  try {
    localStorage.setItem('token', data.token);
    localStorage.setItem('userRole', data.role);
    if (email) localStorage.setItem('userEmail', email);
    if (data.name) localStorage.setItem('userName', data.name);
  } catch {
    // storage blocked: the session just won't persist across reloads
  }
};

export const landingPath = (data) => {
  if (data.role === 'SUPER_ADMIN') return '/admin/dashboard';
  if (data.needsOnboarding) return '/onboarding';
  return '/app/dashboard';
};
