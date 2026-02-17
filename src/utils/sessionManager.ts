// Session timeout manager
export const SESSION_TIMEOUT = 60 * 60 * 1000; // 1 hour in milliseconds

export const setupSessionTimeout = (onTimeout: () => void) => {
  let timeoutId: ReturnType<typeof setTimeout>;

  const resetTimeout = () => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      onTimeout();
    }, SESSION_TIMEOUT);
  };

  // Reset timeout on user activity
  const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
  events.forEach(event => {
    document.addEventListener(event, resetTimeout);
  });

  // Initial timeout
  resetTimeout();

  // Cleanup function
  return () => {
    if (timeoutId) clearTimeout(timeoutId);
    events.forEach(event => {
      document.removeEventListener(event, resetTimeout);
    });
  };
};

// Check if token is expired based on stored timestamp
export const isTokenExpired = (): boolean => {
  const token = localStorage.getItem('access_token');
  if (!token) return true;

  // Keycloak tokens typically expire in 5 minutes by default
  // You can decode the JWT to check the actual expiration
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = payload.exp * 1000; // Convert to milliseconds
    // Add 5 second buffer to prevent edge cases
    return Date.now() >= (expirationTime - 5000);
  } catch (error) {
    return true;
  }
};

// Setup automatic token expiration monitoring
export const setupTokenExpirationMonitor = (onExpired: () => void) => {
  // Check immediately
  if (isTokenExpired()) {
    onExpired();
    return () => {};
  }

  // Calculate time until expiration
  const token = localStorage.getItem('access_token');
  if (!token) {
    onExpired();
    return () => {};
  }

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = payload.exp * 1000;
    const timeUntilExpiration = expirationTime - Date.now();

    // Set timeout to trigger exactly when token expires
    const timeoutId = setTimeout(() => {
      onExpired();
    }, Math.max(0, timeUntilExpiration));

    // Also check every 30 seconds as a backup
    const intervalId = setInterval(() => {
      if (isTokenExpired()) {
        onExpired();
      }
    }, 30 * 1000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  } catch (error) {
    onExpired();
    return () => {};
  }
};
