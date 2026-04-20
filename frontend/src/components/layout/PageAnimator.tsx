import React, { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export function PageAnimator({ children }: { children: React.ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useGSAP(() => {
    if (!container.current) return;
    
    gsap.fromTo(
      container.current.children,
      { opacity: 0, y: 20, scale: 0.98, filter: 'blur(4px)' },
      { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: "power3.out", clearProps: "filter,transform" }
    );
  }, { dependencies: [location.pathname], scope: container });

  return (
    <div ref={container} style={{ width: '100%', height: '100%' }}>
      {children}
    </div>
  );
}
