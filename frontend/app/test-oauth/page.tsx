'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    google: any;
  }
}

export default function TestOAuthPage() {
  useEffect(() => {
    // Load Google Sign-In script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
        });

        window.google.accounts.id.renderButton(
          document.getElementById('googleSignInButton'),
          {
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
          }
        );
      }
    };

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleGoogleResponse = async (response: any) => {
    try {
      console.log('Google credential:', response.credential);

      // Send to your backend
      const res = await fetch('http://localhost:5000/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential: response.credential }),
      });

      const data = await res.json();
      console.log('Backend response:', data);

      if (data.success) {
        alert(`✅ Login successful! Welcome ${data.data.user.displayName}`);
        // Redirect to dashboard
        window.location.href = '/dashboard';
      } else {
        alert(`❌ Login failed: ${data.message}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('❌ Login failed. Check console for details.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
        <h1 className="text-2xl font-bold mb-6 text-center">Test OAuth Login</h1>
        
        <div className="space-y-4">
          <div id="googleSignInButton" className="flex justify-center"></div>
          
          <div className="text-sm text-gray-600 mt-4">
            <p className="font-semibold mb-2">Testing Instructions:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Click "Sign in with Google"</li>
              <li>Select your Google account</li>
              <li>Check browser console for logs</li>
              <li>Should redirect to dashboard on success</li>
            </ol>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Make sure your backend is running on port 5000
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
