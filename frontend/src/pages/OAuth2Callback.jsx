import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function OAuth2Callback() {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const id = params.get('id');
    const username = params.get('username');
    const email = params.get('email');
    const error = params.get('error');

    console.log('[OAuth2Callback] params:', { token: token?.slice(0,20), id, username, email, error });

    if (error || !token || !username) {
      console.error('[OAuth2Callback] missing params — error:', error, 'token:', !!token, 'username:', !!username);
      navigate('/login?error=oauth_failed', { replace: true });
      return;
    }

    loginSuccess({ id: Number(id), username, email }, token);
    navigate('/', { replace: true });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center space-y-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-gray-500 text-sm">Completing sign in…</p>
      </div>
    </div>
  );
}
