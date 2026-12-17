import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X, Compass } from 'lucide-react';
import { TimelessLogo } from '../brand/TimelessLogo';
import { PrimaryButton } from './Buttons';
import { useAuth } from '../../auth/useAuth';
import { useAppStore } from '../../store/useAppStore';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/timelines', label: 'Timelines' },
  { to: '/my-journey', label: 'My Journey' },
  { to: '/settings', label: 'Settings' },
];

export const NavigationBar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { user, signOut } = useAuth();
  const addNotification = useAppStore((state) => state.addNotification);

  const handleSignOut = async () => {
    try {
      await signOut();
      addNotification({
        title: 'Signed Out',
        message: 'Your account session has ended on this device.',
        type: 'info',
      });
    } catch (error) {
      addNotification({
        title: 'Sign Out Failed',
        message: error instanceof Error ? error.message : 'Please try again.',
        type: 'warning',
      });
    }
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#100E0A]/88 backdrop-blur-xl border-b border-[#D8B46A]/18 shadow-[0_12px_40px_rgba(0,0,0,0.12)]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-6">
        <Link to="/" aria-label="TIMELESS Home" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B46A]">
          <TimelessLogo />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-xs uppercase tracking-[0.22em] transition-colors duration-200 py-2 border-b ${
                  isActive
                    ? 'text-[#D8B46A] border-[#D8B46A]'
                    : 'text-[#E8DDC6]/75 border-transparent hover:text-[#E8DDC6]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `text-xs uppercase tracking-[0.22em] transition-colors duration-200 py-2 border-b ${
                  isActive
                    ? 'text-[#D8B46A] border-[#D8B46A]'
                    : 'text-[#E8DDC6]/75 border-transparent hover:text-[#E8DDC6]'
                }`
              }
            >
              Profile
            </NavLink>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-4">
          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="text-[10px] uppercase tracking-[0.18em] text-[#E8DDC6]/70 hover:text-[#D8B46A]"
            >
              Sign out
            </button>
          ) : (
            <Link
              to="/login"
              className="text-[10px] uppercase tracking-[0.18em] text-[#E8DDC6]/70 hover:text-[#D8B46A]"
            >
              Sign in
            </Link>
          )}
          <Link to="/experience/kemet-sun-temple">
            <PrimaryButton size="sm">
              <Compass className="w-3.5 h-3.5" />
              Enter Experience
            </PrimaryButton>
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden p-2.5 text-[#E8DDC6] border border-[#D8B46A]/30 hover:border-[#D8B46A] hover:text-[#D8B46A] transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#100E0A] border-t border-[#D8B46A]/20 px-5 py-6 space-y-2">
          <nav aria-label="Mobile" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-4 py-3.5 text-xs uppercase tracking-[0.22em] border-l-2 transition-colors ${
                    isActive
                      ? 'text-[#D8B46A] border-[#D8B46A] bg-[#29231B]/50'
                      : 'text-[#E8DDC6]/80 border-transparent hover:text-[#E8DDC6] hover:bg-[#29231B]/30'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user && (
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `px-4 py-3.5 text-xs uppercase tracking-[0.22em] border-l-2 transition-colors ${
                    isActive
                      ? 'text-[#D8B46A] border-[#D8B46A] bg-[#29231B]/50'
                      : 'text-[#E8DDC6]/80 border-transparent hover:text-[#E8DDC6] hover:bg-[#29231B]/30'
                  }`
                }
              >
                Profile
              </NavLink>
            )}
          </nav>
          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-4 w-full border border-[#D8B46A]/25 px-4 py-3 text-left text-xs uppercase tracking-[0.18em] text-[#E8DDC6]/75"
            >
              Sign out
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="mt-4 block border border-[#D8B46A]/25 px-4 py-3 text-xs uppercase tracking-[0.18em] text-[#E8DDC6]/75"
            >
              Sign in / Create account
            </Link>
          )}
          <div className="pt-4 border-t border-[#D8B46A]/15">
            <Link to="/experience/kemet-sun-temple" className="block">
              <PrimaryButton fullWidth size="md">
                <Compass className="w-4 h-4" />
                Enter Experience
              </PrimaryButton>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
