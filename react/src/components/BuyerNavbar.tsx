import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

interface User {
  user_id: number;
  email: string;
  name: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
}

interface AuthResponse {
  success: boolean;
  user?: User;
}

interface CartResponse {
  success: boolean;
  count?: number;
}

interface ProfileResponse {
  success: boolean;
  data?: {
    balance: number;
  };
}

export default function BuyerNavbar() {
  const [userData, setUserData] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [balance, setBalance] = useState<number>(0);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  useEffect(() => {
    const handleClickOutside = () => {
      setIsProfileOpen(false);
    };
    
    if (isProfileOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isProfileOpen]);

  const checkAuthAndLoadData = async (): Promise<void> => {
    try {
      const authRes = await fetch('/api/auth/check', {
        credentials: 'include'
      });
      const authData: AuthResponse = await authRes.json();

      if (!authRes.ok || !authData.success || !authData.user) {
        window.location.href = '/login';
        return;
      }

      setUserData(authData.user);

      const cartRes = await fetch('/api/cart/count', {
        credentials: 'include'
      });
      const cartData: CartResponse = await cartRes.json();
      if (cartData.success) {
        setCartCount(cartData.count || 0);
      }

      const profileRes = await fetch('/api/profile', {
        credentials: 'include'
      });
      const profileData: ProfileResponse = await profileRes.json();
      if (profileData.success && profileData.data) {
        setBalance(profileData.data.balance || 0);
      }

      setLoading(false);
    } catch (err) {
      console.error('Error loading navbar data:', err);
      window.location.href = '/login';
    }
  };

  const handleLogout = async (): Promise<void> => {
    if (!window.confirm('Apakah Anda yakin ingin keluar?')) {
      return;
    }

    try {
      const res = await fetch('/api/auth/logout', {
        method: 'GET',
        credentials: 'include'
      });
      const data = await res.json();
      
      if (data.success) {
        window.location.href = '/login';
      }
    } catch (err) {
      console.error('Logout error:', err);
      alert('Gagal logout. Silakan coba lagi.');
    }
  };

  const toggleProfileMenu = (e: React.MouseEvent): void => {
    e.stopPropagation();
    setIsProfileOpen(!isProfileOpen);
  };

  const toggleMobileMenu = (): void => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const getInitial = (name: string): string => {
    return name ? name.charAt(0).toUpperCase() : 'U';
  };

  if (loading) {
    return (
      <nav className="bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] sticky top-0 z-[100]">
        <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/image/logo.png" alt="Nimonspedia Logo" className="h-9" />
            <span className="text-xl font-bold text-[#0055d4]">Nimonspedia</span>
          </div>
          <div className="text-gray-500">Loading...</div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="bg-white text-[#333] shadow-[0_1px_3px_rgba(0,0,0,0.1)] sticky top-0 z-[100] font-[Poppins,sans-serif]">
      <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center justify-between gap-5">
        <a 
          href="/buyer/home" 
          className="flex items-center gap-2 no-underline text-inherit shrink-0"
        >
          <img src="/image/logo.png" alt="Nimonspedia Logo" className="h-9" />
          <span className="text-xl font-bold tracking-[0.3px] text-[#0055d4]">
            Nimonspedia
          </span>
        </a>

        <button
          onClick={toggleMobileMenu}
          className="hidden md:hidden flex-col gap-[5px] bg-transparent border-0 cursor-pointer p-[5px] z-[101]"
          aria-label="Toggle menu"
        >
          <span 
            className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${
              isMobileMenuOpen ? 'rotate-45 translate-x-[7px] translate-y-[7px]' : ''
            }`}
          />
          <span 
            className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${
              isMobileMenuOpen ? 'opacity-0' : ''
            }`}
          />
          <span 
            className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${
              isMobileMenuOpen ? '-rotate-45 -translate-x-[7px] -translate-y-[7px]' : ''
            }`}
          />
        </button>

        <div 
          className={`flex items-center gap-5 shrink-0 ${
            isMobileMenuOpen 
              ? 'fixed top-[60px] right-0 w-[280px] h-[calc(100vh-60px)] bg-white shadow-[-2px_0_10px_rgba(0,0,0,0.1)] flex-col p-5 items-stretch overflow-y-auto translate-x-0 z-[99]'
              : 'md:flex'
          } transition-transform duration-300`}
        >
          <div className="font-semibold text-[#0055d4] px-3 py-2 border border-[#0055d4] rounded-md bg-[#e6f0ff] text-sm cursor-pointer hover:bg-[#d0e4ff] transition-colors">
            Rp {balance.toLocaleString('id-ID')}
          </div>

          <a
            href="/buyer/cart"
            className="relative cursor-pointer p-2 no-underline text-inherit transition-colors hover:text-[#0055d4]"
            aria-label="Keranjang belanja"
          >
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="24" 
              height="24" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 bg-[#ff4d4d] text-white text-[11px] font-semibold px-1.5 py-0.5 rounded-[10px] min-w-[18px] text-center">
                {cartCount}
              </span>
            )}
          </a>

          <Link
            to="/auction"
            className="font-semibold text-base p-2 no-underline text-inherit transition-colors hover:text-[#0055d4]"
            aria-label="Lelang"
          >
            <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
              <g fill="currentColor">
                <path d="M11.623 7.603l6.062 3.5c0.479 0.276 1.090 0.112 1.365-0.366 0.277-0.478 0.113-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365s-0.112 1.089 0.366 1.366z"/>
                <path d="M17.186 11.969l-6.062-3.5-3.5 6.062 6.062 3.5 3.5-6.062z"/>
                <path d="M6.123 17.129l6.062 3.5c0.478 0.276 1.090 0.112 1.365-0.366s0.112-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365-0.277 0.478-0.112 1.090 0.366 1.366z"/>
                <path d="M27.012 19.951l-11.076-5.817-1 1.732 10.576 6.683c0.717 0.414 1.635 0.169 2.049-0.549s0.168-1.635-0.549-2.049z"/>
                <path d="M16.033 25c0-0.553-0.448-1-1-1h-9c-0.553 0-1 0.447-1 1 0 0.552 0 1 0 1l-1.033-0.021 0.033 1.021h13l0.047-0.958-0.984-0.042c0 0-0.063-0.448-0.063-1z"/>
              </g>
            </svg>
          </Link>

          <Link
            to="/chat"
            className="font-semibold text-base p-2 no-underline text-inherit transition-colors hover:text-[#0055d4]"
            aria-label="Chat"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </Link>

          <div className="relative">
            <button
              onClick={toggleProfileMenu}
              className="flex items-center gap-2 bg-white border border-[#ddd] px-3 py-1.5 rounded-[20px] cursor-pointer transition-all hover:border-[#0055d4]"
              aria-label="Menu profil"
            >
              <div className="w-7 h-7 rounded-full bg-[#0055d4] text-white flex items-center justify-center font-semibold text-[13px]">
                {getInitial(userData?.name || '')}
              </div>
              <span className="text-sm font-medium max-w-[100px] overflow-hidden text-ellipsis whitespace-nowrap">
                {userData?.name}
              </span>
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="16" 
                height="16" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {isProfileOpen && (
              <div className="absolute top-full right-0 bg-white border border-[#ddd] rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.15)] min-w-[200px] mt-[5px] z-[1000]">
              <a
                  href="/buyer/profile"
                  className="block w-full px-4 py-3 border-0 bg-transparent text-left cursor-pointer text-sm transition-colors hover:bg-[#f7f9fc] text-[#333] no-underline"
              >
                
                  Profil Saya
                </a>
                <a
                  href="/buyer/orders"
                  className="block w-full px-4 py-3 border-0 bg-transparent text-left cursor-pointer text-sm transition-colors hover:bg-[#f7f9fc] text-[#333] no-underline"
                >
                  Pesanan Saya
                </a>
                <button
                  onClick={handleLogout}
                  className="block w-full px-4 py-3 border-0 border-t border-t-[#eee] bg-transparent text-left cursor-pointer text-sm transition-colors hover:bg-[#f7f9fc] text-[#ff4d4d]"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
