'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useState } from 'react';
import {
  LayoutDashboard,
  User,
  Users,
  Mail,
  History,
  MoreHorizontal,
  LogOut,
  X,
  Loader2,
} from 'lucide-react';
import { logoutUser } from '@/lib/auth-client';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/founders', label: 'Founders', icon: Users },
  { href: '/compose', label: 'Compose', icon: Mail },
];

export function MobileNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /**
   * Handle user logout
   * Requirements Reference:
   * - 6.6: THE system SHALL provide a logout function that invalidates the current session
   */
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUser('/login');
    } catch (error) {
      console.error('Logout error:', error);
      setIsLoggingOut(false);
    }
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    if (session?.user?.name) {
      return session.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    if (session?.user?.email) {
      return session.user.email[0].toUpperCase();
    }
    return 'U';
  };

  return (
    <>
      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Mobile Menu Popover */}
      {isMenuOpen && (
        <div className="lg:hidden fixed bottom-20 right-4 z-50 w-64 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
          {/* User Info */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-200 text-gray-600 text-sm font-medium">
              {getUserInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {session?.user?.name || 'User'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {session?.user?.email || 'user@example.com'}
              </p>
            </div>
            <button
              onClick={() => setIsMenuOpen(false)}
              className="p-1 rounded-md text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* Additional Menu Items */}
          <div className="py-2">
            <Link
              href="/history"
              onClick={() => setIsMenuOpen(false)}
              className={`
                flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors
                ${pathname === '/history' || pathname?.startsWith('/history/')
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
                }
              `}
            >
              <History className={`w-5 h-5 ${pathname === '/history' ? 'text-blue-600' : 'text-gray-500'}`} />
              History
            </Link>
          </div>
          
          {/* Logout Button */}
          <div className="border-t border-gray-200 py-2">
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="
                flex items-center gap-3 w-full px-4 py-2.5 text-sm font-medium
                text-gray-700 hover:bg-gray-100 transition-colors
                focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              {isLoggingOut ? (
                <Loader2 className="w-5 h-5 text-gray-500 animate-spin" />
              ) : (
                <LogOut className="w-5 h-5 text-gray-500" />
              )}
              {isLoggingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-pb">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex flex-col items-center justify-center flex-1 h-full px-2 py-1
                  transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500
                  ${isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}
                `}
              >
                <Icon className={`w-6 h-6 ${isActive ? 'text-blue-600' : 'text-gray-500'}`} />
                <span className={`text-xs mt-1 ${isActive ? 'font-medium' : ''}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-t-full bg-blue-600" />
                )}
              </Link>
            );
          })}
          
          {/* More Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`
              flex flex-col items-center justify-center flex-1 h-full px-2 py-1
              transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500
              ${isMenuOpen ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}
            `}
          >
            <MoreHorizontal className={`w-6 h-6 ${isMenuOpen ? 'text-blue-600' : 'text-gray-500'}`} />
            <span className={`text-xs mt-1 ${isMenuOpen ? 'font-medium' : ''}`}>
              More
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
