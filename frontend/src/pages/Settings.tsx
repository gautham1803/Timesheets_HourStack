import React, { useEffect, useState, useRef } from 'react';
import { useTheme } from '@/providers/ThemeProvider';
import { Moon, Sun, AlertTriangle, User, Bell, Briefcase, Lock, Palette, Shield } from 'lucide-react';
import { useChangePassword, useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { showToast } from '@/components/ui/Toast';
import gsap from 'gsap';

const SectionHeader = ({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
    <div style={{
      width: 36, height: 36, borderRadius: 10,
      background: 'color-mix(in srgb, var(--color-accent) 10%, transparent)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon size={18} style={{ color: 'var(--color-accent)' }} />
    </div>
    <div>
      <h2 className="text-h2" style={{ margin: 0 }}>{title}</h2>
      <p className="text-caption" style={{ margin: 0 }}>{description}</p>
    </div>
  </div>
);

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();
  const sectionsRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState({
    display_name: '',
    avatar_url: '',
    timezone: 'UTC',
    language: 'en',
    notification_email_enabled: true,
    notification_in_app_enabled: true,
    contract_details: '',
    expected_weekly_hours: 40,
    employment_start_date: '',
  });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });

  useEffect(() => {
    if (!profile) return;
    setForm({
      display_name: profile.display_name || '',
      avatar_url: profile.avatar_url || '',
      timezone: profile.timezone || 'UTC',
      language: profile.language || 'en',
      notification_email_enabled: profile.notification_email_enabled,
      notification_in_app_enabled: profile.notification_in_app_enabled,
      contract_details: profile.contract_details || '',
      expected_weekly_hours: profile.expected_weekly_hours || 40,
      employment_start_date: profile.employment_start_date || '',
    });
  }, [profile]);

  useEffect(() => {
    if (sectionsRef.current) {
      gsap.fromTo(sectionsRef.current.children,
        { y: 15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, stagger: 0.06, ease: 'power2.out' }
      );
    }
  }, []);

  const saveProfile = async () => {
    try {
      await updateProfile.mutateAsync(form);
      showToast('Profile updated', 'success');
    } catch (error: any) {
      showToast(error?.detail || 'Failed to update profile', 'error');
    }
  };

  const savePassword = async () => {
    try {
      await changePassword.mutateAsync(passwords);
      setPasswords({ current_password: '', new_password: '' });
      showToast('Password updated', 'success');
    } catch (error: any) {
      showToast(error?.detail || 'Failed to update password', 'error');
    }
  };

  // removed SectionHeader from here

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Settings</h1>
          <p className="text-caption" style={{ margin: 0 }}>Manage your account and preferences</p>
        </div>
      </div>

      <div ref={sectionsRef} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Profile */}
        <div className="card">
          <SectionHeader icon={User} title="Profile" description="Your personal information" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxWidth: 600 }}>
            <div>
              <label htmlFor="settings-name">Display Name</label>
              <input id="settings-name" className="input" value={form.display_name} onChange={(e) => setForm((prev) => ({ ...prev, display_name: e.target.value }))} />
            </div>
            <div>
              <label htmlFor="settings-avatar">Avatar URL</label>
              <input id="settings-avatar" className="input" value={form.avatar_url} onChange={(e) => setForm((prev) => ({ ...prev, avatar_url: e.target.value }))} placeholder="https://..." />
            </div>
            <div>
              <label htmlFor="settings-tz">Timezone</label>
              <select id="settings-tz" className="input" value={form.timezone} onChange={(e) => setForm((prev) => ({ ...prev, timezone: e.target.value }))} style={{ height: 40 }}>
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern (US)</option>
                <option value="America/Chicago">Central (US)</option>
                <option value="America/Denver">Mountain (US)</option>
                <option value="America/Los_Angeles">Pacific (US)</option>
                <option value="Europe/London">London</option>
                <option value="Europe/Berlin">Berlin</option>
                <option value="Asia/Tokyo">Tokyo</option>
                <option value="Asia/Kolkata">India (IST)</option>
                <option value="Australia/Sydney">Sydney</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-language">Language</label>
              <select id="settings-language" className="input" value={form.language} onChange={(e) => setForm((prev) => ({ ...prev, language: e.target.value }))} style={{ height: 40 }}>
                <option value="en">English</option>
                <option value="de">German</option>
                <option value="fr">French</option>
                <option value="es">Spanish</option>
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className="btn btn-primary" style={{ marginTop: 4 }} onClick={saveProfile} disabled={updateProfile.isPending}>Save Changes</button>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="card">
          <SectionHeader icon={Bell} title="Notifications" description="Control how you receive alerts" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 420 }}>
            <label style={{ display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer', textTransform: 'none', letterSpacing: 'normal', fontSize: 14, fontWeight: 400, color: 'var(--color-primary)' }}>
              <div style={{
                width: 44, height: 24, borderRadius: 12, padding: 2, cursor: 'pointer', transition: 'all 0.2s',
                background: form.notification_email_enabled ? 'var(--color-accent)' : 'var(--color-border)',
              }} onClick={(e) => { e.preventDefault(); setForm((prev) => ({ ...prev, notification_email_enabled: !prev.notification_email_enabled })); }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'transform 0.2s',
                  transform: form.notification_email_enabled ? 'translateX(20px)' : 'translateX(0)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }} />
              </div>
              Email notifications
            </label>
            <label style={{ display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer', textTransform: 'none', letterSpacing: 'normal', fontSize: 14, fontWeight: 400, color: 'var(--color-primary)' }}>
              <div style={{
                width: 44, height: 24, borderRadius: 12, padding: 2, cursor: 'pointer', transition: 'all 0.2s',
                background: form.notification_in_app_enabled ? 'var(--color-accent)' : 'var(--color-border)',
              }} onClick={(e) => { e.preventDefault(); setForm((prev) => ({ ...prev, notification_in_app_enabled: !prev.notification_in_app_enabled })); }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'transform 0.2s',
                  transform: form.notification_in_app_enabled ? 'translateX(20px)' : 'translateX(0)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }} />
              </div>
              In-app notifications
            </label>
          </div>
        </div>

        {/* Employment Contract */}
        <div className="card">
          <SectionHeader icon={Briefcase} title="Employment Contract" description="Working hours and contract details" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxWidth: 600 }}>
            <div>
              <label>Expected Weekly Hours</label>
              <input className="input" type="number" value={form.expected_weekly_hours} onChange={(e) => setForm((prev) => ({ ...prev, expected_weekly_hours: Number(e.target.value) }))} />
            </div>
            <div>
              <label>Employment Start Date</label>
              <input className="input" type="date" value={form.employment_start_date} onChange={(e) => setForm((prev) => ({ ...prev, employment_start_date: e.target.value }))} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>Contract Details</label>
              <textarea className="textarea" rows={3} value={form.contract_details} onChange={(e) => setForm((prev) => ({ ...prev, contract_details: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Password */}
        <div className="card">
          <SectionHeader icon={Lock} title="Password" description="Update your login credentials" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxWidth: 600 }}>
            <div>
              <label>Current Password</label>
              <input className="input" type="password" value={passwords.current_password} onChange={(e) => setPasswords((prev) => ({ ...prev, current_password: e.target.value }))} />
            </div>
            <div>
              <label>New Password</label>
              <input className="input" type="password" value={passwords.new_password} onChange={(e) => setPasswords((prev) => ({ ...prev, new_password: e.target.value }))} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button className="btn btn-primary" onClick={savePassword} disabled={changePassword.isPending}>Change Password</button>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className="card">
          <SectionHeader icon={Palette} title="Appearance" description="Customize the look and feel" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: 400 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>Dark Mode</div>
              <div className="text-caption">Switch between light and dark themes</div>
            </div>
            <button
              onClick={toggleTheme}
              style={{
                width: 52, height: 28, borderRadius: 14, padding: 0,
                position: 'relative', border: 'none', cursor: 'pointer',
                background: theme === 'dark'
                  ? 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))'
                  : 'var(--color-border)',
                transition: 'background 0.3s ease',
              }}
            >
              <span style={{
                position: 'absolute', top: 4, left: theme === 'dark' ? 26 : 4,
                width: 20, height: 20, borderRadius: 10, background: 'white',
                transition: 'left 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
              }}>
                {theme === 'dark' ? (
                  <Moon size={11} strokeWidth={2} style={{ color: '#8b5cf6' }} />
                ) : (
                  <Sun size={11} strokeWidth={2} style={{ color: '#f59e0b' }} />
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--color-danger) 30%, transparent)' }}>
          <SectionHeader icon={Shield} title="Danger Zone" description="Irreversible actions" />
          <p className="text-body-sm" style={{ color: 'var(--color-secondary)', marginBottom: 16 }}>
            Permanently delete your account and all data. This action cannot be undone.
          </p>
          <button className="btn btn-danger" onClick={() => showToast('Account deletion is disabled in the dev environment.', 'error')}>
            <AlertTriangle size={14} /> Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
