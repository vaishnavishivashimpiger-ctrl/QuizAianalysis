import { useState } from 'react';
import { User, Lock, Save } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';
import { formatDate } from '../utils/formatters';

export default function ProfileSettingsPage({ defaultTab = 'profile' }) {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    passingPercentage: user?.preferences?.passingPercentage ?? 60,
    defaultDifficulty: user?.preferences?.defaultDifficulty || 'Medium',
    dailyStudyGoalMinutes: user?.preferences?.dailyStudyGoalMinutes ?? 30,
    emailNotifications: user?.preferences?.emailNotifications ?? true,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: profileForm.name,
        preferences: {
          passingPercentage: Number(profileForm.passingPercentage),
          defaultDifficulty: profileForm.defaultDifficulty,
          dailyStudyGoalMinutes: Number(profileForm.dailyStudyGoalMinutes),
          emailNotifications: profileForm.emailNotifications,
        },
      });
      setUser(res.user);
      toast.success('Profile and preferences saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New password and confirmation do not match.');
    }
    setSavingPassword(true);
    try {
      await authService.changePassword(passwordForm);
      toast.success('Password updated successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="stack-lg" style={{ maxWidth: 760 }}>
      <div>
        <h1 style={{ fontSize: '1.6rem' }}>Profile & Settings</h1>
        <p className="text-muted text-sm">
          Manage your account details, quiz passing criteria, and security preferences.
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <User size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
          Profile & Study Preferences
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Lock size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
          Security & Password
        </button>
      </div>

      {activeTab === 'profile' ? (
        <form className="card stack-md" onSubmit={handleProfileSave}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="ps-name">Full Name</label>
              <input
                id="ps-name"
                className="form-input"
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ps-email">Email Address</label>
              <input
                id="ps-email"
                className="form-input"
                type="email"
                value={user?.email || ''}
                disabled
              />
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label" htmlFor="ps-pass-pct">Passing Threshold (%)</label>
              <input
                id="ps-pass-pct"
                className="form-input"
                type="number"
                min={10}
                max={100}
                value={profileForm.passingPercentage}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, passingPercentage: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ps-diff">Default Difficulty</label>
              <select
                id="ps-diff"
                className="form-select"
                value={profileForm.defaultDifficulty}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, defaultDifficulty: e.target.value })
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ps-goal">Daily Study Goal (min)</label>
              <input
                id="ps-goal"
                className="form-input"
                type="number"
                min={5}
                max={480}
                value={profileForm.dailyStudyGoalMinutes}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, dailyStudyGoalMinutes: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex-between">
            <span className="text-xs text-muted">
              Member since {formatDate(user?.createdAt)}
            </span>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <form className="card stack-md" onSubmit={handlePasswordChange}>
          <div className="form-group">
            <label className="form-label" htmlFor="cur-pass">Current Password</label>
            <input
              id="cur-pass"
              className="form-input"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="new-pass">New Password</label>
              <input
                id="new-pass"
                className="form-input"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="conf-pass">Confirm New Password</label>
              <input
                id="conf-pass"
                className="form-input"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingPassword}>
              <Lock size={16} />
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
