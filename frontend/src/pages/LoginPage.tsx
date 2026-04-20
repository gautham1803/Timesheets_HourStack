import React, { useEffect, useRef } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '@/providers/auth';
import { Layers, Lock } from 'lucide-react';
import gsap from 'gsap';

export default function LoginPage() {
  const { login, isLoading, isAuthenticated } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(containerRef.current.querySelector('.login-header'),
        { y: -40, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 1, ease: 'expo.out' }
      );
    }
    if (buttonRef.current) {
      gsap.fromTo(buttonRef.current,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, delay: 0.3, ease: 'back.out(1.4)' }
      );
    }
  }, []);

  return (
    <div ref={containerRef} style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0A0D14',
      backgroundImage: `
        radial-gradient(at 20% 20%, hsla(160, 100%, 50%, 0.08) 0px, transparent 50%),
        radial-gradient(at 80% 80%, hsla(260, 80%, 60%, 0.08) 0px, transparent 50%),
        radial-gradient(at 50% 0%, hsla(220, 60%, 30%, 0.1) 0px, transparent 50%)
      `,
      padding: 24,
    }}>
      <div style={{ width: 440, textAlign: 'center' }}>
        <div className="login-header">
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: 'linear-gradient(135deg, #10b981, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 24px rgba(16, 185, 129, 0.3)',
            }}>
              <Layers size={30} color="#fff" strokeWidth={2.5} />
            </div>
          </div>
          <h1 style={{
            fontSize: 48, fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 8,
            background: 'linear-gradient(135deg, #10b981, #8b5cf6)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            fontFamily: "'Outfit', sans-serif",
          }}>
            HourStack
          </h1>
          <p style={{ fontSize: 16, color: '#94a3b8', marginBottom: 48, fontWeight: 400 }}>
            Secure Enterprise Time Management
          </p>
        </div>

        <button
          ref={buttonRef}
          onClick={login}
          disabled={isLoading}
          style={{
            width: '100%',
            padding: '18px 24px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16,
            color: '#fff',
            fontSize: 16,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            cursor: isLoading ? 'wait' : 'pointer',
            transition: 'all 0.2s',
            backdropFilter: 'blur(10px)',
          }}
          onMouseEnter={e => {
            if (!isLoading) {
              e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={e => {
            if (!isLoading) {
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
              e.currentTarget.style.transform = 'translateY(0)';
            }
          }}
        >
          <Lock size={18} />
          {isLoading ? 'Connecting...' : 'Sign In Securely'}
        </button>

        <p style={{ marginTop: 24, fontSize: 13, color: '#475569' }}>
          Powered by Auth0 Secure Identity
        </p>
      </div>
    </div>
  );
}
