import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Heart,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Terminal,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext.tsx';
import { useStore } from '../context/StoreContext.tsx';

export function Navbar() {
  const {
    cartCount,
    wishlist,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();
  const { config, setIsConfigOpen, setIsDemoPanelOpen } = useGateway();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#1f1b16]/8 bg-[#f7f4ee]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-[#1f1b16] transition-colors duration-150 hover:bg-[#efe9df] lg:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X size={18} strokeWidth={1.5} />
            ) : (
              <Menu size={18} strokeWidth={1.5} />
            )}
          </button>

          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[#1f1b16] transition-opacity duration-150 hover:opacity-80"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M4 16V9a6 6 0 0 1 12 0v7"
                stroke="#1f1b16"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path d="M2.5 16h15" stroke="#b4532a" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="text-[16px] font-medium tracking-[-0.015em] sm:text-[18px]">
              Kiln &amp; Form
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-[13px] text-[#5e554a] transition-colors duration-150 hover:border-[#1f1b16]/20 hover:text-[#1f1b16] sm:w-auto sm:px-3"
            aria-label="Search catalog"
          >
            <Search size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">Search</span>
          </button>

          <Link
            to="/saved"
            className="relative inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[8px] text-[14px] text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16] md:w-auto md:px-3"
            aria-label={`Saved items (${wishlist.length})`}
          >
            <Heart size={16} strokeWidth={1.5} />
            <span className="hidden md:inline">Saved</span>
            {wishlist.length > 0 && (
              <span className="font-mono text-[12px] tabular-nums text-[#b4532a]">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/orders"
            className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[8px] text-[14px] text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16] md:w-auto md:px-3"
            aria-label="Order lookup and history"
          >
            <Package size={16} strokeWidth={1.5} />
            <span className="hidden md:inline">Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsConfigOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-[13px] text-[#5e554a] transition-colors duration-150 hover:border-[#1f1b16]/20 hover:text-[#1f1b16] xl:w-auto xl:px-3"
            aria-label="Security Gateway settings"
            title="Security Gateway settings"
          >
            <span className="relative inline-flex items-center">
              <Shield size={15} strokeWidth={1.6} />
              <span
                className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-[#fdfbf7] ${
                  config.enabled ? 'bg-[#16a34a]' : 'bg-[#7b7266]/50'
                }`}
              />
            </span>
            <span className="hidden xl:inline">Security Gateway</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDemoPanelOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-[8px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-[13px] text-[#5e554a] transition-colors duration-150 hover:border-[#1f1b16]/20 hover:text-[#1f1b16] xl:w-auto xl:px-3"
            aria-label="Security Demo panel"
            title="Security Demo"
          >
            <Terminal size={15} strokeWidth={1.6} />
            <span className="hidden xl:inline">Security Demo</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#1f1b16] px-3 text-[14px] font-medium text-[#fdfbf7] transition-colors duration-150 hover:bg-[#332c24] sm:px-4"
            aria-label={`Open shopping bag (${cartCount} items)`}
          >
            <ShoppingBag size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">Bag</span>
            <span
              data-testid="bag-count"
              className="font-mono text-[12px] tabular-nums text-[#efe9df]"
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#1f1b16]/8 bg-[#fdfbf7] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setIsConfigOpen(true);
                }}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] font-medium text-[#1f1b16]"
              >
                <Shield size={14} strokeWidth={1.6} />
                <span>Security Gateway</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setIsDemoPanelOpen(true);
                }}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[#1f1b16]/12 bg-[#f7f4ee] px-3 text-[13px] font-medium text-[#1f1b16]"
              >
                <Terminal size={14} strokeWidth={1.6} />
                <span>Security Demo</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
