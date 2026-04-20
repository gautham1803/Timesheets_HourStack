import React from 'react';
import { Auth0Provider } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';

interface Auth0ProviderWithNavigateProps {
  children: React.ReactNode;
}

export const Auth0ProviderWithNavigate = ({ children }: Auth0ProviderWithNavigateProps) => {
  const navigate = useNavigate();

  // Fallbacks to exactly what's in your .env file to bypass any local Vite cache issues
  const domain = import.meta.env.VITE_AUTH0_DOMAIN || 'dev-ftd1l3un6bha82em.us.auth0.com';
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID || 'aogIaDbYQ7wWfNiiFZ9D8t70oNHEQVHF';
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE || 'https://api.hourstack.com';

  // We ensure the URL ends cleanly to redirect back to
  const redirectUri = typeof window !== 'undefined' ? window.location.origin : undefined;

  const onRedirectCallback = (appState?: any) => {
    navigate(appState?.returnTo || '/');
  };

  if (!(domain && clientId)) {
    return <div>Auth0 configuration is missing. Please check your .env file.</div>;
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: redirectUri,
      }}
      onRedirectCallback={onRedirectCallback}
      cacheLocation="localstorage"
    >
      {children}
    </Auth0Provider>
  );
};
